import { withTenantDb } from "@/lib/db";

export interface CheckinInput {
  tenantId: string;
  classId: string;
  studentId: string;
  sessionDate?: string;
  method?: "qr_code" | "manual" | "teacher_app" | "student_app" | "external_guest_class";
  notes?: string;
}

export class AttendanceService {
  /**
   * Registra presença do aluno em uma turma sob isolamento RLS estrito.
   */
  static async recordAttendance(input: CheckinInput) {
    const sessionDate = input.sessionDate || new Date().toISOString().split("T")[0];

    return withTenantDb(input.tenantId, async (client) => {
      try {
        const { rows } = await client.query(
          `INSERT INTO public.attendances (tenant_id, class_id, student_id, session_date, checkin_method, teacher_notes)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING *`,
          [
            input.tenantId,
            input.classId,
            input.studentId,
            sessionDate,
            input.method || "teacher_app",
            input.notes || null,
          ]
        );
        return rows[0];
      } catch (err: any) {
        if (err?.code === "23505") {
          throw new Error("Presença já registrada para este aluno nesta turma hoje.");
        }
        throw new Error(`Erro ao registrar presença: ${err?.message || "falha no banco"}`);
      }
    });
  }

  /**
   * Chamada em lote realizada pelo professor sob isolamento RLS.
   */
  static async submitClassRollCall(
    tenantId: string,
    classId: string,
    attendances: { studentId: string; isPresent: boolean; notes?: string }[],
    sessionDate?: string
  ) {
    const date = sessionDate || new Date().toISOString().split("T")[0];
    const presentStudents = attendances.filter((a) => a.isPresent);

    if (presentStudents.length === 0) {
      return { count: 0, message: "Nenhum aluno presente marcado." };
    }

    return withTenantDb(tenantId, async (client) => {
      const inserted: any[] = [];
      for (const p of presentStudents) {
        const { rows } = await client.query(
          `INSERT INTO public.attendances (tenant_id, class_id, student_id, session_date, checkin_method, teacher_notes)
           VALUES ($1, $2, $3, $4, 'teacher_app', $5)
           ON CONFLICT (tenant_id, class_id, student_id, session_date)
           DO UPDATE SET teacher_notes = COALESCE(EXCLUDED.teacher_notes, public.attendances.teacher_notes)
           RETURNING *`,
          [tenantId, classId, p.studentId, date, p.notes || null]
        );
        if (rows[0]) inserted.push(rows[0]);
      }

      return { count: inserted.length, data: inserted };
    });
  }

  /**
   * Consulta histórico de presença do aluno (Portal do Aluno / Responsável) sob RLS.
   */
  static async getStudentAttendanceHistory(tenantId: string, studentId: string) {
    return withTenantDb(tenantId, async (client) => {
      const { rows } = await client.query(
        `SELECT
           a.id, a.session_date, a.checked_in_at, a.checkin_method, a.teacher_notes,
           c.id AS class_id, c.name AS class_name, m.name AS modality_name
         FROM public.attendances a
         LEFT JOIN public.classes c ON c.id = a.class_id
         LEFT JOIN public.modalities m ON m.id = c.modality_id
         WHERE a.tenant_id = $1 AND a.student_id = $2
         ORDER BY a.session_date DESC`,
        [tenantId, studentId]
      );
      return rows.map((r: any) => ({
        id: r.id,
        session_date: r.session_date,
        checked_in_at: r.checked_in_at,
        checkin_method: r.checkin_method,
        teacher_notes: r.teacher_notes,
        classes: r.class_id
          ? { id: r.class_id, name: r.class_name, modalities: { name: r.modality_name } }
          : null,
      }));
    });
  }

  /**
   * Atualiza um registro de presença / treino sob RLS.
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
    return withTenantDb(tenantId, async (client) => {
      const fields: string[] = [];
      const values: any[] = [attendanceId, tenantId];

      const addField = (col: string, val: any) => {
        values.push(val);
        fields.push(`${col} = $${values.length}`);
      };

      if (updates.sessionDate) addField("session_date", updates.sessionDate);
      if (updates.notes !== undefined) addField("teacher_notes", updates.notes);
      if (updates.externalAcademyName !== undefined) addField("external_academy_name", updates.externalAcademyName);
      if (updates.externalInstructor !== undefined) addField("external_instructor", updates.externalInstructor);
      if (updates.externalLocation !== undefined) addField("external_location", updates.externalLocation);
      if (updates.classId !== undefined) addField("class_id", updates.classId);

      if (fields.length > 0) {
        await client.query(
          `UPDATE public.attendances SET ${fields.join(", ")} WHERE id = $1 AND tenant_id = $2`,
          values
        );
      }

      const { rows } = await client.query(
        `SELECT
           a.id, a.session_date, a.checked_in_at, a.checkin_method,
           a.is_external, a.external_academy_name, a.external_instructor, a.external_location,
           a.teacher_notes, c.id AS class_id, c.name AS class_name, m.name AS modality_name
         FROM public.attendances a
         LEFT JOIN public.classes c ON c.id = a.class_id
         LEFT JOIN public.modalities m ON m.id = c.modality_id
         WHERE a.id = $1 AND a.tenant_id = $2`,
        [attendanceId, tenantId]
      );
      const r = rows[0];
      if (!r) return null;
      return {
        ...r,
        classes: r.class_id ? { id: r.class_id, name: r.class_name, modalities: { name: r.modality_name } } : null,
      };
    });
  }

  /**
   * Remove um registro de presença / treino sob RLS.
   */
  static async deleteAttendance(tenantId: string, attendanceId: string) {
    return withTenantDb(tenantId, async (client) => {
      await client.query(`DELETE FROM public.attendances WHERE id = $1 AND tenant_id = $2`, [
        attendanceId,
        tenantId,
      ]);
      return { success: true };
    });
  }

  /**
   * Verifica marcos de presença (10, 50, 100, 200, 365 treinos) e registra na auditoria.
   */
  static async checkAndTriggerMilestone(tenantId: string, studentId: string) {
    try {
      await withTenantDb(tenantId, async (client) => {
        const { rows } = await client.query(
          `SELECT COUNT(*)::int AS total FROM public.attendances WHERE tenant_id = $1 AND student_id = $2`,
          [tenantId, studentId]
        );
        const total = rows[0]?.total || 0;
        const milestones = [10, 25, 50, 100, 150, 200, 365, 500];
        if (milestones.includes(total)) {
          await client.query(
            `INSERT INTO public.audit_logs (tenant_id, action, resource, payload)
             VALUES ($1, 'attendance_milestone_reached', 'attendances', $2::jsonb)`,
            [tenantId, JSON.stringify({ studentId, totalAttendances: total })]
          );
        }
      });
    } catch {
      // Não-bloqueante
    }
  }
}
