import { createAdminClient } from "@/lib/supabase/server";
import { CBJJService } from "./cbjjService";

export interface StudentReadiness {
  studentId: string;
  fullName: string;
  email: string;
  avatarUrl: string | null;
  birthDate: string;
  isMinor: boolean;
  modalityId: string;
  modalityName: string;
  currentRankId: string;
  currentRankName: string;
  currentBeltColor: string;
  currentStripes: number;
  lastGraduationDate: string;
  // Métricas de tatame
  attendancesSinceGraduation: number;
  monthsSinceGraduation: number;
  targetClasses: number;
  targetMonths: number;
  attendanceProgress: number; // 0 - 100%
  tenureProgress: number;      // 0 - 100%
  overallProgress: number;     // média ponderada
  isReady: boolean;
  nextStepType: "stripe" | "belt" | "max_rank";
  targetRankId: string | null;
  targetRankName: string | null;
  targetBeltColor: string | null;
  targetStripes: number;
  readinessLabel: string;
}

export interface ReadinessSummary {
  totalStudents: number;
  eligibleCount: number;
  inProgressCount: number;
  byModality: Record<string, { total: number; eligible: number }>;
  students: StudentReadiness[];
}

export class GraduationReadinessService {
  /**
   * Avalia a elegibilidade de graduação de todos os alunos ativos de um tenant.
   */
  static async evaluateTenantReadiness(tenantId: string, modalityIdFilter?: string): Promise<ReadinessSummary> {
    const supabase = createAdminClient();

    // 1. Busca alunos ativos com dados de perfil e graduações
    const { data: students, error: stErr } = await supabase
      .from("students")
      .select(`
        id,
        birth_date,
        is_minor,
        status,
        created_at,
        app_users!inner(id, full_name, email, avatar_url),
        student_graduations(
          id,
          stripes,
          graduation_date,
          created_at,
          modality_id,
          rank_id,
          modalities(id, name),
          ranks_config(id, rank_name, belt_color, order_index, min_classes_required, min_months_required, max_stripes)
        )
      `)
      .eq("tenant_id", tenantId)
      .eq("status", "active");

    if (stErr) throw new Error(stErr.message);

    // 2. Busca configurações de todas as faixas e modalidades do tenant
    const { data: ranksConfig, error: ranksErr } = await supabase
      .from("ranks_config")
      .select("id, modality_id, rank_name, belt_color, order_index, min_classes_required, min_months_required, max_stripes")
      .eq("tenant_id", tenantId)
      .eq("is_active", true)
      .order("order_index", { ascending: true });

    if (ranksErr) throw new Error(ranksErr.message);

    // 3. Busca presenças com modalidade da turma para não misturar modalidades distintas
    const { data: attendances, error: attErr } = await supabase
      .from("attendances")
      .select("student_id, session_date, classes(modality_id)")
      .eq("tenant_id", tenantId);

    if (attErr) throw new Error(attErr.message);

    const attendancesByStudent = new Map<string, { sessionDate: string; modalityId: string | null }[]>();
    for (const att of attendances || []) {
      const list = attendancesByStudent.get(att.student_id) || [];
      list.push({
        sessionDate: att.session_date,
        modalityId: (att.classes as any)?.modality_id || null,
      });
      attendancesByStudent.set(att.student_id, list);
    }

    const readinessList: StudentReadiness[] = [];
    const now = new Date();

    for (const student of students || []) {
      // Ordena graduações da mais recente para a mais antiga
      const graduations = (student.student_graduations || []).sort((a: any, b: any) => {
        return new Date(b.graduation_date || b.created_at).getTime() - new Date(a.graduation_date || a.created_at).getTime();
      });

      const latestGrad = graduations[0];

      // Determina modalidade e faixa atual
      let modalityId = latestGrad?.modality_id;
      const modalityName = (latestGrad?.modalities as any)?.name || "Geral";
      let currentRankId = latestGrad?.rank_id;
      let currentRankName = (latestGrad?.ranks_config as any)?.rank_name;
      let currentBeltColor = (latestGrad?.ranks_config as any)?.belt_color || "#FFFFFF";
      let currentStripes = latestGrad?.stripes || 0;
      const lastGraduationDate = latestGrad?.graduation_date || student.created_at.split("T")[0];

      let rankConfig = latestGrad?.ranks_config as any;

      // Se o aluno nunca foi graduado, associa à primeira faixa da primeira modalidade
      if (!rankConfig) {
        const defaultRank = ranksConfig?.find((r) => !modalityIdFilter || r.modality_id === modalityIdFilter) || ranksConfig?.[0];
        if (defaultRank) {
          modalityId = defaultRank.modality_id;
          currentRankId = defaultRank.id;
          currentRankName = defaultRank.rank_name;
          currentBeltColor = defaultRank.belt_color;
          currentStripes = 0;
          rankConfig = defaultRank;
        }
      }

      if (!rankConfig) continue; // Sem configuração de faixa no tenant

      if (modalityIdFilter && modalityId !== modalityIdFilter) continue;

      // Modalidade das faixas
      const modalityRanks = (ranksConfig || []).filter((r) => r.modality_id === modalityId).sort((a, b) => a.order_index - b.order_index);

      // Presenças desde a última graduação filtradas pela modalidade (ou sem turma associada)
      const studentAtts = attendancesByStudent.get(student.id) || [];
      const gradDateObj = new Date(lastGraduationDate);
      const attendancesSince = studentAtts.filter(
        (a) =>
          new Date(a.sessionDate) >= gradDateObj &&
          (!a.modalityId || a.modalityId === modalityId)
      ).length;

      // Meses decorridos desde a última graduação
      const diffMs = Math.max(0, now.getTime() - gradDateObj.getTime());
      const monthsSince = Math.round((diffMs / (1000 * 60 * 60 * 24 * 30.4375)) * 10) / 10;

      // Metas de tatame
      const maxStripes = rankConfig.max_stripes || 4;
      const minClassesTotal = rankConfig.min_classes_required || 60;
      const minMonthsTotal = rankConfig.min_months_required || 6;

      let targetClasses = 0;
      let targetMonths = 0;
      let nextStepType: "stripe" | "belt" | "max_rank" = "stripe";
      let targetRankId: string | null = currentRankId;
      let targetRankName: string | null = currentRankName;
      let targetBeltColor: string | null = currentBeltColor;
      let targetStripes = currentStripes + 1;

      if (maxStripes > 0 && currentStripes < maxStripes) {
        // Próximo passo é um grau (stripe)
        nextStepType = "stripe";
        targetClasses = Math.max(10, Math.round(minClassesTotal / maxStripes));
        targetMonths = Math.max(1, Math.round((minMonthsTotal / maxStripes) * 10) / 10);
      } else {
        // Próximo passo é a troca de faixa
        const currentIndex = rankConfig.order_index;
        const nextRank = modalityRanks.find((r) => r.order_index > currentIndex);

        if (nextRank) {
          nextStepType = "belt";
          targetRankId = nextRank.id;
          targetRankName = nextRank.rank_name;
          targetBeltColor = nextRank.belt_color;
          targetStripes = 0;
          targetClasses = minClassesTotal;
          targetMonths = minMonthsTotal;
        } else {
          nextStepType = "max_rank";
          targetClasses = minClassesTotal;
          targetMonths = minMonthsTotal;
        }
      }

      const attendanceProgress = targetClasses > 0 ? Math.min(100, Math.round((attendancesSince / targetClasses) * 100)) : 100;
      const tenureProgress = targetMonths > 0 ? Math.min(100, Math.round((monthsSince / targetMonths) * 100)) : 100;
      const overallProgress = Math.round((attendanceProgress + tenureProgress) / 2);

      let isReady = nextStepType !== "max_rank" && attendanceProgress >= 100 && tenureProgress >= 100;

      // Validação normativa CBJJ quando aplicável (impede recomendar faixa adulta para < 16 anos)
      const isBjjModality =
        modalityName.toLowerCase().includes("jiu") || modalityName.toLowerCase().includes("bjj");
      let cbjjBlockReason: string | null = null;
      if (isReady && isBjjModality && nextStepType === "belt" && targetRankName && student.birth_date) {
        const cbjjCheck = CBJJService.validateGraduation({
          birthDate: student.birth_date,
          currentBelt: currentRankName || "Branca",
          currentStripes,
          monthsInCurrentBelt: monthsSince,
          targetBelt: targetRankName,
        });
        if (!cbjjCheck.eligible) {
          isReady = false;
          cbjjBlockReason = cbjjCheck.reasons[0] || "Idade/carência mínima CBJJ não atingida.";
        }
      }

      let readinessLabel = "";
      if (nextStepType === "max_rank") {
        readinessLabel = "Graduação Máxima Alcançada";
      } else if (cbjjBlockReason) {
        readinessLabel = cbjjBlockReason;
      } else if (isReady) {
        readinessLabel = nextStepType === "stripe" 
          ? `Apto para o ${targetStripes}º Grau` 
          : `Apto para a ${targetRankName}`;
      } else {
        const remainingClasses = Math.max(0, targetClasses - attendancesSince);
        readinessLabel = remainingClasses > 0 
          ? `Faltam ${remainingClasses} aulas para ${nextStepType === "stripe" ? `${targetStripes}º grau` : targetRankName}`
          : `Aguardando carência (${monthsSince}/${targetMonths} meses)`;
      }

      readinessList.push({
        studentId: student.id,
        fullName: (student.app_users as any)?.full_name || "Atleta",
        email: (student.app_users as any)?.email || "",
        avatarUrl: (student.app_users as any)?.avatar_url || null,
        birthDate: student.birth_date,
        isMinor: student.is_minor,
        modalityId,
        modalityName,
        currentRankId,
        currentRankName,
        currentBeltColor,
        currentStripes,
        lastGraduationDate,
        attendancesSinceGraduation: attendancesSince,
        monthsSinceGraduation: monthsSince,
        targetClasses,
        targetMonths,
        attendanceProgress,
        tenureProgress,
        overallProgress,
        isReady,
        nextStepType,
        targetRankId,
        targetRankName,
        targetBeltColor,
        targetStripes,
        readinessLabel,
      });
    }

    // Agrupamento por modalidade e contadores
    const byModality: Record<string, { total: number; eligible: number }> = {};
    let eligibleCount = 0;

    for (const r of readinessList) {
      if (r.isReady) eligibleCount++;
      if (!byModality[r.modalityName]) {
        byModality[r.modalityName] = { total: 0, eligible: 0 };
      }
      byModality[r.modalityName].total++;
      if (r.isReady) byModality[r.modalityName].eligible++;
    }

    // Ordena: primeiro os que estão aptos (isReady = true), depois por overallProgress decrescente
    readinessList.sort((a, b) => {
      if (a.isReady && !b.isReady) return -1;
      if (!a.isReady && b.isReady) return 1;
      return b.overallProgress - a.overallProgress;
    });

    return {
      totalStudents: readinessList.length,
      eligibleCount,
      inProgressCount: readinessList.length - eligibleCount,
      byModality,
      students: readinessList,
    };
  }

