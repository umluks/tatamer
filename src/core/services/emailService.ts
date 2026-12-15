import { createAdminClient } from "@/lib/supabase/server";
import { escapeHtml } from "@/lib/sanitize";
import nodemailer from "nodemailer";

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  tenantId?: string;
}

export interface EmailProviderStatus {
  activeProvider: "resend" | "smtp" | "mock";
  isConfigured: boolean;
  fromEmail: string;
  resendConfigured: boolean;
  smtpConfigured: boolean;
}

export class EmailService {
  private static getBaseUrl(): string {
    if (process.env.NEXT_PUBLIC_APP_URL) {
      return process.env.NEXT_PUBLIC_APP_URL;
    }
    return process.env.NODE_ENV === "production"
      ? "https://tatamer.com.br"
      : "http://localhost:3000";
  }

  private static getFromEmail(): string {
    return process.env.EMAIL_FROM || "TATAMER <nao-responda@tatamer.com.br>";
  }

  /**
   * Retorna o status de configuração dos provedores de e-mail
   */
  static getProviderStatus(): EmailProviderStatus {
    const resendApiKey = process.env.RESEND_API_KEY;
    const smtpHost = process.env.SMTP_HOST;
    const resendConfigured = Boolean(resendApiKey && resendApiKey.startsWith("re_"));
    const smtpConfigured = Boolean(smtpHost && process.env.SMTP_USER);

    let activeProvider: "resend" | "smtp" | "mock" = "mock";
    if (resendConfigured) {
      activeProvider = "resend";
    } else if (smtpConfigured) {
      activeProvider = "smtp";
    }

    return {
      activeProvider,
      isConfigured: activeProvider !== "mock",
      fromEmail: this.getFromEmail(),
      resendConfigured,
      smtpConfigured,
    };
  }

