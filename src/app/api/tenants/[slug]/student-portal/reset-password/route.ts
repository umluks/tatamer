import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { hashPassword } from "@/lib/authAdmin";
import { checkStudentAccess } from "@/lib/rbac";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { EmailService } from "@/core/services/emailService";

interface OtpEntry {
  otpHash: string;
  userId: string;
  tenantId: string;
  expiresAt: number;
  attempts: number;
}

const globalForOtp = globalThis as unknown as {
  __tatamerStudentResetOtps?: Map<string, OtpEntry>;
};
const otpStore: Map<string, OtpEntry> =
  globalForOtp.__tatamerStudentResetOtps || new Map<string, OtpEntry>();
globalForOtp.__tatamerStudentResetOtps = otpStore;

function maskEmailAddress(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  const prefix = local.slice(0, 2);
  return `${prefix}***@${domain}`;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const ip = getClientIp(req);
    const rl = checkRateLimit(`student_reset:${slug}:${ip}`, 8, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { success: false, error: "Muitas tentativas. Aguarde antes de tentar novamente." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await req.json();
    const { action, identifier, birthDate, newPassword, otp } = body;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase
      .from("tenants")
      .select("id, slug, trade_name")
      .eq("slug", slug)
      .maybeSingle();

    if (!tenant) {
      return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
    }

    // FLUXO 1: Usuário autenticado (primeiro acesso ou troca de senha no portal, ou Admin da academia)
    const access = checkStudentAccess(req, slug);
    if (access.allowed && action !== "request_otp" && action !== "confirm_otp") {
      if (!newPassword || String(newPassword).length < 6) {
        return NextResponse.json(
          { success: false, error: "A nova senha deve ter no mínimo 6 caracteres." },
          { status: 400 }
        );
      }

      const targetUserId =
        access.role === "student"
          ? access.userId
          : body.userId && typeof body.userId === "string"
          ? body.userId
          : null;

      if (!targetUserId) {
        return NextResponse.json(
          { success: false, error: "Identificador do usuário não informado." },
          { status: 400 }
        );
      }

      const newHash = hashPassword(String(newPassword));
      const { error: updateErr } = await supabase
        .from("app_users")
        .update({
          password_hash: newHash,
          must_change_password: false,
        })
        .eq("id", targetUserId)
        .eq("tenant_id", tenant.id);

      if (updateErr) {
        return NextResponse.json(
          { success: false, error: "Erro ao atualizar senha." },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        mustChangePassword: false,
        message: "Senha atualizada com sucesso! Seu acesso ao tatame está liberado.",
      });
    }

    // FLUXO 2: Recuperação não autenticada exige obrigatoriamente identificador + data de nascimento + OTP enviado ao e-mail
    const cleanInput = String(identifier || "").trim();
    if (!cleanInput || !birthDate) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Informe seu CPF/e-mail cadastrado e sua data de nascimento para validar a recuperação de senha.",
        },
        { status: 400 }
      );
    }

    const isEmail = cleanInput.includes("@");
    const cleanCpf = cleanInput.replace(/\D/g, "");

    let userQuery = supabase
      .from("app_users")
      .select(
        `
        id,
        email,
        full_name,
        cpf,
        students!inner(id, birth_date, status, is_minor, student_guardians(guardians(app_users(email))))
      `
      )
      .eq("tenant_id", tenant.id);

    if (isEmail) {
      userQuery = userQuery.ilike("email", cleanInput);
    } else if (cleanCpf.length === 11) {
      userQuery = userQuery.eq("cpf", cleanCpf);
    } else {
      return NextResponse.json(
        { success: false, error: "Informe um e-mail ou CPF válido com 11 dígitos." },
        { status: 400 }
      );
    }

    const { data: user } = await userQuery.maybeSingle();
    const studentRecord = (user as any)?.students?.[0];

    if (!user || !studentRecord) {
      return NextResponse.json(
        { success: false, error: "Não encontramos um atleta com os dados informados nesta academia." },
        { status: 404 }
      );
    }

    const reqBirth = String(birthDate).split("T")[0];
    const dbBirth = String(studentRecord.birth_date || "").split("T")[0];
    if (!dbBirth || reqBirth !== dbBirth) {
      return NextResponse.json(
        {
          success: false,
          error: "A data de nascimento informada não confere com os registros deste atleta.",
        },
        { status: 400 }
      );
    }

    const storeKey = `${tenant.id}:${user.id}`;

    // Passo 2A: Solicitar envio do código OTP (ou quando otp não foi informado ainda)
    if (action === "request_otp" || !otp) {
      let targetEmail: string = user.email;
      if (targetEmail.endsWith("@tatamer.internal")) {
        const guardianEmail =
          studentRecord.student_guardians?.[0]?.guardians?.app_users?.email;
        if (guardianEmail && !String(guardianEmail).endsWith("@tatamer.internal")) {
          targetEmail = guardianEmail;
        }
      }

      if (!targetEmail || targetEmail.endsWith("@tatamer.internal")) {
        return NextResponse.json(
          {
            success: false,
            error:
              "Este atleta não possui um e-mail externo válido cadastrado para receber o código de verificação. Solicite o reset diretamente na recepção da academia.",
          },
          { status: 400 }
        );
      }

      const code = String(crypto.randomInt(100000, 999999));
      const otpHash = crypto.createHash("sha256").update(code).digest("hex");
      otpStore.set(storeKey, {
        otpHash,
        userId: user.id,
        tenantId: tenant.id,
        expiresAt: Date.now() + 10 * 60_000,
        attempts: 0,
      });

      await EmailService.sendEmail({
        to: targetEmail,
        subject: `🔐 Código de Recuperação de Senha | ${tenant.trade_name}`,
        html: `<p>Olá, <strong>${user.full_name}</strong>.</p><p>Seu código de verificação para redefinir a senha na <strong>${tenant.trade_name}</strong> é: <strong style="font-size:20px;letter-spacing:3px;">${code}</strong></p><p>Válido por 10 minutos. Se você não solicitou, ignore este e-mail.</p>`,
        tenantId: tenant.id,
      });

      return NextResponse.json({
        success: true,
        otpRequired: true,
        maskedEmail: maskEmailAddress(targetEmail),
        message: `Código de verificação enviado para ${maskEmailAddress(targetEmail)}.`,
      });
    }

    // Passo 2B: Confirmar OTP e redefinir senha
    if (!newPassword || String(newPassword).length < 6) {
      return NextResponse.json(
        { success: false, error: "A nova senha deve ter no mínimo 6 caracteres." },
        { status: 400 }
      );
    }

    const entry = otpStore.get(storeKey);
    if (!entry || entry.expiresAt < Date.now()) {
      otpStore.delete(storeKey);
      return NextResponse.json(
        { success: false, error: "Código expirado ou inexistente. Solicite um novo código." },
        { status: 400 }
      );
    }

    if (entry.attempts >= 5) {
      otpStore.delete(storeKey);
      return NextResponse.json(
        { success: false, error: "Limite de tentativas excedido. Solicite um novo código." },
        { status: 429 }
      );
    }

    const candidateHash = crypto.createHash("sha256").update(String(otp).trim()).digest("hex");
    if (candidateHash !== entry.otpHash) {
      entry.attempts += 1;
      return NextResponse.json(
        { success: false, error: "Código de verificação inválido." },
        { status: 400 }
      );
    }

    otpStore.delete(storeKey);

    const newHash = hashPassword(String(newPassword));
    const { error: updateError } = await supabase
      .from("app_users")
      .update({
        password_hash: newHash,
        must_change_password: false,
      })
      .eq("id", user.id)
      .eq("tenant_id", tenant.id);

    if (updateError) {
      return NextResponse.json(
        { success: false, error: "Falha ao salvar nova senha." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      mustChangePassword: false,
      message: "Senha atualizada com sucesso! Você já pode entrar com a nova senha.",
    });
  } catch (err: unknown) {
    console.error("[student-portal/reset-password] Erro:", err);
    return NextResponse.json(
      { success: false, error: "Erro ao redefinir senha do aluno." },
      { status: 500 }
    );
  }
}
