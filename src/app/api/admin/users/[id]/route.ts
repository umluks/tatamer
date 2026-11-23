import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { verifyAdminToken, hashPassword } from "@/lib/authAdmin";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/users/[id]
 * Retorna os detalhes de um administrador da plataforma.
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = req.cookies.get("fc_superadmin_token")?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
    }

    const { id } = await context.params;
    const supabase = createAdminClient();

    const { data: initialAdmin, error: initialError } = await supabase
      .from("platform_admins")
      .select("id, email, full_name, cpf, created_at, mfa_enabled, avatar_url")
      .eq("id", id)
      .maybeSingle();

    let admin: any = initialAdmin;
    let error: any = initialError;

    if (error && (error.message?.includes("avatar_url") || error.code === "42703")) {
      const fb = await supabase
        .from("platform_admins")
        .select("id, email, full_name, cpf, created_at, mfa_enabled")
        .eq("id", id)
        .maybeSingle();
      admin = fb.data;
      error = fb.error;
    }

    if (error || !admin) {
      return NextResponse.json({ error: "Administrador não encontrado." }, { status: 404 });
    }

    return NextResponse.json({ success: true, admin });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Erro interno ao buscar administrador.", details: err.message },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/admin/users/[id]
 * Edita os dados cadastrais (nome, email, cpf, senha) de um administrador da plataforma.
 */
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = req.cookies.get("fc_superadmin_token")?.value;
    const session = token ? verifyAdminToken(token) : null;
    if (!token || !session) {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
    }

    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: "ID do administrador não fornecido." }, { status: 400 });
    }

    const body = await req.json();
    const { fullName, email, cpf, password, avatarUrl, avatar_url } = body;

    const supabase = createAdminClient();

    // 1. Verifica se o administrador existe
    const { data: existingAdmin, error: findError } = await supabase
      .from("platform_admins")
      .select("id, email, full_name")
      .eq("id", id)
      .maybeSingle();

    if (findError || !existingAdmin) {
      return NextResponse.json({ error: "Administrador não encontrado." }, { status: 404 });
    }

    const updates: Record<string, any> = {};

    // Foto / Avatar
    const finalAvatar = avatarUrl !== undefined ? avatarUrl : avatar_url;
    if (finalAvatar !== undefined) {
      updates.avatar_url = finalAvatar && finalAvatar.trim() ? finalAvatar.trim() : null;
    }

    // Nome Completo
    if (fullName !== undefined) {
      if (!fullName.trim()) {
        return NextResponse.json({ error: "O nome completo não pode ficar vazio." }, { status: 400 });
      }
      updates.full_name = fullName.trim();
    }

    // E-mail
    if (email !== undefined) {
      const cleanEmail = email.toLowerCase().trim();
      if (!cleanEmail.includes("@")) {
        return NextResponse.json({ error: "E-mail inválido." }, { status: 400 });
      }

      if (cleanEmail !== existingAdmin.email) {
        // Valida unicidade do e-mail
        const { data: duplicate } = await supabase
          .from("platform_admins")
          .select("id")
          .ilike("email", cleanEmail)
          .neq("id", id)
          .maybeSingle();

        if (duplicate) {
          return NextResponse.json(
            { error: "Já existe outro administrador cadastrado com este e-mail." },
            { status: 409 }
          );
        }
        updates.email = cleanEmail;
      }
    }

    // CPF
    if (cpf !== undefined) {
      updates.cpf = cpf ? cpf.replace(/\D/g, "") : null;
    }

    // Senha (opcional)
    if (password) {
      if (password.length < 6) {
        return NextResponse.json(
          { error: "A senha deve conter no mínimo 6 caracteres." },
          { status: 400 }
        );
      }
      updates.password_hash = hashPassword(password);
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ success: true, message: "Nenhum campo para atualizar." });
    }

    // Atualiza no banco
    const { data: updatedAdmin, error: updateError } = await supabase
      .from("platform_admins")
      .update(updates)
      .eq("id", id)
      .select("id, email, full_name, cpf, created_at, mfa_enabled, avatar_url")
      .single();

    if (updateError) {
      // Se a coluna avatar_url ou cpf não existir no banco, tenta sem elas
      if (updateError.message?.includes("avatar_url") || updateError.code === "42703") {
        delete updates.avatar_url;
      }
      if (updateError.message?.includes("cpf")) {
        delete updates.cpf;
      }

      const { data: retryAdmin, error: retryError } = await supabase
        .from("platform_admins")
        .update(updates)
        .eq("id", id)
        .select("id, email, full_name, created_at, mfa_enabled")
        .single();

      if (retryError) {
        return NextResponse.json({ error: retryError.message }, { status: 500 });
      }

      return NextResponse.json({
        success: true,
        message: "Administrador atualizado com sucesso!",
        admin: retryAdmin,
      });
    }

    return NextResponse.json({
      success: true,
      message: "Administrador atualizado com sucesso!",
      admin: updatedAdmin,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Erro interno ao atualizar administrador.", details: err.message },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/users/[id]
 * Remove um administrador da plataforma (com validação para manter ao menos 1 superadmin ativo).
 */
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = req.cookies.get("fc_superadmin_token")?.value;
    const session = token ? verifyAdminToken(token) : null;
    if (!token || !session) {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
    }

    const { id } = await context.params;
    const supabase = createAdminClient();

    // Conta administradores restantes
    const { count, error: countError } = await supabase
      .from("platform_admins")
      .select("*", { count: "exact", head: true });

    if (countError) {
      return NextResponse.json({ error: countError.message }, { status: 500 });
    }

    if ((count || 0) <= 1) {
      return NextResponse.json(
        { error: "Não é permitido excluir o único administrador mestre da plataforma." },
        { status: 400 }
      );
    }

    if (session.id === id) {
      return NextResponse.json(
        { error: "Você não pode excluir sua própria conta de administrador enquanto estiver conectado." },
        { status: 400 }
      );
    }

    const { error: deleteError } = await supabase
      .from("platform_admins")
      .delete()
      .eq("id", id);

    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: "Administrador removido com sucesso.",
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Erro interno ao excluir administrador.", details: err.message },
      { status: 500 }
    );
  }
}
