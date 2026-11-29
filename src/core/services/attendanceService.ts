import { createClientServer, createAdminClient } from "@/lib/supabase/server";

export interface CheckinInput {
  tenantId: string;
  classId: string;
  studentId: string;
  sessionDate?: string;
  method?: "qr_code" | "manual" | "teacher_app";
  notes?: string;
}

export class AttendanceService {
  /**
   * Registra presença do aluno em uma turma.
   */
  static async recordAttendance(input: CheckinInput) {
    const supabase = await createClientServer();
    const sessionDate = input.sessionDate || new Date().toISOString().split("T")[0];

    const { data, error } = await supabase
      .from("attendances")
      .insert({
        tenant_id: input.tenantId,
        class_id: input.classId,
        student_id: input.studentId,
        session_date: sessionDate,
        checkin_method: input.method || "teacher_app",
        teacher_notes: input.notes || null,
      })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") { // Unique constraint violation
        throw new Error("Presença já registrada para este aluno nesta turma hoje.");
      }
      throw new Error(`Erro ao registrar presença: ${error.message}`);
    }

    return data;
  }

  /**
   * Chamada em lote realizada pelo professor.
   */
  static async submitClassRollCall(
    tenantId: string,
    classId: string,
    attendances: { studentId: string; isPresent: boolean; notes?: string }[],
    sessionDate?: string
  ) {
    const supabase = await createClientServer();
    const date = sessionDate || new Date().toISOString().split("T")[0];

    const presentStudents = attendances.filter((a) => a.isPresent);

    if (presentStudents.length === 0) {
      return { count: 0, message: "Nenhum aluno presente marcado." };
    }

    const payload = presentStudents.map((p) => ({
      tenant_id: tenantId,
      class_id: classId,
      student_id: p.studentId,
      session_date: date,
      checkin_method: "teacher_app",
      teacher_notes: p.notes || null,
    }));

    const { data, error } = await supabase
      .from("attendances")
      .upsert(payload, { onConflict: "tenant_id, class_id, student_id, session_date" })
      .select();

    if (error) throw new Error(error.message);

    return { count: data?.length || 0, data };
  }

  /**
   * Consulta histórico de presença do aluno (para o Portal do Aluno / Responsável).
   */
  static async getStudentAttendanceHistory(tenantId: string, studentId: string) {
    const supabase = await createClientServer();

    const { data, error } = await supabase
      .from("attendances")
      .select(`
        id,
        session_date,
        checked_in_at,
        checkin_method,
        classes(id, name, modalities(name))
      `)
      .eq("tenant_id", tenantId)
      .eq("student_id", studentId)
      .order("session_date", { ascending: false });

    if (error) throw new Error(error.message);
    return data || [];
  }

  /**
   * Atualiza um registro de presença / treino (data, notas ou detalhes de aula externa).
   */
  static async updateAttendance(
    tenantId: string,
    attendanceId: string,
    updates: {
      sessionDate?: string;
      notes?: string;
      externalAcademyName?: string;
      externalInstructor?: string;
      externalLocation?: string;
      classId?: string;
    }
  ) {
    const supabase = createAdminClient();

    const payload: any = {};
    if (updates.sessionDate) payload.session_date = updates.sessionDate;
    if (updates.notes !== undefined) payload.teacher_notes = updates.notes;
    if (updates.externalAcademyName !== undefined) payload.external_academy_name = updates.externalAcademyName;
    if (updates.externalInstructor !== undefined) payload.external_instructor = updates.externalInstructor;
    if (updates.externalLocation !== undefined) payload.external_location = updates.externalLocation;
    if (updates.classId !== undefined) payload.class_id = updates.classId;

    const { data, error } = await supabase
      .from("attendances")
      .update(payload)
      .eq("tenant_id", tenantId)
      .eq("id", attendanceId)
      .select(`
        id,
        session_date,
        checked_in_at,
        checkin_method,
        is_external,
        external_academy_name,
        external_instructor,
        external_location,
        teacher_notes,
        classes(id, name, modalities(name))
      `)
      .maybeSingle();

    if (error) throw new Error(`Erro ao atualizar treino: ${error.message}`);
    return data;
  }

  /**
   * Remove um registro de presença / treino.
   */
  static async deleteAttendance(tenantId: string, attendanceId: string) {
    const supabase = createAdminClient();

    const { error } = await supabase
      .from("attendances")
      .delete()
      .eq("tenant_id", tenantId)
      .eq("id", attendanceId);

    if (error) throw new Error(`Erro ao excluir treino: ${error.message}`);
    return { success: true };
  }

  /**
   * Verifica se o aluno atingiu marcos de presença para notificações ou premiações.
   */
  static async checkAndTriggerMilestone(tenantId: string, studentId: string) {
    // Hook assíncrono para cálculo de marcos de treino do atleta
    return;
  }
}
