/**
 * ==============================================================================
 * TATAMER — SERVIÇO DE NOTIFICAÇÕES WEB PUSH (PWA)
 * ==============================================================================
 * Gerencia a assinatura VAPID, armazenamento de tokens por dispositivo
 * e entrega de notificações push nativas com suporte a iOS 16.4+ e Android.
 */

import { setVapidDetails, sendNotification } from "web-push";
import { createAdminClient } from "@/lib/supabase/server";

export interface PushPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  url?: string;
  tag?: string;
}

export interface SaveSubscriptionInput {
  tenantId?: string | null;
  userId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent?: string;
}

// Credenciais VAPID devem ser fornecidas exclusivamente via variáveis de ambiente
const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() || "";
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY?.trim() || "";
const VAPID_SUBJECT = process.env.VAPID_SUBJECT?.trim() || "mailto:contato@tatamer.com.br";

let vapidConfigured = false;
if (VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY) {
  try {
    setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
    vapidConfigured = true;
  } catch (vapidErr) {
    console.warn("[PushService] Falha ao configurar VAPID details:", vapidErr);
  }
}

export class PushService {
  /**
   * Retorna a chave pública VAPID para registro no Service Worker do navegador.
   */
  static getPublicKey(): string {
    return VAPID_PUBLIC_KEY;
  }

  /**
   * Salva ou atualiza a inscrição Push de um dispositivo no PostgreSQL.
   */
  static async saveSubscription(input: SaveSubscriptionInput) {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from("push_subscriptions")
      .upsert(
        {
          tenant_id: input.tenantId || null,
          user_id: input.userId,
          endpoint: input.endpoint,
          p256dh: input.p256dh,
          auth: input.auth,
          user_agent: input.userAgent || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "endpoint" }
      )
      .select()
      .single();

    if (error) {
      console.error("[PushService] Erro ao salvar push subscription:", error);
      throw new Error(`Falha ao registrar notificação: ${error.message}`);
    }

    return data;
  }

  /**
   * Remove a inscrição de um dispositivo (quando o usuário desativa as notificações).
   */
  static async removeSubscription(endpoint: string) {
    const supabase = createAdminClient();
    await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
  }

  /**
   * Envia uma notificação push para um usuário específico (todos os seus dispositivos cadastrados).
   */
  static async sendToUser(
    userId: string,
    payload: PushPayload,
    tenantId?: string | null
  ): Promise<{ sent: number; failed: number }> {
    if (!vapidConfigured) return { sent: 0, failed: 0 };
    const supabase = createAdminClient();

    let query = supabase
      .from("push_subscriptions")
      .select("id, endpoint, p256dh, auth")
      .eq("user_id", userId);

    if (tenantId) {
      query = query.eq("tenant_id", tenantId);
    }

    const { data: subscriptions, error } = await query;

    if (error || !subscriptions || subscriptions.length === 0) {
      return { sent: 0, failed: 0 };
    }

    let sent = 0;
    let failed = 0;

    for (const sub of subscriptions) {
      const pushConfig = {
        endpoint: sub.endpoint,
        keys: {
          p256dh: sub.p256dh,
          auth: sub.auth,
        },
      };

      try {
        await sendNotification(
          pushConfig,
          JSON.stringify({
            title: payload.title,
            body: payload.body,
            icon: payload.icon || "/tatamer-icon.svg",
            badge: payload.badge || "/tatamer-icon.svg",
            url: payload.url || "/",
            tag: payload.tag || "tatame-alert",
          })
        );
        sent++;
      } catch (err: any) {
        failed++;
        console.warn(`[PushService] Falha ao entregar push para subscription ${sub.id}:`, err?.statusCode || err?.message);
        // Se a assinatura expirou ou o app foi desinstalado (410 Gone ou 404 Not Found), limpa do banco
        if (err?.statusCode === 410 || err?.statusCode === 404) {
          await supabase.from("push_subscriptions").delete().eq("id", sub.id);
        }
      }
    }

    return { sent, failed };
  }

  /**
   * Envia uma notificação push para todos os usuários inscritos de uma academia (com filtro opcional por perfil).
   */
  static async sendToTenant(
    tenantId: string,
    payload: PushPayload,
    roleFilter?: "student" | "teacher" | "tenant_admin" | "guardian"
  ): Promise<{ sent: number; failed: number }> {
    if (!vapidConfigured) return { sent: 0, failed: 0 };
    const supabase = createAdminClient();

    let userIds: string[] | null = null;

    if (roleFilter) {
      const { data: userRoles } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("tenant_id", tenantId)
        .eq("role", roleFilter);

      if (!userRoles || userRoles.length === 0) {
        return { sent: 0, failed: 0 };
      }
      userIds = userRoles.map((r) => r.user_id);
    }

    let query = supabase
      .from("push_subscriptions")
      .select("id, endpoint, p256dh, auth")
      .eq("tenant_id", tenantId);

    if (userIds && userIds.length > 0) {
      query = query.in("user_id", userIds);
    }

    const { data: subscriptions, error } = await query;

    if (error || !subscriptions || subscriptions.length === 0) {
      return { sent: 0, failed: 0 };
    }

    let sent = 0;
    let failed = 0;

    for (const sub of subscriptions) {
      const pushConfig = {
        endpoint: sub.endpoint,
        keys: {
          p256dh: sub.p256dh,
          auth: sub.auth,
        },
      };

      try {
        await sendNotification(
          pushConfig,
          JSON.stringify({
            title: payload.title,
            body: payload.body,
            icon: payload.icon || "/tatamer-icon.svg",
            badge: payload.badge || "/tatamer-icon.svg",
            url: payload.url || "/",
            tag: payload.tag || "tatame-broadcast",
          })
        );
        sent++;
      } catch (err: any) {
        failed++;
        if (err?.statusCode === 410 || err?.statusCode === 404) {
          await supabase.from("push_subscriptions").delete().eq("id", sub.id);
        }
      }
    }

    return { sent, failed };
  }

  /**
   * Dispara um push de teste imediato para validar a inscrição em tempo real.
   */
  static async sendDirectPush(
    subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
    payload: PushPayload
  ) {
    if (!vapidConfigured) {
      throw new Error("Chaves VAPID não configuradas no ambiente para envio de Web Push.");
    }
    return sendNotification(
      subscription,
      JSON.stringify({
        title: payload.title,
        body: payload.body,
        icon: payload.icon || "/tatamer-icon.svg",
        badge: payload.badge || "/tatamer-icon.svg",
        url: payload.url || "/",
        tag: payload.tag || "test-alert",
      })
    );
  }
}
