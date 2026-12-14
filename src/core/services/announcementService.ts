import { createAdminClient } from "@/lib/supabase/server";
import { withTenantDb } from "@/lib/db";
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
   * Lista comunicados ativos da academia com isolamento estrito via RLS.
   */
  static async listAnnouncements(tenantId: string) {
    return withTenantDb(tenantId, async (client) => {
      const { rows } = await client.query(
        `SELECT id, tenant_id, title, content, target_type, target_id, is_published, created_at
         FROM public.announcements
         WHERE tenant_id = $1 AND is_published = TRUE
         ORDER BY created_at DESC`,
        [tenantId]
      );
      return rows;
    });
  }

  /**
   * Publica novo comunicado (com RLS ativo) e distribui automaticamente para os canais dos alunos.
   */
  static async createAnnouncement(input: CreateAnnouncementInput) {
    const title = (input.title || "").trim();
    const content = (input.content || "").trim();
    if (!title || !content) {
      throw new Error("Título e conteúdo do aviso são obrigatórios.");
    }

    const allowedTargets = ["all", "modality", "class"];
    const targetType = allowedTargets.includes(input.targetType || "all")
      ? (input.targetType || "all")
      : "all";

    const data = await withTenantDb(input.tenantId, async (client) => {
      const { rows } = await client.query(
        `INSERT INTO public.announcements (tenant_id, title, content, target_type, target_id, is_published)
         VALUES ($1, $2, $3, $4, $5, TRUE)
         RETURNING id, tenant_id, title, content, target_type, target_id, is_published, created_at`,
        [input.tenantId, title, content, targetType, input.targetId || null]
      );
      return rows[0];
    });

    // Distribuição multicanal não-bloqueante (Push, E-mail, WhatsApp)
    try {
      const supabase = createAdminClient();
      const { data: tenant } = await supabase
        .from("tenants")
        .select("slug, trade_name")
        .eq("id", input.tenantId)
        .maybeSingle();

      const academyName = tenant?.trade_name || "Tatame";
      const slug = tenant?.slug || "";

      await PushService.sendToTenant(input.tenantId, {
        title: `📢 ${academyName}: ${title}`,
        body: content.substring(0, 120) + (content.length > 120 ? "..." : ""),
        url: `/academia/${slug}/aluno`,
        tag: `announcement-${data.id}`,
      });

      if (input.notifyEmail !== false) {
        const { data: activeStudents } = await supabase
          .from("students")
          .select("id, status, app_users(full_name, email)")
          .eq("tenant_id", input.tenantId)
          .eq("status", "active");

        if (activeStudents && activeStudents.length > 0) {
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
                announcementTitle: title,
                announcementContent: content,
                tenantId: input.tenantId,
              });
            })
          ).catch((dispatchErr) => {
            console.warn("[Announcement] Erro no envio em lote de e-mails:", dispatchErr);
          });
        }
      }

      if (input.notifyWhatsApp !== false) {
        WhatsAppService.sendAnnouncementBroadcast({
          tenantId: input.tenantId,
          slug,
          academyName,
          title,
          content,
        }).catch((wppErr) => {
          console.warn("[Announcement] Falha no disparo broadcast de WhatsApp:", wppErr);
        });
      }
    } catch (notifErr) {
      console.warn("[Announcement] Falha não-bloqueante no encaminhamento de avisos:", notifErr);
    }

    return data;
  }

  /**
   * Atualiza título, conteúdo ou público-alvo de um comunicado (com RLS ativo).
   */
  static async updateAnnouncement(
    tenantId: string,
    announcementId: string,
    input: { title?: string; content?: string; targetType?: "all" | "modality" | "class"; targetId?: string | null }
  ) {
    const title = input.title?.trim();
    const content = input.content?.trim();
    if (input.title !== undefined && !title) {
      throw new Error("O título do aviso não pode ficar vazio.");
    }
    if (input.content !== undefined && !content) {
      throw new Error("O conteúdo do aviso não pode ficar vazio.");
    }

    const allowedTargets = ["all", "modality", "class"];
    const targetType = input.targetType && allowedTargets.includes(input.targetType) ? input.targetType : undefined;

    return withTenantDb(tenantId, async (client) => {
      const { rows } = await client.query(
        `UPDATE public.announcements
         SET title = COALESCE($3, title),
             content = COALESCE($4, content),
             target_type = COALESCE($5, target_type),
             target_id = COALESCE($6, target_id)
         WHERE id = $1 AND tenant_id = $2
         RETURNING id, tenant_id, title, content, target_type, target_id, is_published, created_at`,
        [announcementId, tenantId, title || null, content || null, targetType || null, input.targetId ?? null]
      );
      if (rows.length === 0) {
        throw new Error("Aviso não encontrado nesta academia.");
      }
      return rows[0];
    });
  }

  /**
   * Remove ou despublica comunicado da academia (com RLS ativo).
   */
  static async deleteAnnouncement(tenantId: string, announcementId: string) {
    return withTenantDb(tenantId, async (client) => {
      const { rowCount } = await client.query(
        `UPDATE public.announcements SET is_published = FALSE WHERE id = $1 AND tenant_id = $2`,
        [announcementId, tenantId]
      );
      if (!rowCount) throw new Error("Aviso não encontrado nesta academia.");
      return { success: true };
    });
  }
}
