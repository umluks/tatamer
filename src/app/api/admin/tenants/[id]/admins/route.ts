import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { verifyAdminToken, hashPassword } from "@/lib/authAdmin";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/tenants/[id]/admins
 * Lista todos os administradores cadastrados para a academia indicada.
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

    const { id: tenantId } = await context.params;
    const supabase = createAdminClient();

    // 1. Busca os dados da academia
    const { data: tenant, error: tenantErr } = await supabase
      .from("tenants")
      .select("id, trade_name, slug")
      .eq("id", tenantId)
      .maybeSingle();

    if (tenantErr || !tenant) {
      return NextResponse.json({ error: "Academia não encontrada." }, { status: 404 });
    }

    // 2. Busca usuários com role 'tenant_admin' ou 'super_admin' associados à academia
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
          created_at
        )
      `)
      .eq("tenant_id", tenantId)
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
      { error: "Erro interno ao listar administradores da academia.", details: err.message },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/tenants/[id]/admins
 * Cadastra um novo administrador para a academia indicada.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = req.cookies.get("fc_superadmin_token")?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
    }

    const { id: tenantId } = await context.params;
    const body = await req.json();
    const { fullName, email, phone, cpf, password, status } = body;

    if (!fullName || !email || !password) {
      return NextResponse.json(
        { error: "Nome completo, e-mail e senha são obrigatórios." },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();
    if (!cleanEmail.includes("@")) {
      return NextResponse.json({ error: "E-mail inválido." }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "A senha deve conter no mínimo 6 caracteres." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // 1. Verifica se a academia existe
    const { data: tenant, error: tenantErr } = await supabase
      .from("tenants")
      .select("id, trade_name")
      .eq("id", tenantId)
      .maybeSingle();

    if (tenantErr || !tenant) {
      return NextResponse.json({ error: "Academia não encontrada." }, { status: 404 });
    }

    // 2. Verifica se o e-mail já existe nesta academia
    const { data: existingUser } = await supabase
      .from("app_users")
      .select("id")
      .eq("tenant_id", tenantId)
      .ilike("email", cleanEmail)
      .maybeSingle();

    if (existingUser) {
      return NextResponse.json(
        { error: "Já existe um usuário cadastrado com este e-mail nesta academia." },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);
    const cleanCpf = cpf ? cpf.replace(/\D/g, "") : null;

    // 3. Insere em app_users
    const { data: newUser, error: userErr } = await supabase
      .from("app_users")
      .insert({
        tenant_id: tenantId,
        full_name: fullName.trim(),
        email: cleanEmail,
        phone: phone?.trim() || null,
        cpf: cleanCpf,
        password_hash: passwordHash,
        status: status || "active",
      })
      .select("id, full_name, email, phone, cpf, status, created_at")
      .single();

    if (userErr || !newUser) {
      return NextResponse.json(
        { error: userErr?.message || "Erro ao criar usuário do administrador." },
        { status: 500 }
      );
    }

    // 4. Vincula a role 'tenant_admin'
    await supabase.from("user_roles").insert({
      tenant_id: tenantId,
      user_id: newUser.id,
      role: "tenant_admin",
    });

    return NextResponse.json({
      success: true,
      message: "Administrador da academia cadastrado com sucesso!",
      admin: {
        ...newUser,
        role: "tenant_admin",
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Erro interno ao cadastrar administrador da academia.", details: err.message },
      { status: 500 }
    );
  }
}
