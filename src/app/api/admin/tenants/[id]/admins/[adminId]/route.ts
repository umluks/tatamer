import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { verifyAdminToken, hashPassword } from "@/lib/authAdmin";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/admin/tenants/[id]/admins/[adminId]
 * Edita dados (nome, email, telefone, cpf, status, senha) de um administrador de academia.
 */
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string; adminId: string }> }
) {
  try {
    const token = req.cookies.get("fc_superadmin_token")?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
    }

    const { id: tenantId, adminId } = await context.params;
    const body = await req.json();
    const { fullName, email, phone, cpf, status, password, role } = body;

    const supabase = createAdminClient();

    // 1. Verifica se o usuário pertence à academia informada
    const { data: user, error: userErr } = await supabase
      .from("app_users")
      .select("id, full_name, email, phone, cpf, status, tenant_id")
      .eq("id", adminId)
      .eq("tenant_id", tenantId)
      .maybeSingle();

    if (userErr || !user) {
      return NextResponse.json(
        { error: "Administrador não encontrado nesta academia." },
        { status: 404 }
      );
    }

    const updates: Record<string, any> = {};

    if (fullName !== undefined) {
      if (!fullName.trim()) {
        return NextResponse.json({ error: "O nome completo não pode ser vazio." }, { status: 400 });
      }
      updates.full_name = fullName.trim();
    }

    if (email !== undefined) {
      const cleanEmail = email.toLowerCase().trim();
      if (!cleanEmail.includes("@")) {
        return NextResponse.json({ error: "E-mail inválido." }, { status: 400 });
      }
      if (cleanEmail !== user.email) {
        // Valida duplicidade dentro do mesmo tenant
        const { data: duplicate } = await supabase
          .from("app_users")
          .select("id")
          .eq("tenant_id", tenantId)
          .ilike("email", cleanEmail)
          .neq("id", adminId)
          .maybeSingle();

        if (duplicate) {
          return NextResponse.json(
            { error: "Já existe outro usuário com este e-mail nesta academia." },
            { status: 409 }
          );
        }
        updates.email = cleanEmail;
      }
    }

    if (phone !== undefined) {
      updates.phone = phone ? phone.trim() : null;
    }

    if (cpf !== undefined) {
      updates.cpf = cpf ? cpf.replace(/\D/g, "") : null;
    }

    if (status !== undefined) {
      updates.status = status; // 'active' | 'inactive' | 'suspended'
    }

    if (password) {
      if (password.length < 6) {
        return NextResponse.json(
          { error: "A senha deve conter no mínimo 6 caracteres." },
          { status: 400 }
        );
      }
      updates.password_hash = hashPassword(password);
    }

    if (Object.keys(updates).length > 0) {
      const { error: updateErr } = await supabase
        .from("app_users")
        .update(updates)
        .eq("id", adminId);

      if (updateErr) {
        return NextResponse.json({ error: updateErr.message }, { status: 500 });
      }
    }

    // Se informou role e for válida, atualiza papel
    if (role && ["tenant_admin", "teacher"].includes(role)) {
      await supabase
        .from("user_roles")
        .upsert(
          { tenant_id: tenantId, user_id: adminId, role },
          { onConflict: "tenant_id,user_id,role" }
        );
    }

    // Busca usuário atualizado
    const { data: updatedUser } = await supabase
      .from("app_users")
      .select("id, full_name, email, phone, cpf, status, created_at")
      .eq("id", adminId)
      .single();

    return NextResponse.json({
      success: true,
      message: "Administrador da academia atualizado com sucesso!",
      admin: updatedUser,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Erro interno ao atualizar administrador da academia.", details: err.message },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/tenants/[id]/admins/[adminId]
 * Remove o papel administrativo ou inativa o usuário.
 */
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string; adminId: string }> }
) {
  try {
    const token = req.cookies.get("fc_superadmin_token")?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
    }

    const { id: tenantId, adminId } = await context.params;
    const supabase = createAdminClient();

    // Inativa o usuário para preservar histórico e referências
    const { error: updateErr } = await supabase
      .from("app_users")
      .update({ status: "inactive" })
      .eq("id", adminId)
      .eq("tenant_id", tenantId);

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: "Administrador inativado com sucesso.",
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Erro interno ao inativar administrador.", details: err.message },
      { status: 500 }
    );
  }
}
