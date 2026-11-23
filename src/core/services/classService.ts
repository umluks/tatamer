import { createAdminClient } from "@/lib/supabase/server";

export interface CreateClassInput {
  tenantId: string;
  modalityId: string;
  teacherId?: string;
  name: string;
  ageGroup: string;
  skillLevel: string;
  maxCapacity?: number;
  schedules: {
    dayOfWeek: number; // 0-6
    startTime: string; // "19:00"
    endTime: string;   // "20:30"
  }[];
}

export class ClassService {
  /**
   * Lista turmas do tenant com modalidades, professores e horários.
   */
  static async listClasses(tenantId: string) {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from("classes")
      .select(`
        id,
        name,
        age_group,
        skill_level,
        max_capacity,
        is_active,
        modalities(id, name),
        teachers(
          id,
          app_users(full_name)
        ),
        class_schedules(id, day_of_week, start_time, end_time)
      `)
      .eq("tenant_id", tenantId)
      .order("name", { ascending: true });

    if (error) throw new Error(error.message);
    return data || [];
  }

  /**
   * Cria nova turma com sua grade de horários associada.
   */
  static async createClass(input: CreateClassInput) {
    const supabase = createAdminClient();

    // 1. Cria a turma
    const { data: cls, error: classErr } = await supabase
      .from("classes")
      .insert({
        tenant_id: input.tenantId,
        modality_id: input.modalityId,
        teacher_id: input.teacherId || null,
        name: input.name,
        age_group: input.ageGroup,
        skill_level: input.skillLevel,
        max_capacity: input.maxCapacity || 30,
        is_active: true,
      })
      .select()
      .single();

    if (classErr || !cls) {
      throw new Error(`Erro ao criar turma: ${classErr?.message}`);
    }

    // 2. Cria os horários da semana
    if (input.schedules && input.schedules.length > 0) {
      const scheduleRows = input.schedules.map((s) => ({
        tenant_id: input.tenantId,
        class_id: cls.id,
        day_of_week: s.dayOfWeek,
        start_time: s.startTime,
        end_time: s.endTime,
      }));

      await supabase.from("class_schedules").insert(scheduleRows);
    }

    return cls;
  }
}
