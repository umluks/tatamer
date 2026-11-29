import { createAdminClient } from "@/lib/supabase/server";
import { PushService } from "@/core/services/pushService";
import { EmailService } from "@/core/services/emailService";
import { WhatsAppService } from "@/core/services/whatsappService";

export interface CreateAnnouncementInput {
  tenantId: string;
  title: string;
  content: string;
  targetType?: "all" | "modality" | "class";
  targetId?: string;
  notifyEmail?: boolean;
  notifyWhatsApp?: boolean;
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
   * Publica novo comunicado e distribui automaticamente para os canais dos alunos cadastrados.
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

    // 1. Disparo de Notificação Push para os dispositivos PWA dos alunos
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

      // 2. Disparo de E-mail para os Alunos Ativos Cadastrados na Academia
      if (input.notifyEmail !== false) {
        const { data: activeStudents } = await supabase
          .from("students")
          .select(`
            id,
            status,
            app_users(full_name, email)
          `)
          .eq("tenant_id", input.tenantId)
          .eq("status", "active");

        if (activeStudents && activeStudents.length > 0) {
          // Despacho assíncrono em paralelo
          Promise.allSettled(
            activeStudents.map((st: any) => {
              const email = st.app_users?.email;
              const name = st.app_users?.full_name || "Atleta";
              if (!email) return Promise.resolve();

              return EmailService.sendAnnouncementEmail({
                studentEmail: email,
                studentName: name,
                academyName,
                slug,
                announcementTitle: input.title,
                announcementContent: input.content,
                tenantId: input.tenantId,
              });
            })
          ).catch((dispatchErr) => {
            console.warn("[Announcement] Erro no envio em lote de e-mails:", dispatchErr);
          });
        }
      }

      // 3. Disparo Automático 1 a 1 via WhatsApp (Modelo B) para os alunos cadastrados
      if (input.notifyWhatsApp !== false) {
        // Disparo assíncrono para não travar a resposta da requisição HTTP
        WhatsAppService.sendAnnouncementBroadcast({
          tenantId: input.tenantId,
          slug,
          academyName,
          title: input.title,
          content: input.content,
        }).catch((wppErr) => {
          console.warn("[Announcement] Falha no disparo broadcast de WhatsApp:", wppErr);
        });
      }
    } catch (notifErr) {
      console.warn("[Announcement] Falha não-bloqueante no encaminhamento de avisos:", notifErr);
    }

    return data;
  }
}
