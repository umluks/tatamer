import { createAdminClient } from "@/lib/supabase/server";

export interface RsvpItem {
  id: string;
  studentId: string;
  studentName: string;
  status: "going" | "not_going" | "maybe";
  notes?: string | null;
  updatedAt: string;
}

export class RsvpService {
  /**
   * Registra ou atualiza a resposta do aluno para um comunicado de evento.
   */
  static async submitRsvp(params: {
    tenantId: string;
    announcementId: string;
    studentId: string;
    status: "going" | "not_going" | "maybe";
    notes?: string;
  }) {
    const { tenantId, announcementId, studentId, status, notes } = params;
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from("announcement_rsvps")
      .upsert(
        {
          tenant_id: tenantId,
          announcement_id: announcementId,
          student_id: studentId,
          status,
          notes: notes || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "announcement_id, student_id" }
      )
      .select()
      .single();

    if (error) throw new Error(`Erro ao registrar confirmação: ${error.message}`);
    return data;
  }

  /**
   * Consulta a lista e contagem de presenças confirmadas para um evento.
   */
  static async getAnnouncementRsvps(tenantId: string, announcementId: string) {
    const supabase = createAdminClient();

    const { data: rsvps, error } = await supabase
      .from("announcement_rsvps")
      .select(`
        id,
        student_id,
        status,
        notes,
        updated_at,
        students(
          app_users(full_name)
        )
      `)
      .eq("tenant_id", tenantId)
      .eq("announcement_id", announcementId);

    if (error || !rsvps) return { confirmedCount: 0, declinedCount: 0, total: 0, items: [] };

    const items: RsvpItem[] = rsvps.map((r: any) => ({
      id: r.id,
      studentId: r.student_id,
      studentName: r.students?.app_users?.full_name || "Atleta",
      status: r.status,
      notes: r.notes,
      updatedAt: r.updated_at,
    }));

    const confirmedCount = items.filter((i) => i.status === "going").length;
    const declinedCount = items.filter((i) => i.status === "not_going").length;

    return {
      confirmedCount,
      declinedCount,
      total: items.length,
      items,
    };
  }
}
