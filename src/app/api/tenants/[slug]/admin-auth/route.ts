import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import {
  revokeSessionToken,
  signTenantAdminToken,
  verifyAdminToken,
  verifyPassword,
  verifyTenantAdminToken,
} from "@/lib/authAdmin";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { parseRequestBody } from "@/lib/validation";

const AdminLoginSchema = z.object({
  identifier: z.string().trim().min(3, "Identificador (E-mail ou CPF) é obrigatório"),
  password: z.string().min(1, "Senha é obrigatória"),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const ip = getClientIp(req);
    const rl = checkRateLimit(`tenant_admin_login:${slug}:${ip}`, 12, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Muitas tentativas de login. Aguarde alguns segundos e tente novamente." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const parsed = await parseRequestBody(req, AdminLoginSchema);
    if (!parsed.success) return parsed.response;
    const { identifier, password } = parsed.data;

    const supabase = createAdminClient();

    // 1. Busca o tenant correspondente e valida status operacional
    const { data: tenant, error: tenantErr } = await supabase
      .from("tenants")
      .select("id, slug, trade_name, status")
      .eq("slug", slug)
      .maybeSingle();

    if (tenantErr || !tenant) {
      return NextResponse.json({ error: "Academia não encontrada." }, { status: 404 });
    }

    const cleanInput = String(identifier).trim();
    const isEmail = cleanInput.includes("@");
    const cleanCpf = cleanInput.replace(/\D/g, "");

    // 2. Super Admin global (pode acessar inclusive academias suspensas para suporte)
    let superAdminQuery = supabase
      .from("platform_admins")
      .select("id, email, full_name, cpf, password_hash");

    if (isEmail) {
      superAdminQuery = superAdminQuery.ilike("email", cleanInput);
    } else {
      superAdminQuery = superAdminQuery.eq("cpf", cleanCpf);
    }

    const { data: superAdmin } = await superAdminQuery.maybeSingle();

    if (superAdmin && superAdmin.password_hash) {
      let isSuperValid = verifyPassword(String(password), superAdmin.password_hash);
      if (!isSuperValid) {
        const { data: matchResult } = await supabase
          .rpc("verify_admin_password", {
            admin_id: superAdmin.id,
            candidate_password: String(password),
          })
          .maybeSingle();
        if (matchResult) isSuperValid = true;
      }

      if (isSuperValid) {
        const token = signTenantAdminToken({
          id: superAdmin.id,
          email: superAdmin.email,
          fullName: `${superAdmin.full_name} (Super Admin TATAMER)`,
          tenantId: tenant.id,
          slug: tenant.slug,
          role: "super_admin",
        });

        const response = NextResponse.json({
          success: true,
          admin: {
            id: superAdmin.id,
            email: superAdmin.email,
            fullName: `${superAdmin.full_name} (Super Admin TATAMER)`,
            role: "super_admin",
            isSuperAdmin: true,
          },
        });

        const isHttps =
          req.nextUrl.protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
        response.cookies.set(`fc_tenant_admin_${slug}`, token, {
          httpOnly: true,
          secure: isHttps,
          sameSite: "lax",
          path: "/",
          maxAge: 86400,
        });

        return response;
      }
    }

    // Bloqueio operacional para academias suspensas ou canceladas
    if (tenant.status === "suspended" || tenant.status === "cancelled") {
      return NextResponse.json(
        {
          error:
            "O acesso administrativo desta academia está temporariamente suspenso. Entre em contato com o suporte TATAMER.",
        },
        { status: 403 }
      );
    }

    // 3. Administrador e Professor da Academia (restrito estritamente ao tenant_id)
    let query = supabase
      .from("app_users")
      .select(
        `
        id,
        email,
        full_name,
        cpf,
        status,
        password_hash,
        user_roles(role)
      `
      )
      .eq("tenant_id", tenant.id);

    if (isEmail) {
      query = query.ilike("email", cleanInput);
    } else {
      query = query.eq("cpf", cleanCpf);
    }

    const { data: user, error: userErr } = await query.maybeSingle();

    if (userErr || !user) {
      return NextResponse.json(
        {
          error:
            "Usuário não encontrado nesta academia. Verifique suas credenciais ou certifique-se de estar acessando a academia correta.",
        },
        { status: 401 }
      );
    }

    if (user.status !== "active") {
      return NextResponse.json(
        {
          error:
            "Seu usuário está inativo ou suspenso nesta academia. Contate o administrador principal.",
        },
        { status: 403 }
      );
    }

    // 4. Valida papel
    const roles = ((user as any).user_roles || []).map((r: any) => r.role);
    const isTenantAdmin = roles.includes("tenant_admin") || roles.includes("super_admin");
    const isTeacher = roles.includes("teacher") || roles.includes("instructor");
    const isStudent = roles.includes("student") && !isTenantAdmin && !isTeacher;

    if (isStudent) {
      return NextResponse.json(
        { error: "Acesso restrito. Alunos possuem acesso exclusivo através do Minha Jornada." },
        { status: 403 }
      );
    }

    if (!isTenantAdmin && !isTeacher) {
      return NextResponse.json(
        {
          error:
            "Acesso negado. Apenas Administradores e Professores desta academia possuem permissão de acesso ao painel de gestão.",
        },
        { status: 403 }
      );
    }

    const assignedRole = isTenantAdmin ? "tenant_admin" : "teacher";

    // 5. Validação estrita de senha contra o hash armazenado
    let isPasswordValid = false;
    if (user.password_hash) {
      if (verifyPassword(String(password), user.password_hash)) {
        isPasswordValid = true;
      } else {
        const { data: matchResult } = await supabase
          .rpc("verify_admin_password", {
            admin_id: user.id,
            candidate_password: String(password),
          })
          .maybeSingle();
        if (matchResult) isPasswordValid = true;
      }
    }

    if (!isPasswordValid) {
      return NextResponse.json(
        { error: "Credenciais inválidas. Tente novamente." },
        { status: 401 }
      );
    }

    const token = signTenantAdminToken({
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      tenantId: tenant.id,
      slug: tenant.slug,
      role: assignedRole,
    });

    const response = NextResponse.json({
      success: true,
      admin: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        role: assignedRole,
        isSuperAdmin: false,
      },
    });

    const isHttps =
      req.nextUrl.protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
    response.cookies.set(`fc_tenant_admin_${slug}`, token, {
      httpOnly: true,
      secure: isHttps,
      sameSite: "lax",
      path: "/",
      maxAge: 86400,
    });

    return response;
  } catch (err: unknown) {
    console.error("[Tenant Admin Auth] Erro:", err);
    return NextResponse.json(
      { error: "Erro interno no servidor ao autenticar." },
      { status: 500 }
    );
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    const superToken = req.cookies.get("fc_superadmin_token")?.value;
    if (superToken) {
      const superSession = verifyAdminToken(superToken);
      if (superSession && superSession.role === "super_admin") {
        return NextResponse.json({
          authenticated: true,
          admin: {
            id: superSession.id,
            email: superSession.email,
            fullName: `${superSession.fullName} (Super Admin TATAMER)`,
            role: "super_admin",
            isSuperAdmin: true,
          },
        });
      }
    }

    const token = req.cookies.get(`fc_tenant_admin_${slug}`)?.value;
    if (!token) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    const session = verifyTenantAdminToken(token);
    if (!session || session.slug !== slug) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    return NextResponse.json({
      authenticated: true,
      admin: {
        id: session.id,
        email: session.email,
        fullName: session.fullName,
        role: session.role,
        isSuperAdmin: session.role === "super_admin",
      },
    });
  } catch {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const token = req.cookies.get(`fc_tenant_admin_${slug}`)?.value;
  revokeSessionToken(token);

  const isHttps =
    req.nextUrl.protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
  const response = NextResponse.json({ success: true, message: "Sessão encerrada com sucesso." });
  response.cookies.set(`fc_tenant_admin_${slug}`, "", {
    httpOnly: true,
    secure: isHttps,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
