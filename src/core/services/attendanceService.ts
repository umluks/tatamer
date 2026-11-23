import { createClientServer } from "@/lib/supabase/server";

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
}
