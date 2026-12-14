import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { verifyAdminToken, verifyTenantAdminToken, hashPassword, generateTempPassword } from "@/lib/authAdmin";
import { EmailService } from "@/core/services/emailService";

export const dynamic = "force-dynamic";

/**
 * Autentica se quem está requisitando é admin da academia ou superadmin da plataforma
 */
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
 * GET /api/tenants/[slug]/admins
 * Lista todos os administradores cadastrados na academia.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const auth = authenticateRequester(req, slug);

    if (!auth) {
      return NextResponse.json({ error: "Acesso restrito a administradores da academia." }, { status: 401 });
    }

    const supabase = createAdminClient();

    // 1. Busca tenant
    const { data: tenant, error: tenantErr } = await supabase
      .from("tenants")
      .select("id, trade_name, slug")
      .eq("slug", slug)
      .maybeSingle();

    if (tenantErr || !tenant) {
      return NextResponse.json({ error: "Academia não encontrada." }, { status: 404 });
    }

    // 2. Busca administradores
    const { data: userRoles, error: rolesErr } = await supabase
      .from("user_roles")
      .select(`
        role,
        created_at,
        app_users!inner (
          id,
          full_name,
          email,
          phone,
          cpf,
          status,
          avatar_url,
          created_at
        )
      `)
      .eq("tenant_id", tenant.id)
      .in("role", ["tenant_admin", "super_admin"]);

    if (rolesErr) {
      return NextResponse.json({ error: rolesErr.message }, { status: 500 });
    }

    const admins = (userRoles || []).map((ur: any) => ({
      id: ur.app_users.id,
      fullName: ur.app_users.full_name,
      email: ur.app_users.email,
      phone: ur.app_users.phone,
      cpf: ur.app_users.cpf,
      status: ur.app_users.status,
      avatarUrl: ur.app_users.avatar_url || null,
      role: ur.role,
      createdAt: ur.app_users.created_at,
    }));

    return NextResponse.json({
      success: true,
      tenant,
      admins,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Erro interno ao listar administradores.", details: err.message },
      { status: 500 }
    );
  }
}

/**
 * POST /api/tenants/[slug]/admins
 * Cadastra um novo administrador para a academia.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const auth = authenticateRequester(req, slug);

    if (!auth) {
      return NextResponse.json({ error: "Acesso restrito a administradores." }, { status: 401 });
    }

    const { fullName, email, phone, cpf, password, status, sendWelcomeEmail } = await req.json();

    if (!fullName || !email) {
      return NextResponse.json(
        { error: "Nome completo e e-mail são obrigatórios." },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();
    if (!cleanEmail.includes("@")) {
      return NextResponse.json({ error: "E-mail inválido." }, { status: 400 });
    }

    // Se senha não for informada, adota a senha padrão de primeiro acesso
    const defaultInitialPassword = generateTempPassword(12);
    const finalPassword = password && password.trim().length > 0 ? password.trim() : defaultInitialPassword;

    if (finalPassword.length < 6) {
      return NextResponse.json(
        { error: "A senha deve conter no mínimo 6 caracteres." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    const { data: tenant } = await supabase
      .from("tenants")
      .select("id, trade_name, slug")
      .eq("slug", slug)
      .maybeSingle();

    if (!tenant) {
      return NextResponse.json({ error: "Academia não encontrada." }, { status: 404 });
    }

    // Verifica duplicação de e-mail na academia
    const { data: existingUser } = await supabase
      .from("app_users")
      .select("id, status")
      .eq("tenant_id", tenant.id)
      .ilike("email", cleanEmail)
      .maybeSingle();

    if (existingUser) {
      return NextResponse.json(
        { error: "Já existe um usuário com este e-mail nesta academia." },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(finalPassword);
    const cleanCpf = cpf ? cpf.replace(/\D/g, "") : null;

    const { data: newUser, error: userErr } = await supabase
      .from("app_users")
      .insert({
        tenant_id: tenant.id,
        full_name: fullName.trim(),
        email: cleanEmail,
        phone: phone?.trim() || null,
        cpf: cleanCpf,
        password_hash: passwordHash,
        status: status || "active",
        must_change_password: true,
      })
      .select("id, full_name, email, phone, cpf, status, created_at")
      .single();

    if (userErr || !newUser) {
      return NextResponse.json({ error: userErr?.message || "Erro ao cadastrar administrador." }, { status: 500 });
    }

    await supabase.from("user_roles").insert({
      tenant_id: tenant.id,
      user_id: newUser.id,
      role: "tenant_admin",
    });

    // Envio de e-mail com credenciais (caso ativado ou padrão)
    if (sendWelcomeEmail !== false) {
      try {
        await EmailService.sendAdminWelcomeCredentialsEmail({
          adminName: newUser.full_name,
          adminEmail: newUser.email,
          adminCpf: newUser.cpf,
          academyName: tenant.trade_name || slug,
          slug: tenant.slug,
          defaultPassword: finalPassword,
          tenantId: tenant.id,
        });
      } catch (emailErr) {
        console.warn("[Admin Welcome Email] Erro ao enviar:", emailErr);
      }
    }

    return NextResponse.json({
      success: true,
      message: `Administrador cadastrado com sucesso! Credenciais de acesso enviadas para ${newUser.email}.`,
      admin: {
        ...newUser,
        role: "tenant_admin",
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Erro interno ao cadastrar administrador.", details: err.message },
      { status: 500 }
    );
  }
}
