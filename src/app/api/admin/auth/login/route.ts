import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { signAdminToken, verifyPassword } from "@/lib/authAdmin";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { parseRequestBody } from "@/lib/validation";

export const dynamic = "force-dynamic";

const SuperAdminLoginSchema = z.object({
  identifier: z.string().trim().min(3, "Identificador (E-mail ou CPF) é obrigatório."),
  password: z.string().min(1, "Senha é obrigatória."),
});

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`superadmin_login:${ip}`, 10, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Muitas tentativas de login. Aguarde alguns segundos e tente novamente." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const parsed = await parseRequestBody(req, SuperAdminLoginSchema);
    if (!parsed.success) return parsed.response;
    const { identifier, password } = parsed.data;

    const cleanInput = String(identifier).trim();
    const isEmail = cleanInput.includes("@");
    const cleanCpf = cleanInput.replace(/\D/g, "");

    const supabase = createAdminClient();

    let query = supabase
      .from("platform_admins")
      .select("id, email, full_name, cpf, password_hash, avatar_url");

    if (isEmail) {
      query = query.ilike("email", cleanInput);
    } else {
      query = query.eq("cpf", cleanCpf);
    }

    const { data: initialAdmin, error: queryError } = await query.maybeSingle();
    let admin: any = initialAdmin;
    let error: any = queryError;

    if (error && (error.message?.includes("avatar_url") || error.code === "42703")) {
      const fallbackQuery = supabase
        .from("platform_admins")
        .select("id, email, full_name, cpf, password_hash");
      const fbResult = isEmail
        ? await fallbackQuery.ilike("email", cleanInput).maybeSingle()
        : await fallbackQuery.eq("cpf", cleanCpf).maybeSingle();
      admin = fbResult.data;
      error = fbResult.error;
    }

    if (!admin) {
      return NextResponse.json(
        { error: "Credenciais inválidas." },
        { status: 401 }
      );
    }

    const isLocalHashValid = admin.password_hash
      ? verifyPassword(String(password), admin.password_hash)
      : false;

    let isDbHashValid = false;
    if (!isLocalHashValid && admin.password_hash) {
      const { data: verifyResult } = await supabase.rpc("verify_admin_password", {
        admin_id: admin.id,
        candidate_password: String(password),
      });
      isDbHashValid = !!verifyResult;
    }

    if (!isLocalHashValid && !isDbHashValid) {
      return NextResponse.json(
        { error: "Credenciais inválidas." },
        { status: 401 }
      );
    }

    const token = signAdminToken({
      id: admin.id,
      email: admin.email,
      fullName: admin.full_name,
      avatarUrl: admin.avatar_url || null,
      role: "super_admin",
    });

    const response = NextResponse.json({
      success: true,
      admin: {
        id: admin.id,
        email: admin.email,
        fullName: admin.full_name,
        avatarUrl: admin.avatar_url || null,
      },
    });

    const isHttps =
      req.nextUrl.protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
    response.cookies.set("fc_superadmin_token", token, {
      httpOnly: true,
      secure: isHttps,
      sameSite: "lax",
      path: "/",
      maxAge: 86400,
    });

    return response;
  } catch (err: unknown) {
    console.error("[SuperAdmin Auth Login] Erro:", err);
    return NextResponse.json(
      { error: "Erro interno ao processar login administrativo." },
      { status: 500 }
    );
  }
}
