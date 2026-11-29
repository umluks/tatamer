import { createAdminClient } from "@/lib/supabase/server";
import { WhatsAppService } from "@/core/services/whatsappService";
import { PushService } from "@/core/services/pushService";
import { EmailService } from "@/core/services/emailService";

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
   * Consulta alunos ativos que estão sem realizar check-in há X dias (Padrão: 30 dias).
   */
  static async getAbsentStudents(
    tenantId: string,
    daysThreshold: number = 30
  ): Promise<AbsentStudentInfo[]> {
    const supabase = createAdminClient();
    const now = new Date();

    // 1. Busca todos os alunos ativos da academia
    const { data: students, error } = await supabase
      .from("students")
      .select(`
        id,
        is_minor,
        created_at,
        app_users!inner(id, full_name, email, phone),
        student_guardians(
          guardians(
            app_users(full_name, phone)
          )
        ),
        student_graduations(
          stripes,
          modality_ranks(name)
        )
      `)
      .eq("tenant_id", tenantId)
      .eq("status", "active");

    if (error || !students) return [];

    const absentStudents: AbsentStudentInfo[] = [];

    // 2. Para cada aluno, busca a data da última presença registrada
    for (const st of students) {
      const { data: lastAtt } = await supabase
        .from("attendances")
        .select("session_date, checked_in_at")
        .eq("tenant_id", tenantId)
        .eq("student_id", st.id)
        .order("session_date", { ascending: false })
        .limit(1)
        .maybeSingle();

      const lastDateStr = lastAtt?.session_date || lastAtt?.checked_in_at || st.created_at;
      const lastDate = new Date(lastDateStr);
      const diffMs = now.getTime() - lastDate.getTime();
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      if (diffDays >= daysThreshold) {
        const latestGrad = st.student_graduations?.[0];
        const studentUser: any = Array.isArray(st.app_users) ? st.app_users[0] : st.app_users;
        const guardiansList: any = st.student_guardians;
        const firstGuardian: any = Array.isArray(guardiansList) ? guardiansList[0]?.guardians : null;
        const guardianUser: any = Array.isArray(firstGuardian?.app_users) ? firstGuardian?.app_users[0] : firstGuardian?.app_users;

        absentStudents.push({
          studentId: st.id,
          fullName: studentUser?.full_name || "Atleta",
          phone: studentUser?.phone || null,
          email: studentUser?.email || null,
          isMinor: st.is_minor || false,
          guardianName: guardianUser?.full_name || null,
          guardianPhone: guardianUser?.phone || null,
          lastAttendanceDate: lastAtt?.session_date || null,
          daysAbsent: diffDays,
          rankName: (latestGrad?.modality_ranks as any)?.name || "Faixa Branca",
          stripes: latestGrad?.stripes || 0,
        });
      }
    }

    return absentStudents.sort((a, b) => b.daysAbsent - a.daysAbsent);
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

    // 1. Busca dados da academia e do aluno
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
      .single();

    if (!student || !tenant) {
      throw new Error("Aluno ou academia não encontrados para disparo de retenção.");
    }

    const academyName = tenant.trade_name || tenant.name || "Tatame";
    const studentUser: any = Array.isArray(student.app_users) ? student.app_users[0] : student.app_users;
    const studentName = studentUser?.full_name || "Guerreiro";
    const origin = process.env.NEXT_PUBLIC_APP_URL || "https://fightcore.com.br";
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

    // 1. WhatsApp 1 a 1
    if (targetPhone) {
      const res = await WhatsAppService.sendTextMessage(targetPhone, finalMessage, tenantId);
      wppSuccess = res.success;
    }

    // 2. Push Notification no PWA
    if (student.user_id) {
      await PushService.sendToUser(student.user_id, {
        title: `🥋 ${academyName}: Sentimos sua falta!`,
        body: `Já faz ${daysAbsent} dias do seu último treino. Que tal voltar ao tatame esta semana?`,
        url: `/academia/${tenant.slug}/aluno`,
        tag: `retention-${studentId}`,
      }, tenantId).catch(() => {});
    }

    // 3. E-mail Institucional
    if (studentUser?.email) {
      await EmailService.sendEmail({
        to: studentUser.email,
        subject: `🥋 ${academyName}: Sentimos sua falta no tatame!`,
        html: `
          <div style="font-family: Arial, sans-serif; background-color: #0A0A0C; color: #FFF; padding: 24px;">
            <div style="max-width: 560px; margin: 0 auto; background-color: #14141A; border: 1px solid #27272A; border-radius: 16px; padding: 24px;">
              <h2 style="color: #FF2E4D; margin-top: 0;">🥋 ${academyName}</h2>
              <p>Olá, <strong>${studentName}</strong>!</p>
              <p style="color: #D4D4D8; line-height: 1.6;">
                Notamos que já faz <strong>${daysAbsent} dias</strong> desde o seu último treino no tatame.
                Sua disciplina e presença fazem falta nos treinos e na evolução da turma!
              </p>
              <p style="color: #A1A1AA;">Que tal programar seu retorno esta semana? Os treinos continuam a todo vapor.</p>
              <div style="text-align: center; margin: 24px 0;">
                <a href="${portalUrl}" style="background-color: #FF2E4D; color: #FFF; text-decoration: none; padding: 12px 24px; border-radius: 10px; font-weight: bold; display: inline-block;">Ver Horários & Check-in</a>
              </div>
            </div>
          </div>
        `,
        tenantId,
      }).catch(() => {});
    }

    // 4. Registro no log de retenção
    try {
      await supabase.from("retention_logs").insert({
        tenant_id: tenantId,
        student_id: studentId,
        days_absent: daysAbsent,
        channel: "all",
        message_sent: finalMessage,
      });
    } catch (_) {}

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
        // Delay de segurança entre envios
        await new Promise((r) => setTimeout(r, 600));
      } catch (err) {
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
}
