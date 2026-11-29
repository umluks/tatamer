import { createAdminClient } from "@/lib/supabase/server";

export interface Badge {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: "attendance" | "streak" | "graduation" | "lifestyle";
  isUnlocked: boolean;
  unlockedAt: string | null;
  progressPercent: number;
}

export interface GamificationSummary {
  studentId: string;
  fullName: string;
  modalityName: string;
  rankName: string;
  beltColor: string;
  stripes: number;
  totalAttendances: number;
  currentStreakWeeks: number;
  longestStreakWeeks: number;
  monthlyAttendances: number;
  unlockedBadgesCount: number;
  totalBadgesCount: number;
  badges: Badge[];
}

export class GamificationService {
  /**
   * Calcula o perfil de gamificação, streaks e medalhas do atleta.
   */
  static async getStudentGamification(tenantId: string, studentId: string): Promise<GamificationSummary> {
    const supabase = createAdminClient();

    // 1. Busca dados do atleta e graduação
    const { data: student, error: stErr } = await supabase
      .from("students")
      .select(`
        id,
        created_at,
        app_users(full_name, avatar_url),
        student_graduations(
          graduation_date,
          stripes,
          modalities(name),
          ranks_config(rank_name, belt_color)
        )
      `)
      .eq("tenant_id", tenantId)
      .eq("id", studentId)
      .single();

    if (stErr) throw new Error(stErr.message);

    // 2. Busca histórico de presenças ordenadas
    const { data: attendances, error: attErr } = await supabase
      .from("attendances")
      .select("session_date")
      .eq("tenant_id", tenantId)
      .eq("student_id", studentId)
      .order("session_date", { ascending: true });

    if (attErr) throw new Error(attErr.message);

    const totalAttendances = attendances?.length || 0;

    // Presenças no mês atual
    const now = new Date();
    const currentYearMonth = now.toISOString().slice(0, 7); // "YYYY-MM"
    const monthlyAttendances = (attendances || []).filter((a) => a.session_date.startsWith(currentYearMonth)).length;

    // Cálculo de Streaks em Semanas Consecutivas
    const sessionDates = (attendances || []).map((a) => a.session_date);
    const { currentStreak, longestStreak } = this.calculateWeeklyStreaks(sessionDates);

    const grad = student.student_graduations?.[0] as any;
    const rankName = grad?.ranks_config?.rank_name || "Faixa Branca";
    const beltColor = grad?.ranks_config?.belt_color || "#FFFFFF";
    const stripes = grad?.stripes || 0;
    const modalityName = grad?.modalities?.name || "Artes Marciais";

    // 3. Monta e avalia as medalhas marciais (Badges)
    const badges: Badge[] = [
      {
        id: "first_roll",
        title: "Primeiro Rola",
        description: "Completou seu primeiro treino oficial no tatame.",
        icon: "🥋",
        category: "attendance",
        isUnlocked: totalAttendances >= 1,
        unlockedAt: sessionDates[0] || null,
        progressPercent: Math.min(100, Math.round((totalAttendances / 1) * 100)),
      },
      {
        id: "constant_rhythm",
        title: "Ritmo Constante",
        description: "Concluiu 10 treinos no tatame.",
        icon: "🔥",
        category: "attendance",
        isUnlocked: totalAttendances >= 10,
        unlockedAt: sessionDates[9] || null,
        progressPercent: Math.min(100, Math.round((totalAttendances / 10) * 100)),
      },
      {
        id: "iron_focus",
        title: "Foco de Ferro",
        description: "Completou 30 treinos com dedicação exemplar.",
        icon: "⚡",
        category: "attendance",
        isUnlocked: totalAttendances >= 30,
        unlockedAt: sessionDates[29] || null,
        progressPercent: Math.min(100, Math.round((totalAttendances / 30) * 100)),
      },
      {
        id: "centurion",
        title: "Centurião do Tatame",
        description: "Marca de elite: 100 treinos realizados na academia.",
        icon: "🏆",
        category: "attendance",
        isUnlocked: totalAttendances >= 100,
        unlockedAt: sessionDates[99] || null,
        progressPercent: Math.min(100, Math.round((totalAttendances / 100) * 100)),
      },
      {
        id: "streak_4_weeks",
        title: "Guerreiro Consistente",
        description: "Manteve 4 semanas consecutivas sem faltar ao tatame.",
        icon: "🌟",
        category: "streak",
        isUnlocked: currentStreak >= 4 || longestStreak >= 4,
        unlockedAt: null,
        progressPercent: Math.min(100, Math.round((Math.max(currentStreak, longestStreak) / 4) * 100)),
      },
      {
        id: "streak_8_weeks",
        title: "Mestre da Disciplina",
        description: "Impressionante: 8 semanas seguidas de presença ininterrupta.",
        icon: "👑",
        category: "streak",
        isUnlocked: currentStreak >= 8 || longestStreak >= 8,
        unlockedAt: null,
        progressPercent: Math.min(100, Math.round((Math.max(currentStreak, longestStreak) / 8) * 100)),
      },
      {
        id: "stripe_achiever",
        title: "Grau Conquistado",
        description: "Recebeu seu primeiro grau oficial de reconhecimento.",
        icon: "🎖️",
        category: "graduation",
        isUnlocked: stripes >= 1,
        unlockedAt: grad?.graduation_date || null,
        progressPercent: stripes >= 1 ? 100 : 0,
      },
    ];

    const unlockedCount = badges.filter((b) => b.isUnlocked).length;

    return {
      studentId: student.id,
      fullName: (student.app_users as any)?.full_name || "Atleta",
      modalityName,
      rankName,
      beltColor,
      stripes,
      totalAttendances,
      currentStreakWeeks: currentStreak,
      longestStreakWeeks: longestStreak,
      monthlyAttendances,
      unlockedBadgesCount: unlockedCount,
      totalBadgesCount: badges.length,
      badges,
    };
  }

  private static calculateWeeklyStreaks(dates: string[]): { currentStreak: number; longestStreak: number } {
    if (!dates || dates.length === 0) return { currentStreak: 0, longestStreak: 0 };

    // Converte datas para "YYYY-WW" (ano e semana do ano)
    const weekSet = new Set<string>();
    for (const d of dates) {
      const dateObj = new Date(d);
      const oneJan = new Date(dateObj.getFullYear(), 0, 1);
      const numberOfDays = Math.floor((dateObj.getTime() - oneJan.getTime()) / (24 * 60 * 60 * 1000));
      const weekNumber = Math.ceil((dateObj.getDay() + 1 + numberOfDays) / 7);
      weekSet.add(`${dateObj.getFullYear()}-${String(weekNumber).padStart(2, "0")}`);
    }

    const sortedWeeks = Array.from(weekSet).sort();
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;

    for (let i = 0; i < sortedWeeks.length; i++) {
      if (i === 0) {
        tempStreak = 1;
      } else {
        const [prevYear, prevW] = sortedWeeks[i - 1].split("-").map(Number);
        const [currYear, currW] = sortedWeeks[i].split("-").map(Number);

        const isConsecutive = (currYear === prevYear && currW === prevW + 1) ||
          (currYear === prevYear + 1 && prevW >= 52 && currW === 1);

        if (isConsecutive) {
          tempStreak++;
        } else {
          tempStreak = 1;
        }
      }

      if (tempStreak > longestStreak) {
        longestStreak = tempStreak;
      }
    }

    // Verifica se a última semana coincide com esta semana ou a semana passada
    currentStreak = tempStreak;

    return { currentStreak, longestStreak };
  }
}
