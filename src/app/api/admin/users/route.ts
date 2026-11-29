import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { verifyAdminToken, hashPassword } from "@/lib/authAdmin";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/users
 * Lista todos os administradores cadastrados na plataforma.
 */
export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get("fc_superadmin_token")?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
    }

    const supabase = createAdminClient();
    const { data: initialAdmins, error: initialError } = await supabase
      .from("platform_admins")
      .select("id, email, full_name, cpf, created_at, mfa_enabled, avatar_url")
      .order("created_at", { ascending: false });

    let admins: any = initialAdmins;
    let error: any = initialError;

    if (error && (error.message?.includes("avatar_url") || error.code === "42703")) {
      const retryResult = await supabase
        .from("platform_admins")
        .select("id, email, full_name, cpf, created_at, mfa_enabled")
        .order("created_at", { ascending: false });
      admins = retryResult.data;
      error = retryResult.error;
    }

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, admins: admins || [] });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Erro interno ao listar administradores.", details: err.message },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/users
 * Cadastra um novo administrador da plataforma.
 */
export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get("fc_superadmin_token")?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
    }

    const body = await req.json();
    const { fullName, email, password, cpf, avatarUrl, avatar_url } = body;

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
        { error: "A senha deve ter no mínimo 6 caracteres." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // Verifica se já existe um admin com este e-mail
    const { data: existingAdmin } = await supabase
      .from("platform_admins")
      .select("id")
      .ilike("email", cleanEmail)
      .maybeSingle();

    if (existingAdmin) {
      return NextResponse.json(
        { error: "Já existe um administrador cadastrado com este e-mail." },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);
    const cleanCpf = cpf ? cpf.replace(/\D/g, "") : null;
    const finalAvatarUrl = avatarUrl || avatar_url || null;

    const insertPayload: Record<string, any> = {
      full_name: fullName.trim(),
      email: cleanEmail,
      password_hash: passwordHash,
      mfa_enabled: false,
    };

    if (cleanCpf) {
      insertPayload.cpf = cleanCpf;
    }

    if (finalAvatarUrl) {
      insertPayload.avatar_url = finalAvatarUrl;
    }

    const { data: newAdmin, error } = await supabase
      .from("platform_admins")
      .insert(insertPayload)
      .select("id, email, full_name, created_at, mfa_enabled, avatar_url")
      .single();

    if (error) {
      // Se falhar por causa da coluna avatar_url ou cpf inexistente
      if (error.message?.includes("avatar_url") || error.code === "42703") {
        delete insertPayload.avatar_url;
      }
      if (error.message?.includes("cpf")) {
        delete insertPayload.cpf;
      }

      const { data: retryAdmin, error: retryError } = await supabase
        .from("platform_admins")
        .insert(insertPayload)
        .select("id, email, full_name, created_at, mfa_enabled")
        .single();

      if (retryError) {
        return NextResponse.json({ error: retryError.message }, { status: 500 });
      }
      return NextResponse.json({
        success: true,
        message: "Administrador cadastrado com sucesso!",
        admin: retryAdmin,
      });
    }

    return NextResponse.json({
      success: true,
      message: "Administrador cadastrado com sucesso!",
      admin: newAdmin,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Erro interno ao cadastrar administrador.", details: err.message },
      { status: 500 }
    );
  }
}
