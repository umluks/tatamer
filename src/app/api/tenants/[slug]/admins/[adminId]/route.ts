import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { verifyTenantAdminToken } from "@/app/api/tenants/[slug]/admin-auth/route";
import { verifyAdminToken, hashPassword } from "@/lib/authAdmin";

export const dynamic = "force-dynamic";

function authenticateRequester(req: NextRequest, slug: string) {
  const superToken = req.cookies.get("fc_superadmin_token")?.value;
  if (superToken && verifyAdminToken(superToken)) {
    return { isSuperAdmin: true, isTenantAdmin: true };
  }

  const tenantToken = req.cookies.get(`fc_tenant_admin_${slug}`)?.value;
  if (tenantToken) {
    const session = verifyTenantAdminToken(tenantToken);
    if (session && session.slug === slug && (session.role === "tenant_admin" || session.role === "super_admin")) {
      return { isSuperAdmin: session.role === "super_admin", isTenantAdmin: true, session };
    }
  }

  return null;
}

/**
 * PATCH /api/tenants/[slug]/admins/[adminId]
 * Edita dados (nome, email, telefone, cpf, status, senha) de um administrador da academia.
 */
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ slug: string; adminId: string }> }
) {
  try {
    const { slug, adminId } = await context.params;
    const auth = authenticateRequester(req, slug);

    if (!auth) {
      return NextResponse.json({ error: "Acesso restrito a administradores." }, { status: 401 });
    }

    const body = await req.json();
    const { fullName, email, phone, cpf, status, password } = body;

    const supabase = createAdminClient();

    const { data: tenant } = await supabase
      .from("tenants")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    if (!tenant) {
      return NextResponse.json({ error: "Academia não encontrada." }, { status: 404 });
    }

    // Verifica se o usuário pertence à academia
    const { data: user, error: userErr } = await supabase
      .from("app_users")
      .select("id, full_name, email, phone, cpf, status")
      .eq("id", adminId)
      .eq("tenant_id", tenant.id)
      .maybeSingle();

    if (userErr || !user) {
      return NextResponse.json({ error: "Administrador não encontrado nesta academia." }, { status: 404 });
    }

    const updates: Record<string, any> = {};

    if (fullName !== undefined) {
      if (!fullName.trim()) {
        return NextResponse.json({ error: "O nome completo é obrigatório." }, { status: 400 });
      }
      updates.full_name = fullName.trim();
    }

    if (email !== undefined) {
      const cleanEmail = email.toLowerCase().trim();
      if (!cleanEmail.includes("@")) {
        return NextResponse.json({ error: "E-mail inválido." }, { status: 400 });
      }
      if (cleanEmail !== user.email) {
        const { data: duplicate } = await supabase
          .from("app_users")
          .select("id")
          .eq("tenant_id", tenant.id)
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
      updates.status = status;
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

    const { data: updatedUser } = await supabase
      .from("app_users")
      .select("id, full_name, email, phone, cpf, status, created_at")
      .eq("id", adminId)
      .single();

    return NextResponse.json({
      success: true,
      message: "Administrador atualizado com sucesso!",
      admin: updatedUser,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Erro interno ao atualizar administrador.", details: err.message },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/tenants/[slug]/admins/[adminId]
 * Inativa o administrador da academia.
 */
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ slug: string; adminId: string }> }
) {
  try {
    const { slug, adminId } = await context.params;
    const auth = authenticateRequester(req, slug);

    if (!auth) {
      return NextResponse.json({ error: "Acesso restrito a administradores." }, { status: 401 });
    }

    const supabase = createAdminClient();

    const { data: tenant } = await supabase
      .from("tenants")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    if (!tenant) {
      return NextResponse.json({ error: "Academia não encontrada." }, { status: 404 });
    }

    const { error: updateErr } = await supabase
      .from("app_users")
      .update({ status: "inactive" })
      .eq("id", adminId)
      .eq("tenant_id", tenant.id);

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
