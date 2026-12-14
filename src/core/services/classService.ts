import { withTenantDb } from "@/lib/db";

export interface CreateClassInput {
  tenantId: string;
  modalityId: string;
  teacherId?: string;
  name: string;
  ageGroup: string;
  skillLevel: string;
  maxCapacity?: number;
  schedules: {
    dayOfWeek: number;
    startTime: string;
    endTime: string;
  }[];
}

export interface UpdateClassInput {
  name?: string;
  modalityId?: string;
  teacherId?: string | null;
  ageGroup?: string;
  skillLevel?: string;
  maxCapacity?: number;
  isActive?: boolean;
  schedules?: {
    dayOfWeek: number;
    startTime: string;
    endTime: string;
  }[];
}

export class ClassService {
  /**
   * Lista turmas do tenant com modalidades, professores e horários sob isolamento RLS.
   */
  static async listClasses(tenantId: string) {
    return withTenantDb(tenantId, async (client) => {
      const { rows: classRows } = await client.query(
        `SELECT
           c.id, c.name, c.age_group, c.skill_level, c.max_capacity, c.is_active, c.modality_id, c.teacher_id,
           m.name AS modality_name,
           u.full_name AS teacher_name
         FROM public.classes c
         LEFT JOIN public.modalities m ON m.id = c.modality_id
         LEFT JOIN public.teachers t ON t.id = c.teacher_id
         LEFT JOIN public.app_users u ON u.id = t.user_id
         WHERE c.tenant_id = $1
         ORDER BY c.name ASC`,
        [tenantId]
      );

      const { rows: schedRows } = await client.query(
        `SELECT id, class_id, day_of_week, start_time, end_time
         FROM public.class_schedules
         WHERE tenant_id = $1
         ORDER BY day_of_week ASC, start_time ASC`,
        [tenantId]
      );

      const schedByClass = new Map<string, any[]>();
      for (const s of schedRows) {
        const list = schedByClass.get(s.class_id) || [];
        list.push({
          id: s.id,
          day_of_week: s.day_of_week,
          start_time: s.start_time,
          end_time: s.end_time,
        });
        schedByClass.set(s.class_id, list);
      }

      return classRows.map((c: any) => ({
        id: c.id,
        name: c.name,
        age_group: c.age_group,
        skill_level: c.skill_level,
        max_capacity: c.max_capacity,
        is_active: c.is_active,
        modalities: c.modality_id ? { id: c.modality_id, name: c.modality_name } : null,
        teachers: c.teacher_id ? { id: c.teacher_id, app_users: { full_name: c.teacher_name } } : null,
        class_schedules: schedByClass.get(c.id) || [],
      }));
    });
  }

  /**
   * Cria nova turma com grade de horários em transação RLS.
   */
  static async createClass(input: CreateClassInput) {
    return withTenantDb(input.tenantId, async (client) => {
      const { rows } = await client.query(
        `INSERT INTO public.classes (tenant_id, modality_id, teacher_id, name, age_group, skill_level, max_capacity, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE)
         RETURNING *`,
        [
          input.tenantId,
          input.modalityId,
          input.teacherId || null,
          input.name.trim(),
          input.ageGroup,
          input.skillLevel,
          input.maxCapacity || 30,
        ]
      );
      const cls = rows[0];

      if (input.schedules && input.schedules.length > 0) {
        for (const s of input.schedules) {
          await client.query(
            `INSERT INTO public.class_schedules (tenant_id, class_id, day_of_week, start_time, end_time)
             VALUES ($1, $2, $3, $4, $5)`,
            [input.tenantId, cls.id, s.dayOfWeek, s.startTime, s.endTime]
          );
        }
      }

      return cls;
    });
  }

  /**
   * Atualiza turma e opcionalmente substitui sua grade de horários.
   */
  static async updateClass(tenantId: string, classId: string, input: UpdateClassInput) {
    return withTenantDb(tenantId, async (client) => {
      const fields: string[] = [];
      const values: any[] = [classId, tenantId];

      const push = (col: string, val: any) => {
        values.push(val);
        fields.push(`${col} = $${values.length}`);
      };

      if (input.name !== undefined) push("name", input.name.trim());
      if (input.modalityId !== undefined) push("modality_id", input.modalityId);
      if (input.teacherId !== undefined) push("teacher_id", input.teacherId || null);
      if (input.ageGroup !== undefined) push("age_group", input.ageGroup);
      if (input.skillLevel !== undefined) push("skill_level", input.skillLevel);
      if (input.maxCapacity !== undefined) push("max_capacity", input.maxCapacity);
      if (input.isActive !== undefined) push("is_active", input.isActive);

      if (fields.length > 0) {
        const { rowCount } = await client.query(
          `UPDATE public.classes SET ${fields.join(", ")} WHERE id = $1 AND tenant_id = $2`,
          values
        );
        if (rowCount === 0) throw new Error("Turma não encontrada nesta academia.");
      }

      if (Array.isArray(input.schedules)) {
        await client.query(
          `DELETE FROM public.class_schedules WHERE class_id = $1 AND tenant_id = $2`,
          [classId, tenantId]
        );
        for (const s of input.schedules) {
          await client.query(
            `INSERT INTO public.class_schedules (tenant_id, class_id, day_of_week, start_time, end_time)
             VALUES ($1, $2, $3, $4, $5)`,
            [tenantId, classId, s.dayOfWeek, s.startTime, s.endTime]
          );
        }
      }

      const { rows } = await client.query(
        `SELECT * FROM public.classes WHERE id = $1 AND tenant_id = $2`,
        [classId, tenantId]
      );
      return rows[0];
    });
  }

  /**
   * Remove uma turma ou a inativa caso já possua registros históricos de presença.
   */
  static async deleteClass(tenantId: string, classId: string) {
    return withTenantDb(tenantId, async (client) => {
      const { rows: attRows } = await client.query(
        `SELECT COUNT(*)::int AS cnt FROM public.attendances WHERE class_id = $1 AND tenant_id = $2`,
        [classId, tenantId]
      );
      if ((attRows[0]?.cnt || 0) > 0) {
        await client.query(
          `UPDATE public.classes SET is_active = FALSE WHERE id = $1 AND tenant_id = $2`,
          [classId, tenantId]
        );
        return {
          softDeleted: true,
          message: "Turma possui histórico de presenças e foi arquivada (inativada) com segurança.",
        };
      }

      await client.query(
        `DELETE FROM public.class_schedules WHERE class_id = $1 AND tenant_id = $2`,
        [classId, tenantId]
      );
      await client.query(`DELETE FROM public.classes WHERE id = $1 AND tenant_id = $2`, [
        classId,
        tenantId,
      ]);
      return { softDeleted: false, message: "Turma removida com sucesso." };
    });
  }
}