  /**
   * Envia um e-mail através do Resend, SMTP (nodemailer) ou registra em modo de simulação/auditoria.
   */
  static async sendEmail(options: SendEmailOptions): Promise<{
    success: boolean;
    messageId?: string;
    provider?: string;
    error?: string;
  }> {
    const { to, subject, html, text, tenantId } = options;
    const plainText = text || html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    const fromEmail = this.getFromEmail();

    const resendApiKey = process.env.RESEND_API_KEY;
    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = parseInt(process.env.SMTP_PORT || "587", 10);
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;

    let messageId: string | undefined;
    let providerUsed = "mock_logger";
    let deliveryStatus = "delivered";
    let deliveryError: string | undefined;

    try {
      // 1. Tenta envio via Resend se configurado
      if (resendApiKey && resendApiKey.startsWith("re_")) {
        const response = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [to],
            subject,
            html,
            text: plainText,
          }),
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || `Erro no envio via Resend (Status ${response.status}).`);
        }
        messageId = data.id;
        providerUsed = "resend";
      }
      // 2. Tenta envio via SMTP (Nodemailer) se configurado
      else if (smtpHost && smtpUser) {
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: smtpPort,
          secure: smtpPort === 465,
          auth: {
            user: smtpUser,
            pass: smtpPass,
          },
        });

        const info = await transporter.sendMail({
          from: fromEmail,
          to,
          subject,
          html,
          text: plainText,
        });

        messageId = info.messageId;
        providerUsed = "smtp";
      }
      // 3. Fallback: Log estruturado de simulação/desenvolvimento
      else {
        messageId = `mock-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
        providerUsed = "mock_simulated";
        console.log(`\n================== [TATAMER EMAIL DISPATCHER] ==================`);
        console.log(`[Status]: Enviado em Modo Simulação (Configure RESEND_API_KEY ou SMTP no .env.local para entrega externa)`);
        console.log(`[Provedor]: ${providerUsed}`);
        console.log(`[De]: ${fromEmail}`);
        console.log(`[Para]: ${to}`);
        console.log(`[Assunto]: ${subject}`);
        console.log(`[ID]: ${messageId}`);
        console.log(`[Prévia]: ${plainText.substring(0, 160)}...`);
        console.log(`===================================================================\n`);
      }
    } catch (err: any) {
      console.error("[EmailService] Erro ao despachar e-mail:", err);
      deliveryStatus = "failed";
      deliveryError = err.message;
      return { success: false, error: err.message, provider: providerUsed };
    } finally {
      // Registro de Auditoria no Supabase
      try {
        const supabase = createAdminClient();
        await supabase.from("audit_logs").insert({
          tenant_id: tenantId || null,
          action: deliveryStatus === "delivered" ? "EMAIL_DISPATCHED" : "EMAIL_FAILED",
          resource: "email",
          payload: {
            to,
            subject,
            provider: providerUsed,
            messageId,
            status: deliveryStatus,
            error: deliveryError,
            dispatchedAt: new Date().toISOString(),
          },
        });
      } catch (auditErr) {
        console.warn("Falha não-bloqueante ao registrar log de e-mail no Supabase:", auditErr);
      }
    }

    return { success: true, messageId, provider: providerUsed };
  }

  /**
   * E-mail 1: Confirmação de Cadastro Recebido (ao submeter onboarding da academia)
   */
  static async sendApplicationReceivedEmail(data: {
    ownerName: string;
    ownerEmail: string;
    tradeName: string;
    academyName: string;
    slug: string;
    modalities?: string[];
    planName?: string;
  }) {
    const baseUrl = this.getBaseUrl();
    const subject = `🥋 Cadastro Recebido com Sucesso - TATAMER | ${data.tradeName}`;
    const modalitiesText =
      data.modalities && data.modalities.length > 0
        ? data.modalities.map((m) => m.toUpperCase()).join(", ")
        : "Jiu-Jitsu";

    const html = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>Cadastro Recebido - TATAMER</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0A0A0E; color: #E2E8F0; margin: 0; padding: 24px; }
    .card { max-width: 600px; margin: 0 auto; background: #111318; border: 1px solid #27272A; border-radius: 16px; overflow: hidden; }
    .header { background: linear-gradient(135deg, #FF2E4D 0%, #991B1B 100%); padding: 32px 24px; text-align: center; }
    .header h1 { color: #FFFFFF; margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px; }
    .header p { color: #FECACA; margin: 8px 0 0 0; font-size: 14px; }
    .content { padding: 32px 24px; }
    .info-box { background: #18181B; border: 1px solid #27272A; border-radius: 12px; padding: 20px; margin: 24px 0; }
    .badge { display: inline-block; background: #451A03; border: 1px solid #78350F; color: #FBBF24; padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: 700; text-transform: uppercase; }
    .step-list { margin: 20px 0; padding-left: 20px; color: #D4D4D8; font-size: 14px; line-height: 1.6; }
    .footer { border-top: 1px solid #27272A; padding: 20px 24px; text-align: center; font-size: 12px; color: #71717A; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>TATAMER</h1>
      <p>Plataforma SaaS para Gestão de Artes Marciais & Tatames</p>
    </div>
    <div class="content">
      <h2 style="color: #FFFFFF; font-size: 20px; margin-top: 0;">Olá, ${escapeHtml(data.ownerName)}! 👋</h2>
      <p style="color: #A1A1AA; font-size: 15px; line-height: 1.6;">
        Recebemos com sucesso a solicitação de credenciamento da sua academia <strong>${escapeHtml(data.tradeName)}</strong>. 
        Nossa equipe de auditoria técnica já iniciou a validação cadastral.
      </p>

      <div class="info-box">
        <div style="margin-bottom: 12px;">
          <span class="badge">Status: Em Análise Cadastral</span>
        </div>
        <p style="margin: 6px 0; font-size: 14px; color: #E4E4E7;"><strong>Nome Fantasia:</strong> ${escapeHtml(data.tradeName)}</p>
        <p style="margin: 6px 0; font-size: 14px; color: #E4E4E7;"><strong>Razão Social:</strong> ${escapeHtml(data.academyName)}</p>
        <p style="margin: 6px 0; font-size: 14px; color: #E4E4E7;"><strong>Endereço Web Reservado:</strong> <code style="color: #38BDF8;">${baseUrl}/academia/${escapeHtml(data.slug)}</code></p>
        <p style="margin: 6px 0; font-size: 14px; color: #E4E4E7;"><strong>Modalidades:</strong> ${escapeHtml(modalitiesText)}</p>
        ${data.planName ? `<p style="margin: 6px 0; font-size: 14px; color: #E4E4E7;"><strong>Plano Escolhido:</strong> ${escapeHtml(data.planName)}</p>` : ""}
      </div>

      <h3 style="color: #FFFFFF; font-size: 16px; margin-bottom: 8px;">Próximos Passos:</h3>
      <ol class="step-list">
        <li><strong>Análise de Conformidade:</strong> Validamos os dados e preparamos seu ambiente isolado (RLS Multi-Tenant).</li>
        <li><strong>Provisionamento do Tatame:</strong> Criação automática da sua Landing Page própria, Minha Jornada e Painel de Gestão.</li>
        <li><strong>E-mail de Ativação:</strong> Assim que sua academia for aprovada, você receberá um e-mail com os links diretos para entrar no painel e começar a usar!</li>
      </ol>

      <p style="color: #71717A; font-size: 13px; line-height: 1.5; margin-top: 24px;">
        Caso tenha dúvidas ou precise complementar alguma informação, entre em contato com nosso time de suporte respondendo a este e-mail.
      </p>
    </div>
    <div class="footer">
      TATAMER SaaS © 2026 — Gestão Profissional para Tatames e Academias de Artes Marciais.<br>
      Segurança de Dados e Isolamento Criptográfico por Tenant.
    </div>
  </div>
</body>
</html>
`;

    return this.sendEmail({
      to: data.ownerEmail,
      subject,
      html,
    });
  }

  /**
   * E-mail 2: Notificação de Aprovação & Ativação da Academia
   */
  static async sendAcademyApprovedEmail(data: {
    ownerName: string;
    ownerEmail: string;
    tradeName: string;
    academyName: string;
    slug: string;
    tenantId?: string;
  }) {
    const baseUrl = this.getBaseUrl();
    const landingUrl = `${baseUrl}/academia/${data.slug}`;
    const adminUrl = `${baseUrl}/academia/${data.slug}/admin`;
    const alunoUrl = `${baseUrl}/academia/${data.slug}/aluno`;

    const subject = `🎉 Parabéns! Sua academia está ATIVA no TATAMER | ${data.tradeName}`;

    const html = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>Academia Ativada - TATAMER</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0A0A0E; color: #E2E8F0; margin: 0; padding: 24px; }
    .card { max-width: 600px; margin: 0 auto; background: #111318; border: 1px solid #27272A; border-radius: 16px; overflow: hidden; }
    .header { background: linear-gradient(135deg, #059669 0%, #047857 100%); padding: 32px 24px; text-align: center; }
    .header h1 { color: #FFFFFF; margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.5px; }
    .header p { color: #A7F3D0; margin: 8px 0 0 0; font-size: 14px; font-weight: 500; }
    .content { padding: 32px 24px; }
    .banner-sucesso { background: #064E3B; border: 1px solid #059669; border-radius: 12px; padding: 16px 20px; margin-bottom: 24px; text-align: center; }
    .btn-action { display: block; width: 100%; box-sizing: border-box; background: linear-gradient(135deg, #FF2E4D 0%, #B91C1C 100%); color: #FFFFFF !important; text-decoration: none; text-align: center; font-weight: 700; font-size: 15px; padding: 14px 24px; border-radius: 12px; margin: 16px 0; box-shadow: 0 4px 12px rgba(255, 46, 77, 0.3); }
    .portal-box { background: #18181B; border: 1px solid #27272A; border-radius: 12px; padding: 16px; margin: 12px 0; }
    .footer { border-top: 1px solid #27272A; padding: 20px 24px; text-align: center; font-size: 12px; color: #71717A; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>ACADEMIA ATIVADA!</h1>
      <p>Seu tatame agora está no tatame digital do TATAMER</p>
    </div>
    <div class="content">
      <h2 style="color: #FFFFFF; font-size: 20px; margin-top: 0;">Oss, ${escapeHtml(data.ownerName)}! 🥋</h2>
      
      <div class="banner-sucesso">
        <p style="color: #D1FAE5; margin: 0; font-size: 15px; font-weight: 600;">
          Sua academia <strong>${escapeHtml(data.tradeName)}</strong> foi aprovada e já está totalmente ativa e operacional!
        </p>
      </div>

      <p style="color: #A1A1AA; font-size: 14px; line-height: 1.6;">
        O seu ambiente multi-tenant isolado foi provisionado com regras de graduação (CBJJ/IBJJF), esteira de check-in de alunos, geração de QR Code Pix direto e landing page exclusiva.
      </p>

      <div style="background: #18181B; border: 1px solid #27272A; border-radius: 12px; padding: 16px; margin: 16px 0;">
        <h4 style="color: #FFFFFF; margin: 0 0 10px 0; font-size: 14px;">🔑 Suas Credenciais de Administrador da Academia:</h4>
        <p style="margin: 4px 0; font-size: 13px; color: #D4D4D8;"><strong>Login (E-mail ou CPF):</strong> <code style="color: #38BDF8;">${escapeHtml(data.ownerEmail)}</code></p>
        <p style="margin: 4px 0; font-size: 13px; color: #D4D4D8;"><strong>Senha:</strong> A senha escolhida no momento do cadastro da academia</p>
        <p style="margin: 4px 0; font-size: 11px; color: #71717A;">Você já foi cadastrado automaticamente como o primeiro Administrador da sua academia.</p>
      </div>

      <a href="${adminUrl}" class="btn-action" target="_blank">
        👉 Acessar Painel Administrativo da Academia
      </a>

      <h3 style="color: #FFFFFF; font-size: 16px; margin-24px 0 12px 0;">Seus Links Exclusivos:</h3>

      <div class="portal-box">
        <span style="font-size: 12px; font-weight: 700; color: #F59E0B; text-transform: uppercase;">🛡️ Gestão & Administração</span>
        <h4 style="color: #FFFFFF; margin: 4px 0 6px 0; font-size: 15px;">Painel do Mestre / Admin</h4>
        <p style="color: #A1A1AA; font-size: 13px; margin: 0 0 8px 0;">Configure turmas, horários, planos, graduações e visualize o faturamento da academia.</p>
        <a href="${adminUrl}" style="color: #38BDF8; font-size: 13px; text-decoration: underline;" target="_blank">${adminUrl}</a>
      </div>

      <div class="portal-box">
        <span style="font-size: 12px; font-weight: 700; color: #10B981; text-transform: uppercase;">🌐 Presença Digital</span>
        <h4 style="color: #FFFFFF; margin: 4px 0 6px 0; font-size: 15px;">Landing Page Oficial</h4>
        <p style="color: #A1A1AA; font-size: 13px; margin: 0 0 8px 0;">Sua página pública com suas cores, logo, grade de horários e formulário para novos alunos.</p>
        <a href="${landingUrl}" style="color: #38BDF8; font-size: 13px; text-decoration: underline;" target="_blank">${landingUrl}</a>
      </div>

      <div class="portal-box">
        <span style="font-size: 12px; font-weight: 700; color: #6366F1; text-transform: uppercase;">📱 Área do Aluno</span>
        <h4 style="color: #FFFFFF; margin: 4px 0 6px 0; font-size: 15px;">Minha Jornada (PWA / Mobile)</h4>
        <p style="color: #A1A1AA; font-size: 13px; margin: 0 0 8px 0;">Onde os alunos realizam check-in nos treinos (24h antes até 4h depois) e registram sua jornada de faixas.</p>
        <a href="${alunoUrl}" style="color: #38BDF8; font-size: 13px; text-decoration: underline;" target="_blank">${alunoUrl}</a>
      </div>

      <div style="background: #18181B; border-left: 4px solid #FF2E4D; padding: 12px 16px; border-radius: 0 8px 8px 0; margin-top: 24px;">
        <p style="color: #E4E4E7; font-size: 13px; margin: 0;">
          <strong>Dica de Primeiro Acesso:</strong> Ao entrar no Painel Administrativo pela primeira vez, cadastre seus primeiros professores e turmas para que seus atletas já possam começar a registrar frequência no tatame.
        </p>
      </div>
    </div>
    <div class="footer">
      TATAMER SaaS © 2026 — Gestão Profissional de Artes Marciais.<br>
      Este é um e-mail automático do sistema. Dúvidas: suporte@tatamer.com.br
    </div>
  </div>
</body>
</html>
`;

    return this.sendEmail({
      to: data.ownerEmail,
      subject,
      html,
      tenantId: data.tenantId,
    });
  }

  /**
   * E-mail 3: Boas-vindas ao Novo Aluno com Usuário e Senha Padrão de Primeiro Acesso
   */
  static async sendStudentWelcomeCredentialsEmail(data: {
    studentName: string;
    studentEmail: string;
    studentCpf?: string | null;
    academyName: string;
    slug: string;
    defaultPassword?: string;
    tenantId?: string;
  }) {
    const baseUrl = this.getBaseUrl();
    const alunoUrl = `${baseUrl}/academia/${data.slug}/aluno`;
    const defaultPassword = data.defaultPassword || "Tatame@123";
    const subject = `🥋 Bem-vindo ao Tatame! Seu acesso ao Minha Jornada | ${data.academyName}`;

    const formattedCpf = data.studentCpf
      ? data.studentCpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4")
      : null;

    const html = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>Acesso ao Minha Jornada - TATAMER</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0A0A0E; color: #E2E8F0; margin: 0; padding: 24px; }
    .card { max-width: 600px; margin: 0 auto; background: #111318; border: 1px solid #27272A; border-radius: 16px; overflow: hidden; }
    .header { background: linear-gradient(135deg, #E11D48 0%, #9F1239 100%); padding: 32px 24px; text-align: center; }
    .header h1 { color: #FFFFFF; margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px; }
    .header p { color: #FFE4E6; margin: 8px 0 0 0; font-size: 14px; font-weight: 500; }
    .content { padding: 32px 24px; }
    .btn-action { display: block; width: 100%; box-sizing: border-box; background: linear-gradient(135deg, #E11D48 0%, #BE123C 100%); color: #FFFFFF !important; text-decoration: none; text-align: center; font-weight: 700; font-size: 15px; padding: 14px 24px; border-radius: 12px; margin: 20px 0; box-shadow: 0 4px 14px rgba(225, 29, 72, 0.35); }
    .cred-box { background: #18181B; border: 1px solid #27272A; border-radius: 12px; padding: 20px; margin: 18px 0; }
    .cred-item { margin: 8px 0; font-size: 14px; color: #E4E4E7; }
    .cred-value { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; background: #09090B; padding: 4px 10px; border-radius: 6px; border: 1px solid #3F3F46; color: #38BDF8; font-weight: 700; }
    .alert-box { background: #451A03; border-left: 4px solid #F59E0B; padding: 14px 16px; border-radius: 0 8px 8px 0; margin: 20px 0; }
    .alert-box p { margin: 0; font-size: 13px; color: #FEF3C7; line-height: 1.5; }
    .footer { border-top: 1px solid #27272A; padding: 20px 24px; text-align: center; font-size: 12px; color: #71717A; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>TATAMER</h1>
      <p>Área do Atleta &bull; ${escapeHtml(data.academyName)}</p>
    </div>
    <div class="content">
      <h2 style="color: #FFFFFF; font-size: 20px; margin-top: 0;">Oss, ${escapeHtml(data.studentName)}! 🥋</h2>
      <p style="color: #A1A1AA; font-size: 14px; line-height: 1.6;">
        Sua matrícula na academia <strong>${escapeHtml(data.academyName)}</strong> foi cadastrada com sucesso! A partir de agora, você tem acesso ao <strong>Minha Jornada</strong> para realizar chamadas de tatame (check-in), acompanhar sua evolução de faixas na CBJJ/IBJJF e consultar suas mensalidades.
      </p>

      <div class="cred-box">
        <h4 style="color: #FFFFFF; margin: 0 0 12px 0; font-size: 15px; font-weight: 700;">
          🔑 Seus Dados de Acesso ao Tatame:
        </h4>
        <div class="cred-item">
          <strong>Usuário de Acesso:</strong> <span class="cred-value">${escapeHtml(data.studentEmail)}</span>
        </div>
        ${
          formattedCpf
            ? `<div class="cred-item">
          <strong>Ou faça login pelo CPF:</strong> <span class="cred-value">${escapeHtml(formattedCpf)}</span>
        </div>`
            : ""
        }
        <div class="cred-item">
          <strong>Senha Provisória Padrão:</strong> <span class="cred-value" style="color: #34D399;">${escapeHtml(defaultPassword)}</span>
        </div>
      </div>

      <div class="alert-box">
        <p>
          ⚠️ <strong>Obrigatoriedade no Primeiro Acesso:</strong><br>
          Por segurança, ao fazer login pela primeira vez com sua senha provisória, o sistema solicitará automaticamente que você <strong>crie sua nova senha pessoal</strong> para continuar no tatame.
        </p>
      </div>

      <a href="${alunoUrl}" class="btn-action" target="_blank">
        👉 Entrar no Minha Jornada Agora
      </a>

      <p style="color: #71717A; font-size: 12px; line-height: 1.5; text-align: center;">
        Link direto: <a href="${alunoUrl}" style="color: #38BDF8;">${alunoUrl}</a>
      </p>
    </div>
    <div class="footer">
      ${data.academyName} &bull; TATAMER SaaS © 2026<br>
      Plataforma Oficial de Gestão para Tatames e Academias de Luta.
    </div>
  </div>
</body>
</html>
`;

    return this.sendEmail({
      to: data.studentEmail,
      subject,
      html,
      tenantId: data.tenantId,
    });
  }

  /**
   * E-mail 4: Boas-vindas ao Novo Administrador do Tatame com Credenciais de Acesso
   */
  static async sendAdminWelcomeCredentialsEmail(data: {
    adminName: string;
    adminEmail: string;
    adminCpf?: string | null;
    academyName: string;
    slug: string;
    defaultPassword?: string;
    tenantId?: string;
  }) {
    const baseUrl = this.getBaseUrl();
    const adminUrl = `${baseUrl}/academia/${data.slug}/admin`;
    const defaultPassword = data.defaultPassword || "Tatame@123";
    const subject = `🛡️ Acesso Administrativo Liberado | ${data.academyName} - TATAMER`;

    const formattedCpf = data.adminCpf
      ? data.adminCpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4")
      : null;

    const html = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>Acesso Administrativo - TATAMER</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0A0A0E; color: #E2E8F0; margin: 0; padding: 24px; }
    .card { max-width: 600px; margin: 0 auto; background: #111318; border: 1px solid #27272A; border-radius: 16px; overflow: hidden; }
    .header { background: linear-gradient(135deg, #7C3AED 0%, #4C1D95 100%); padding: 32px 24px; text-align: center; }
    .header h1 { color: #FFFFFF; margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px; }
    .header p { color: #DDD6FE; margin: 8px 0 0 0; font-size: 14px; font-weight: 500; }
    .content { padding: 32px 24px; }
    .btn-action { display: block; width: 100%; box-sizing: border-box; background: linear-gradient(135deg, #7C3AED 0%, #5B21B6 100%); color: #FFFFFF !important; text-decoration: none; text-align: center; font-weight: 700; font-size: 15px; padding: 14px 24px; border-radius: 12px; margin: 20px 0; box-shadow: 0 4px 14px rgba(124, 58, 237, 0.35); }
    .cred-box { background: #18181B; border: 1px solid #27272A; border-radius: 12px; padding: 20px; margin: 18px 0; }
    .cred-item { margin: 8px 0; font-size: 14px; color: #E4E4E7; }
    .cred-value { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; background: #09090B; padding: 4px 10px; border-radius: 6px; border: 1px solid #3F3F46; color: #A78BFA; font-weight: 700; }
    .alert-box { background: #31135E; border-left: 4px solid #8B5CF6; padding: 14px 16px; border-radius: 0 8px 8px 0; margin: 20px 0; }
    .alert-box p { margin: 0; font-size: 13px; color: #EDE9FE; line-height: 1.5; }
    .footer { border-top: 1px solid #27272A; padding: 20px 24px; text-align: center; font-size: 12px; color: #71717A; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>TATAMER &bull; GESTÃO</h1>
      <p>Acesso Administrativo &bull; ${escapeHtml(data.academyName)}</p>
    </div>
    <div class="content">
      <h2 style="color: #FFFFFF; font-size: 20px; margin-top: 0;">Olá, ${escapeHtml(data.adminName)}! 🥋</h2>
      <p style="color: #A1A1AA; font-size: 14px; line-height: 1.6;">
        Você foi cadastrado como <strong>Administrador do Tatame</strong> na academia <strong>${escapeHtml(data.academyName)}</strong>. A partir de agora, você possui acesso ao painel de gestão para gerenciar alunos, turmas, cobranças, chamadas e regras do tatame.
      </p>

      <div class="cred-box">
        <h4 style="color: #FFFFFF; margin: 0 0 12px 0; font-size: 15px; font-weight: 700;">
          🔑 Suas Credenciais de Acesso Administrativo:
        </h4>
        <div class="cred-item">
          <strong>E-mail de Login:</strong> <span class="cred-value">${escapeHtml(data.adminEmail)}</span>
        </div>
        ${
          formattedCpf
            ? `<div class="cred-item">
          <strong>Ou faça login pelo CPF:</strong> <span class="cred-value">${escapeHtml(formattedCpf)}</span>
        </div>`
            : ""
        }
        <div class="cred-item">
          <strong>Senha Provisória de Acesso:</strong> <span class="cred-value" style="color: #34D399;">${escapeHtml(defaultPassword)}</span>
        </div>
      </div>

      <div class="alert-box">
        <p>
          🛡️ <strong>Acesso Seguro:</strong><br>
          Você pode alterar sua senha a qualquer momento através do menu administrativo ou no seu perfil de acesso.
        </p>
      </div>

      <a href="${adminUrl}" class="btn-action" target="_blank">
        👉 Entrar no Painel Administrativo
      </a>

      <p style="color: #71717A; font-size: 12px; line-height: 1.5; text-align: center;">
        Link direto: <a href="${adminUrl}" style="color: #A78BFA;">${adminUrl}</a>
      </p>
    </div>
    <div class="footer">
      ${data.academyName} &bull; TATAMER SaaS © 2026<br>
      Plataforma Oficial de Gestão para Tatames e Academias de Luta.
    </div>
  </div>
</body>
</html>
`;

    return this.sendEmail({
      to: data.adminEmail,
      subject,
      html,
      tenantId: data.tenantId,
    });
  }

  /**
   * E-mail 5: Boas-vindas ao Novo Professor do Tatame com Perfil Docente Limitado
   */
  static async sendTeacherWelcomeCredentialsEmail(data: {
    teacherName: string;
    teacherEmail: string;
    teacherCpf?: string | null;
    academyName: string;
    slug: string;
    defaultPassword?: string;
    tenantId?: string;
  }) {
    const baseUrl = this.getBaseUrl();
    const adminUrl = `${baseUrl}/academia/${data.slug}/admin`;
    const defaultPassword = data.defaultPassword || "Tatame@123";
    const subject = `🥋 Acesso Docente Liberado | ${data.academyName} - TATAMER`;

    const formattedCpf = data.teacherCpf
      ? data.teacherCpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4")
      : null;

    const html = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>Acesso do Professor - TATAMER</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0A0A0E; color: #E2E8F0; margin: 0; padding: 24px; }
    .card { max-width: 600px; margin: 0 auto; background: #111318; border: 1px solid #27272A; border-radius: 16px; overflow: hidden; }
    .header { background: linear-gradient(135deg, #2563EB 0%, #1E3A8A 100%); padding: 32px 24px; text-align: center; }
    .header h1 { color: #FFFFFF; margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px; }
    .header p { color: #BFDBFE; margin: 8px 0 0 0; font-size: 14px; font-weight: 500; }
    .content { padding: 32px 24px; }
    .btn-action { display: block; width: 100%; box-sizing: border-box; background: linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%); color: #FFFFFF !important; text-decoration: none; text-align: center; font-weight: 700; font-size: 15px; padding: 14px 24px; border-radius: 12px; margin: 20px 0; box-shadow: 0 4px 14px rgba(37, 99, 235, 0.35); }
    .cred-box { background: #18181B; border: 1px solid #27272A; border-radius: 12px; padding: 20px; margin: 18px 0; }
    .cred-item { margin: 8px 0; font-size: 14px; color: #E4E4E7; }
    .cred-value { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; background: #09090B; padding: 4px 10px; border-radius: 6px; border: 1px solid #3F3F46; color: #60A5FA; font-weight: 700; }
    .feature-box { background: #0F172A; border-left: 4px solid #38BDF8; padding: 14px 16px; border-radius: 0 8px 8px 0; margin: 20px 0; }
    .feature-box p { margin: 0; font-size: 13px; color: #E0F2FE; line-height: 1.5; }
    .footer { border-top: 1px solid #27272A; padding: 20px 24px; text-align: center; font-size: 12px; color: #71717A; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>TATAMER &bull; ÁREA DOCENTE</h1>
      <p>Perfil de Tatame &bull; ${escapeHtml(data.academyName)}</p>
    </div>
    <div class="content">
      <h2 style="color: #FFFFFF; font-size: 20px; margin-top: 0;">Oss, Professor(a) ${escapeHtml(data.teacherName)}! 🥋</h2>
      <p style="color: #A1A1AA; font-size: 14px; line-height: 1.6;">
        Você foi cadastrado como <strong>Professor/Instrutor</strong> na academia <strong>${escapeHtml(data.academyName)}</strong>. Seu acesso ao sistema possui <strong>perfil focado nas rotinas do tatame</strong>.
      </p>

      <div class="feature-box">
        <p>
          📋 <strong>Seu Escopo de Acesso no Tatame:</strong><br>
          &bull; <strong>Chamada em Tatame:</strong> Registro rápido de presenças e frequência dos alunos.<br>
          &bull; <strong>Grade de Turmas:</strong> Horários, faixas etárias e modalidades que você ministra.<br>
          &bull; <strong>Currículo de Técnicas:</strong> Posições, passagens, finalizações e vídeos instrucionais.<br>
          &bull; <strong>Ficha de Alunos & Graduação:</strong> Consulta de graduações, faixas, graus e carências oficiais (CBJJ/IBJJF).<br>
          &bull; <strong>Mural:</strong> Postagem de recados e avisos pedagógicos do tatame.
        </p>
      </div>

      <div class="cred-box">
        <h4 style="color: #FFFFFF; margin: 0 0 12px 0; font-size: 15px; font-weight: 700;">
          🔑 Seus Dados de Acesso:
        </h4>
        <div class="cred-item">
          <strong>E-mail de Login:</strong> <span class="cred-value">${escapeHtml(data.teacherEmail)}</span>
        </div>
        ${
          formattedCpf
            ? `<div class="cred-item">
          <strong>Ou faça login pelo CPF:</strong> <span class="cred-value">${escapeHtml(formattedCpf)}</span>
        </div>`
            : ""
        }
        <div class="cred-item">
          <strong>Senha Provisória de Acesso:</strong> <span class="cred-value" style="color: #34D399;">${escapeHtml(defaultPassword)}</span>
        </div>
      </div>

      <a href="${adminUrl}" class="btn-action" target="_blank">
        👉 Entrar no Painel do Tatame
      </a>

      <p style="color: #71717A; font-size: 12px; line-height: 1.5; text-align: center;">
        Link direto: <a href="${adminUrl}" style="color: #60A5FA;">${adminUrl}</a>
      </p>
    </div>
    <div class="footer">
      ${data.academyName} &bull; TATAMER SaaS © 2026<br>
      Plataforma Oficial de Gestão para Tatames e Academias de Luta.
    </div>
  </div>
</body>
</html>
`;

    return this.sendEmail({
      to: data.teacherEmail,
      subject,
      html,
      tenantId: data.tenantId,
    });
  }

  /**
   * E-mail 6: Notificação de Aprovação de Matrícula do Aluno (Validação pelo Professor ou Admin)
   */
  static async sendStudentApprovedNotificationEmail(data: {
    studentName: string;
    studentEmail: string;
    studentCpf?: string | null;
    academyName: string;
    slug: string;
    rankName?: string;
    stripes?: number;
    hasOwnPassword?: boolean;
    defaultPassword?: string;
    tenantId?: string;
  }) {
    const baseUrl = this.getBaseUrl();
    const alunoUrl = `${baseUrl}/academia/${data.slug}/aluno`;
    const subject = `🥋 Matrícula Aprovada! Seu acesso ao tatame está liberado | ${data.academyName}`;

    const formattedCpf = data.studentCpf
      ? data.studentCpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4")
      : null;

    const html = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>Matrícula Aprovada - TATAMER</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0A0A0E; color: #E2E8F0; margin: 0; padding: 24px; }
    .card { max-width: 600px; margin: 0 auto; background: #111318; border: 1px solid #27272A; border-radius: 16px; overflow: hidden; }
    .header { background: linear-gradient(135deg, #059669 0%, #047857 100%); padding: 32px 24px; text-align: center; }
    .header h1 { color: #FFFFFF; margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px; }
    .header p { color: #A7F3D0; margin: 8px 0 0 0; font-size: 14px; font-weight: 500; }
    .content { padding: 32px 24px; }
    .btn-action { display: block; width: 100%; box-sizing: border-box; background: linear-gradient(135deg, #059669 0%, #047857 100%); color: #FFFFFF !important; text-decoration: none; text-align: center; font-weight: 700; font-size: 15px; padding: 14px 24px; border-radius: 12px; margin: 20px 0; box-shadow: 0 4px 14px rgba(5, 150, 105, 0.35); }
    .cred-box { background: #18181B; border: 1px solid #27272A; border-radius: 12px; padding: 20px; margin: 18px 0; }
    .cred-item { margin: 8px 0; font-size: 14px; color: #E4E4E7; }
    .cred-value { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; background: #09090B; padding: 4px 10px; border-radius: 6px; border: 1px solid #3F3F46; color: #34D399; font-weight: 700; }
    .rank-box { background: #064E3B; border: 1px solid #059669; border-radius: 12px; padding: 14px 18px; margin: 18px 0; }
    .footer { border-top: 1px solid #27272A; padding: 20px 24px; text-align: center; font-size: 12px; color: #71717A; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>MATRÍCULA APROVADA! 🥋</h1>
      <p>Seu acesso ao tatame está liberado &bull; ${escapeHtml(data.academyName)}</p>
    </div>
    <div class="content">
      <h2 style="color: #FFFFFF; font-size: 20px; margin-top: 0;">Oss, ${escapeHtml(data.studentName)}!</h2>
      <p style="color: #A1A1AA; font-size: 14px; line-height: 1.6;">
        Temos uma ótima notícia! Sua solicitação de cadastro na academia <strong>${escapeHtml(data.academyName)}</strong> foi avaliada e <strong>APROVADA</strong> pelo corpo docente / administração do tatame.
      </p>

      ${
        data.rankName
          ? `<div class="rank-box">
        <p style="margin: 0; font-size: 14px; color: #D1FAE5; font-weight: 600;">
          Faixa Inicial Atribuída: <strong>${escapeHtml(data.rankName)}</strong> ${
              data.stripes && data.stripes > 0 ? `(${data.stripes}º Grau)` : ""
            }
        </p>
      </div>`
          : ""
      }

      <div class="cred-box">
        <h4 style="color: #FFFFFF; margin: 0 0 12px 0; font-size: 15px; font-weight: 700;">
          🔑 Como Acessar o Minha Jornada:
        </h4>
        <div class="cred-item">
          <strong>Login (E-mail):</strong> <span class="cred-value">${escapeHtml(data.studentEmail)}</span>
        </div>
        ${
          formattedCpf
            ? `<div class="cred-item">
          <strong>Ou faça login pelo CPF:</strong> <span class="cred-value">${escapeHtml(formattedCpf)}</span>
        </div>`
            : ""
        }
        <div class="cred-item">
          <strong>Senha de Acesso:</strong> ${
            data.hasOwnPassword
              ? '<span style="color: #A7F3D0;">A senha cadastrada por você no momento da inscrição.</span>'
              : `<span class="cred-value" style="color: #FBBF24;">${escapeHtml(data.defaultPassword || "Tatame@123")}</span> <em style="font-size: 11px; color: #71717A;">(troca obrigatória no primeiro acesso)</em>`
          }
        </div>
      </div>

      <a href="${alunoUrl}" class="btn-action" target="_blank">
        👉 Entrar no Minha Jornada & Fazer Check-in
      </a>

      <div style="background: #18181B; border-left: 4px solid #10B981; padding: 12px 16px; border-radius: 0 8px 8px 0; margin-top: 20px;">
        <p style="color: #E4E4E7; font-size: 12px; margin: 0; line-height: 1.5;">
          <strong>Dica para o Tatame:</strong> Lembre-se de realizar o check-in no aplicativo antes de cada treino (liberado 24h antes até 4h após o início) para computar presença oficial na sua contagem de graduação.
        </p>
      </div>

      <p style="color: #71717A; font-size: 12px; line-height: 1.5; text-align: center; margin-top: 20px;">
        Link direto: <a href="${alunoUrl}" style="color: #34D399;">${alunoUrl}</a>
      </p>
    </div>
    <div class="footer">
      ${data.academyName} &bull; TATAMER SaaS © 2026<br>
      Plataforma Oficial de Gestão para Tatames e Academias de Luta.
    </div>
  </div>
</body>
</html>
`;

    return this.sendEmail({
      to: data.studentEmail,
      subject,
      html,
      tenantId: data.tenantId,
    });
  }

  /**
   * E-mail 7: Notificação de Solicitação de Cadastro Recebida (Aguardando Aprovação)
   */
  static async sendStudentRegistrationPendingEmail(data: {
    studentName: string;
    studentEmail: string;
    academyName: string;
    slug: string;
    tenantId?: string;
  }) {
    const baseUrl = this.getBaseUrl();
    const alunoUrl = `${baseUrl}/academia/${data.slug}/aluno`;
    const subject = `🥋 Cadastro Recebido! Aguardando Validação da Academia | ${data.academyName}`;

    const html = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>Cadastro em Análise - TATAMER</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0A0A0E; color: #E2E8F0; margin: 0; padding: 24px; }
    .card { max-width: 600px; margin: 0 auto; background: #111318; border: 1px solid #27272A; border-radius: 16px; overflow: hidden; }
    .header { background: linear-gradient(135deg, #D97706 0%, #B45309 100%); padding: 32px 24px; text-align: center; }
    .header h1 { color: #FFFFFF; margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px; }
    .header p { color: #FDE68A; margin: 8px 0 0 0; font-size: 14px; font-weight: 500; }
    .content { padding: 32px 24px; }
    .alert-box { background: #451A03; border-left: 4px solid #F59E0B; padding: 14px 16px; border-radius: 0 8px 8px 0; margin: 18px 0; }
    .footer { border-top: 1px solid #27272A; padding: 20px 24px; text-align: center; font-size: 12px; color: #71717A; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>SOLICITAÇÃO RECEBIDA! ⏳</h1>
      <p>Em análise pela equipe &bull; ${escapeHtml(data.academyName)}</p>
    </div>
    <div class="content">
      <h2 style="color: #FFFFFF; font-size: 20px; margin-top: 0;">Olá, ${escapeHtml(data.studentName)}!</h2>
      <p style="color: #A1A1AA; font-size: 14px; line-height: 1.6;">
        Recebemos sua solicitação de cadastro na academia <strong>${escapeHtml(data.academyName)}</strong>. 
      </p>

      <div class="alert-box">
        <p style="margin: 0; font-size: 13px; color: #FEF3C7; line-height: 1.5;">
          📋 <strong>Status: Aguardando Validação</strong><br>
          Para garantir a segurança do tatame e a correta enturmação, o professor ou administrador do tatame irá validar seus dados e liberar seu acesso ao Minha Jornada.
        </p>
      </div>

      <p style="color: #D4D4D8; font-size: 13px; line-height: 1.6;">
        Assim que a liberação for concluída, você receberá um novo e-mail confirmando a ativação para que possa realizar check-ins e acompanhar sua evolução no tatame.
      </p>

      <p style="color: #71717A; font-size: 12px; line-height: 1.5; text-align: center; margin-top: 24px;">
        Página da academia: <a href="${alunoUrl}" style="color: #FBBF24;">${escapeHtml(data.academyName)}</a>
      </p>
    </div>
    <div class="footer">
      ${data.academyName} &bull; TATAMER SaaS © 2026<br>
      Plataforma Oficial de Gestão para Tatames e Academias de Luta.
    </div>
  </div>
</body>
</html>
`;

    return this.sendEmail({
      to: data.studentEmail,
      subject,
      html,
      tenantId: data.tenantId,
    });
  }

  /**
   * Notificação de Novo Comunicado / Aviso do Tatame aos Alunos
   */
  static async sendAnnouncementEmail(data: {
    studentEmail: string;
    studentName: string;
    academyName: string;
    slug: string;
    announcementTitle: string;
    announcementContent: string;
    tenantId?: string;
  }) {
    const baseUrl = this.getBaseUrl();
    const portalUrl = `${baseUrl}/academia/${data.slug}/aluno`;
    const subject = `📢 ${data.academyName}: ${data.announcementTitle}`;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(data.announcementTitle)}</title>
  <style>
    body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #0A0A0C; color: #FFFFFF; margin: 0; padding: 24px 16px; }
    .card { background-color: #14141A; border: 1px solid #27272A; border-radius: 16px; max-width: 580px; margin: 0 auto; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.5); }
    .header { background: linear-gradient(135deg, #FF2E4D 0%, #991B1B 100%); padding: 24px; text-align: center; }
    .header h1 { margin: 0; font-size: 20px; font-weight: 800; color: #FFFFFF; }
    .content { padding: 28px 24px; }
    .alert-box { background-color: #1C1917; border-left: 4px solid #F59E0B; padding: 14px 16px; border-radius: 8px; margin: 18px 0; }
    .btn { display: inline-block; background-color: #FF2E4D; color: #FFFFFF !important; text-decoration: none; padding: 12px 24px; font-weight: bold; font-size: 14px; border-radius: 10px; text-align: center; margin: 20px 0; }
    .footer { background-color: #0D0D11; padding: 16px; text-align: center; font-size: 11px; color: #71717A; border-top: 1px solid #27272A; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>🥋 ${escapeHtml(data.academyName)}</h1>
    </div>
    <div class="content">
      <p style="font-size: 15px; color: #E4E4E7; margin: 0 0 12px 0;">Olá, <strong>${escapeHtml(data.studentName)}</strong>!</p>
      
      <div class="alert-box">
        <h3 style="margin: 0 0 8px 0; font-size: 16px; color: #F59E0B;">📢 ${escapeHtml(data.announcementTitle)}</h3>
        <p style="margin: 0; font-size: 13px; color: #D4D4D8; line-height: 1.6; white-space: pre-line;">${escapeHtml(data.announcementContent)}</p>
      </div>

      <p style="font-size: 13px; color: #A1A1AA; line-height: 1.6;">
        Fique sempre atento às atualizações do tatame, regras de aula e eventos oficiais da sua academia.
      </p>

      <div style="text-align: center;">
        <a href="${portalUrl}" class="btn">Acessar Minha Jornada</a>
      </div>
    </div>
    <div class="footer">
      ${data.academyName} &bull; TATAMER SaaS © 2026<br>
      Plataforma Oficial de Gestão para Tatames e Academias de Luta.
    </div>
  </div>
</body>
</html>
`;

    return this.sendEmail({
      to: data.studentEmail,
      subject,
      html,
      tenantId: data.tenantId,
    });
  }
}
