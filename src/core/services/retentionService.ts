import { createAdminClient } from "@/lib/supabase/server";
import { withTenantDb } from "@/lib/db";
import { WhatsAppService } from "@/core/services/whatsappService";
import { PushService } from "@/core/services/pushService";
import { EmailService } from "@/core/services/emailService";
import { escapeHtml } from "@/lib/sanitize";
import { MultiLLMService } from "@/core/ai/llmProvider";
import { getFirstNameOrAlias } from "@/core/ai/piiSanitizer";

export interface AbsentStudentInfo {
  studentId: string;
  fullName: string;
  phone: string | null;
  email: string | null;
  isMinor: boolean;
  guardianName?: string | null;
  guardianPhone?: string | null;
  lastAttendanceDate: string | null;
  daysAbsent: number;
  rankName?: string;
  stripes?: number;
}

export class RetentionService {
  /**
   * Consulta alunos ativos sem check-in há X dias (query agregada sem N+1, sob RLS).
   */
  static async getAbsentStudents(
    tenantId: string,
    daysThreshold: number = 30
  ): Promise<AbsentStudentInfo[]> {
    return withTenantDb(tenantId, async (client) => {
      const { rows } = await client.query(
        `SELECT
           s.id AS student_id,
           s.is_minor,
           s.created_at,
           u.full_name,
           u.email,
           u.phone,
           (SELECT MAX(a.session_date) FROM public.attendances a WHERE a.student_id = s.id AND a.tenant_id = s.tenant_id) AS last_attendance_date,
           (
             SELECT rc.rank_name
             FROM public.student_graduations sg
             JOIN public.ranks_config rc ON rc.id = sg.rank_id
             WHERE sg.student_id = s.id AND sg.tenant_id = s.tenant_id
             ORDER BY sg.graduation_date DESC, sg.created_at DESC
             LIMIT 1
           ) AS rank_name,
           (
             SELECT sg.stripes
             FROM public.student_graduations sg
             WHERE sg.student_id = s.id AND sg.tenant_id = s.tenant_id
             ORDER BY sg.graduation_date DESC, sg.created_at DESC
             LIMIT 1
           ) AS stripes,
           (
             SELECT gu.full_name
             FROM public.student_guardians stg
             JOIN public.guardians g ON g.id = stg.guardian_id
             JOIN public.app_users gu ON gu.id = g.user_id
             WHERE stg.student_id = s.id AND stg.tenant_id = s.tenant_id
             LIMIT 1
           ) AS guardian_name,
           (
             SELECT gu.phone
             FROM public.student_guardians stg
             JOIN public.guardians g ON g.id = stg.guardian_id
             JOIN public.app_users gu ON gu.id = g.user_id
             WHERE stg.student_id = s.id AND stg.tenant_id = s.tenant_id
             LIMIT 1
           ) AS guardian_phone
         FROM public.students s
         JOIN public.app_users u ON u.id = s.user_id
         WHERE s.tenant_id = $1 AND s.status = 'active'`,
        [tenantId]
      );

      const now = Date.now();
      const absentStudents: AbsentStudentInfo[] = [];

      for (const r of rows) {
        const lastDateRaw = r.last_attendance_date || r.created_at;
        const lastMs = new Date(lastDateRaw).getTime();
        const diffDays = Math.floor((now - lastMs) / (1000 * 60 * 60 * 24));

        if (diffDays >= daysThreshold) {
          const lastDateFormatted = r.last_attendance_date
            ? r.last_attendance_date instanceof Date
              ? r.last_attendance_date.toISOString().split("T")[0]
              : String(r.last_attendance_date).split("T")[0]
            : null;

          absentStudents.push({
            studentId: r.student_id,
            fullName: r.full_name || "Atleta",
            phone: r.phone || null,
            email: r.email || null,
            isMinor: Boolean(r.is_minor),
            guardianName: r.guardian_name || null,
            guardianPhone: r.guardian_phone || null,
            lastAttendanceDate: lastDateFormatted,
            daysAbsent: diffDays,
            rankName: r.rank_name || "Faixa Branca",
            stripes: Number(r.stripes || 0),
          });
        }
      }

      return absentStudents.sort((a, b) => b.daysAbsent - a.daysAbsent);
    });
  }

