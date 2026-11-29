import { createAdminClient } from "@/lib/supabase/server";

export interface CreateKidsEvaluationInput {
  tenantId: string;
  studentId: string;
  teacherId?: string;
  periodLabel?: string;
  disciplineScore: number; // 1-5
  respectScore: number;    // 1-5
  focusScore: number;      // 1-5
  teamworkScore: number;   // 1-5
  teacherFeedback?: string;
}

export class KidsEvaluationService {
  /**
   * Salva uma avaliação pedagógica do aluno infantil (Boletim Marcial).
   */
  static async createEvaluation(input: CreateKidsEvaluationInput) {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from("kids_evaluations")
      .insert({
        tenant_id: input.tenantId,
        student_id: input.studentId,
        teacher_id: input.teacherId || null,
        period_label: input.periodLabel || "1º Ciclo Pedagógico",
        discipline_score: Math.min(5, Math.max(1, input.disciplineScore)),
        respect_score: Math.min(5, Math.max(1, input.respectScore)),
        focus_score: Math.min(5, Math.max(1, input.focusScore)),
        teamwork_score: Math.min(5, Math.max(1, input.teamworkScore)),
        teacher_feedback: input.teacherFeedback || null,
      })
      .select(`
        *,
        teachers(app_users(full_name))
      `)
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  /**
   * Lista o histórico de boletins marciais de um aluno Kids.
   */
  static async listStudentEvaluations(tenantId: string, studentId: string) {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from("kids_evaluations")
      .select(`
        id,
        period_label,
        evaluation_date,
        discipline_score,
        respect_score,
        focus_score,
        teamwork_score,
        teacher_feedback,
        created_at,
        teachers(app_users(full_name))
      `)
      .eq("tenant_id", tenantId)
      .eq("student_id", studentId)
      .order("evaluation_date", { ascending: false });

    if (error) throw new Error(error.message);

    // Calcula médias gerais
    let avgDiscipline = 0;
    let avgRespect = 0;
    let avgFocus = 0;
    let avgTeamwork = 0;
    const count = data?.length || 0;

    if (count > 0) {
      avgDiscipline = Math.round((data.reduce((acc, curr) => acc + curr.discipline_score, 0) / count) * 10) / 10;
      avgRespect = Math.round((data.reduce((acc, curr) => acc + curr.respect_score, 0) / count) * 10) / 10;
      avgFocus = Math.round((data.reduce((acc, curr) => acc + curr.focus_score, 0) / count) * 10) / 10;
      avgTeamwork = Math.round((data.reduce((acc, curr) => acc + curr.teamwork_score, 0) / count) * 10) / 10;
    }

    return {
      evaluations: data || [],
      averages: {
        discipline: avgDiscipline,
        respect: avgRespect,
        focus: avgFocus,
        teamwork: avgTeamwork,
        overall: Math.round(((avgDiscipline + avgRespect + avgFocus + avgTeamwork) / 4) * 10) / 10,
      },
    };
  }

  /**
   * Gera o texto formatado para envio do Boletim Marcial aos pais pelo WhatsApp.
   */
  static formatWhatsAppReport(
    studentName: string,
    evaluation: any,
    academyName: string,
    guardianPhone?: string
  ): { text: string; whatsappUrl: string | null } {
    const star = (score: number) => "⭐".repeat(score);

    const text = `🥋 *BOLETIM DO PEQUENO SAMURAI — ${academyName.toUpperCase()}* 🥋\n\n` +
      `Olá! Segue a avaliação pedagógica de tatame do(a) atleta *${studentName}* (${evaluation.period_label}):\n\n` +
      `🎖️ *Disciplina & Postura:* ${star(evaluation.discipline_score)} (${evaluation.discipline_score}/5)\n` +
      `🤝 *Respeito aos Pais e Mestres:* ${star(evaluation.respect_score)} (${evaluation.respect_score}/5)\n` +
      `🎯 *Foco & Atenção nas Instruções:* ${star(evaluation.focus_score)} (${evaluation.focus_score}/5)\n` +
      `🤜🤛 *Espírito de Equipe & Superação:* ${star(evaluation.teamwork_score)} (${evaluation.teamwork_score}/5)\n\n` +
      (evaluation.teacher_feedback ? `📝 *Mensagem do Professor:* "${evaluation.teacher_feedback}"\n\n` : "") +
      `Parabéns pela dedicação e pelo crescimento contínuo dentro e fora do tatame! Oss! 🔥`;

    const cleanPhone = guardianPhone?.replace(/\D/g, "");
    const formattedPhone = cleanPhone
      ? cleanPhone.startsWith("55")
        ? cleanPhone
        : `55${cleanPhone}`
      : null;

    const whatsappUrl = formattedPhone ? `https://wa.me/${formattedPhone}?text=${encodeURIComponent(text)}` : null;

    return { text, whatsappUrl };
  }
}
