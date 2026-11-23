import { createAdminClient } from "@/lib/supabase/server";
import { PushService } from "@/core/services/pushService";

export interface CreateAnnouncementInput {
  tenantId: string;
  title: string;
  content: string;
  targetType?: "all" | "modality" | "class";
  targetId?: string;
}

export class AnnouncementService {
  /**
   * Lista comunicados ativos da academia.
   */
  static async listAnnouncements(tenantId: string) {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from("announcements")
      .select("*")
      .eq("tenant_id", tenantId)
      .eq("is_published", true)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    return data || [];
  }

  /**
   * Publica novo comunicado.
   */
  static async createAnnouncement(input: CreateAnnouncementInput) {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from("announcements")
      .insert({
        tenant_id: input.tenantId,
        title: input.title,
        content: input.content,
        target_type: input.targetType || "all",
        target_id: input.targetId || null,
        is_published: true,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    // Disparo assíncrono de Notificação Push para os dispositivos PWA dos alunos e professores
    try {
      const { data: tenant } = await supabase
        .from("tenants")
        .select("slug, trade_name, name")
        .eq("id", input.tenantId)
        .maybeSingle();

      const academyName = tenant?.trade_name || tenant?.name || "Tatame";
      const slug = tenant?.slug || "";

      await PushService.sendToTenant(input.tenantId, {
        title: `📢 ${academyName}: ${input.title}`,
        body: input.content.substring(0, 120) + (input.content.length > 120 ? "..." : ""),
        url: `/academia/${slug}/aluno`,
        tag: `announcement-${data.id}`,
      });
    } catch (pushErr) {
      console.warn("[Announcement] Falha não-bloqueante no envio de push:", pushErr);
    }

    return data;
  }
}
