import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import {
  revokeSessionToken,
  signGuardianToken,
  verifyGuardianToken,
  verifyPassword,
} from "@/lib/authAdmin";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { parseRequestBody } from "@/lib/validation";

const GuardianAuthSchema = z.object({
  identifier: z.string().trim().min(3, "Informe seu CPF ou e-mail"),
  password: z.string().min(1, "Informe sua senha"),
});

function isSecureCookie(req: NextRequest): boolean {
  return req.nextUrl.protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const token = req.cookies.get(`fc_guardian_token_${slug}`)?.value;
    if (!token) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }
    const session = verifyGuardianToken(token);
    if (!session || session.slug !== slug || session.role !== "guardian") {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }
    return NextResponse.json({
      authenticated: true,
      guardian: {
        id: session.guardianId,
        userId: session.userId,
        fullName: session.fullName,
        slug: session.slug,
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
  const token = req.cookies.get(`fc_guardian_token_${slug}`)?.value;
  revokeSessionToken(token);

  const response = NextResponse.json({ success: true });
  response.cookies.set(`fc_guardian_token_${slug}`, "", {
    httpOnly: true,
    secure: isSecureCookie(req),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const rl = checkRateLimit(`guardian_auth:${slug}:${getClientIp(req)}`, 12, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Muitas tentativas. Aguarde alguns instantes." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const parsed = await parseRequestBody(req, GuardianAuthSchema);
    if (!parsed.success) return parsed.response;
    const { identifier, password } = parsed.data;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase
      .from("tenants")
      .select("id, slug, status")
      .eq("slug", slug)
      .maybeSingle();

    if (!tenant) {
      return NextResponse.json({ error: "Academia não encontrada." }, { status: 404 });
    }
    if (tenant.status === "suspended" || tenant.status === "cancelled") {
      return NextResponse.json(
        { error: "O acesso ao portal desta academia está temporariamente suspenso." },
        { status: 403 }
      );
    }

    const cleanInput = String(identifier).trim();
    const isEmail = cleanInput.includes("@");
    const cleanCpf = cleanInput.replace(/\D/g, "");

    let query = supabase
      .from("app_users")
      .select(`id, full_name, email, cpf, status, password_hash, guardians!inner(id, relationship_type)`)
      .eq("tenant_id", tenant.id);

    if (isEmail) {
      query = query.ilike("email", cleanInput);
    } else if (cleanCpf.length === 11) {
      query = query.eq("cpf", cleanCpf);
    } else {
      return NextResponse.json(
        { error: "Informe um e-mail ou CPF válido com 11 dígitos." },
        { status: 400 }
      );
    }

    const { data: user } = await query.maybeSingle();
    const guardianRec = (user as any)?.guardians?.[0];

    if (!user || !guardianRec) {
      return NextResponse.json(
        { error: "Responsável legal não encontrado nesta academia." },
        { status: 404 }
      );
    }
    if (user.status !== "active") {
      return NextResponse.json(
        { error: "Cadastro de responsável inativo ou suspenso." },
        { status: 403 }
      );
    }
    if (!user.password_hash || !verifyPassword(String(password), user.password_hash)) {
      return NextResponse.json({ error: "Credenciais inválidas." }, { status: 401 });
    }

    const token = signGuardianToken({
      guardianId: guardianRec.id,
      userId: user.id,
      tenantId: tenant.id,
      slug,
      fullName: user.full_name,
      role: "guardian",
    });

    const response = NextResponse.json({
      success: true,
      guardian: {
        id: guardianRec.id,
        userId: user.id,
        fullName: user.full_name,
        email: user.email,
        relationshipType: guardianRec.relationship_type,
      },
    });

    response.cookies.set(`fc_guardian_token_${slug}`, token, {
      httpOnly: true,
      secure: isSecureCookie(req),
      sameSite: "lax",
      path: "/",
      maxAge: 86400,
    });

    return response;
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Erro na autenticação do responsável." },
      { status: 500 }
    );
  }
}