  /**
   * Dispara a mensagem motivacional "Sentimos sua Falta" para um aluno específico ausente.
   */
  static async sendRetentionMessage(params: {
    tenantId: string;
    studentId: string;
    daysAbsent: number;
    customMessage?: string;
  }) {
    const { tenantId, studentId, daysAbsent, customMessage } = params;
    const supabase = createAdminClient();

    const { data: tenant } = await supabase
      .from("tenants")
      .select("slug, trade_name, name")
      .eq("id", tenantId)
      .single();

    const { data: student } = await supabase
      .from("students")
      .select(`
        id,
        is_minor,
        user_id,
        app_users(full_name, phone, email),
        student_guardians(
          guardians(
            app_users(full_name, phone)
          )
        )
      `)
      .eq("id", studentId)
      .eq("tenant_id", tenantId)
      .single();

    if (!student || !tenant) {
      throw new Error("Aluno ou academia não encontrados para disparo de retenção.");
    }

    const academyName = tenant.trade_name || tenant.name || "Tatame";
    const studentUser: any = Array.isArray(student.app_users) ? student.app_users[0] : student.app_users;
    const studentName = studentUser?.full_name || "Guerreiro";
    const origin = process.env.NEXT_PUBLIC_APP_URL || "https://tatamer.com.br";
    const portalUrl = `${origin}/academia/${tenant.slug}/aluno`;

    let targetPhone: string | null = null;
    let greetingName = studentName;

    const guardiansList: any = student.student_guardians;
    const firstGuardian: any = Array.isArray(guardiansList) ? guardiansList[0]?.guardians : null;
    const guardianUser: any = Array.isArray(firstGuardian?.app_users) ? firstGuardian?.app_users[0] : firstGuardian?.app_users;

    if (student.is_minor && guardianUser?.phone) {
      targetPhone = guardianUser.phone;
      greetingName = guardianUser.full_name || `Pais de ${studentName}`;
    } else {
      targetPhone = studentUser?.phone || null;
    }

    const defaultMsg =
      `🥋 *${academyName.toUpperCase()} | SENTIMOS SUA FALTA NO TATAME!*\n\n` +
      `Olá, *${greetingName}*!\n\n` +
      `Notamos que já se passaram *${daysAbsent} dias* desde o seu último treino conosco.\n\n` +
      `Sabemos que a rotina é intensa, mas lembre-se: a constância no tatame é o segredo da evolução e da disciplina marcial! O seu lugar no treino está reservado e os companheiros estão te esperando.\n\n` +
      `📲 *Consulte os horários da sua turma e faça seu check-in:*\n` +
      `${portalUrl}\n\n` +
      `_Mensagem carinhosa da equipe ${academyName}._`;

    const finalMessage = customMessage || defaultMsg;
    let wppSuccess = false;

    if (targetPhone) {
      const res = await WhatsAppService.sendTextMessage(targetPhone, finalMessage, tenantId);
      wppSuccess = res.success;
    }

    if (student.user_id) {
      await PushService.sendToUser(
        student.user_id,
        {
          title: `🥋 ${academyName}: Sentimos sua falta!`,
          body: `Já faz ${daysAbsent} dias do seu último treino. Que tal voltar ao tatame esta semana?`,
          url: `/academia/${tenant.slug}/aluno`,
          tag: `retention-${studentId}`,
        },
        tenantId
      ).catch(() => {});
    }

    if (studentUser?.email && !String(studentUser.email).endsWith("@tatamer.internal")) {
      const safeAcademy = escapeHtml(academyName);
      const safeStudent = escapeHtml(studentName);
      await EmailService.sendEmail({
        to: studentUser.email,
        subject: `🥋 ${academyName}: Sentimos sua falta no tatame!`,
        html: `
          <div style="font-family: Arial, sans-serif; background-color: #18191C; color: #F4F4F1; padding: 24px;">
            <div style="max-width: 560px; margin: 0 auto; background-color: #25272D; border: 1px solid #3C4049; border-radius: 16px; padding: 24px;">
              <h2 style="color: #FF4D58; margin-top: 0;">🥋 ${safeAcademy}</h2>
              <p>Olá, <strong>${safeStudent}</strong>!</p>
              <p style="color: #C4C6CC; line-height: 1.6;">
                Notamos que já faz <strong>${daysAbsent} dias</strong> desde o seu último treino no tatame.
              </p>
              <div style="text-align: center; margin: 24px 0;">
                <a href="${portalUrl}" style="background-color: #D9232E; color: #F4F4F1; text-decoration: none; padding: 12px 24px; border-radius: 10px; font-weight: bold; display: inline-block;">Ver Horários & Check-in</a>
              </div>
            </div>
          </div>
        `,
        tenantId,
      }).catch(() => {});
    }

    try {
      await withTenantDb(tenantId, async (client) => {
        await client.query(
          `INSERT INTO public.retention_logs (tenant_id, student_id, days_absent, channel, message_sent)
           VALUES ($1, $2, $3, 'all', $4)`,
          [tenantId, studentId, daysAbsent, finalMessage]
        );
      });
    } catch {
      // Não-bloqueante
    }

    return { success: true, wppSuccess, studentName, daysAbsent };
  }

  /**
   * Disparo em lote da régua anti-desistência para todos os alunos ausentes há X dias.
   */
  static async triggerBatchRetention(tenantId: string, daysThreshold: number = 30) {
    const absentStudents = await this.getAbsentStudents(tenantId, daysThreshold);

    let sentCount = 0;
    let failedCount = 0;

    for (const student of absentStudents) {
      try {
        await this.sendRetentionMessage({
          tenantId,
          studentId: student.studentId,
          daysAbsent: student.daysAbsent,
        });
        sentCount++;
        await new Promise((r) => setTimeout(r, 300));
      } catch {
        failedCount++;
      }
    }

    return {
      totalAbsent: absentStudents.length,
      sentCount,
      failedCount,
      daysThreshold,
    };
  }

  /**
   * Gera rascunho de mensagem empática de retenção com IA (sem envio de PII sensível).
   */
  static async generateAIRetentionDraft(params: {
    tenantId: string;
    academyName: string;
    studentName: string;
    daysAbsent: number;
    isMinor?: boolean;
    rankName?: string;
  }) {
    const safeFirstName = getFirstNameOrAlias(params.studentName, "Atleta");
    const audienceLabel = params.isMinor ? "responsável por aluno Kids" : "atleta";

    const response = await MultiLLMService.complete({
      systemPrompt:
        "Você é o assistente de retenção de dojos do TATAMER. Escreva mensagens curtas (máximo 4 linhas), respeitosas e motivadoras em português do Brasil para WhatsApp, sem promessas irreais e sem solicitar dados sensíveis.",
      prompt: `Redija uma mensagem de retenção para ${audienceLabel} (${safeFirstName}) da academia "${params.academyName}", ausente há ${params.daysAbsent} dias (graduação atual: ${params.rankName || "Faixa Branca"}).`,
      tier: "fast",
      temperature: 0.5,
      maxTokens: 250,
      tenantId: params.tenantId,
      feature: "retention_draft",
    });

    return {
      draft: response.text,
      provider: response.provider,
      model: response.model,
      latencyMs: response.latencyMs,
    };
  }
}