  /**
   * Promove o aluno em 1 clique aplicando a recomendação do Graduation Readiness Engine.
   */
  static async promoteReadyStudent(
    tenantId: string,
    studentId: string,
    teacherId?: string
  ) {
    const readiness = await this.evaluateTenantReadiness(tenantId);
    const candidate = readiness.students.find((s) => s.studentId === studentId);

    if (!candidate) {
      throw new Error("Aluno não encontrado ou não cadastrado neste tenant.");
    }

    if (!candidate.targetRankId) {
      throw new Error("Não foi possível determinar a próxima faixa/grau deste atleta.");
    }

    const supabase = createAdminClient();

    const { data: graduation, error } = await supabase
      .from("student_graduations")
      .insert({
        tenant_id: tenantId,
        student_id: candidate.studentId,
        modality_id: candidate.modalityId,
        rank_id: candidate.targetRankId,
        stripes: candidate.targetStripes,
        graduation_date: new Date().toISOString().split("T")[0],
        teacher_id: teacherId || null,
      })
      .select(`
        id,
        stripes,
        graduation_date,
        modalities(name),
        ranks_config(rank_name, belt_color),
        students(app_users(full_name, email))
      `)
      .single();

    if (error) throw new Error(error.message);

    return {
      success: true,
      graduation,
      promotedTo: candidate.nextStepType === "stripe" 
        ? `${candidate.currentRankName} (${candidate.targetStripes}º Grau)`
        : candidate.targetRankName,
    };
  }
}
