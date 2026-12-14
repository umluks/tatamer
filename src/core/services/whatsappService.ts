import { createAdminClient } from "@/lib/supabase/server";
import { isSafeExternalHttpUrl } from "@/lib/sanitize";

export interface TenantWhatsAppConfig {
  apiUrl: string;
  apiKey: string;
  instanceName: string;
  provider: "evolution" | "zapi" | "generic";
  isEnabled: boolean;
}

export interface WhatsAppMessageResult {
  success: boolean;
  messageId?: string;
  provider: "evolution" | "zapi" | "meta_cloud" | "generic" | "mock_simulated";
  error?: string;
  simulated?: boolean;
}

export interface BroadcastAnnouncementOptions {
  tenantId: string;
  slug: string;
  academyName: string;
  title: string;
  content: string;
}

export interface BroadcastResult {
  totalTarget: number;
  sentCount: number;
  failedCount: number;
  provider: string;
  simulated: boolean;
  source: "tenant" | "global" | "mock_simulated";
}

export class WhatsAppService {
  /**
   * Sanitiza e padroniza o número para formato internacional E.164 (ex: 5511999999999).
   */
  static sanitizePhoneNumber(phone: string | null | undefined): string | null {
    if (!phone) return null;
    const cleaned = phone.replace(/\D/g, "");

    // Deve ter no mínimo DDD + Número (10 dígitos para fixo ou 11 para celular)
    if (cleaned.length < 10) return null;

    // Se já contém DDI brasileiro (55)
    if (cleaned.startsWith("55") && (cleaned.length === 12 || cleaned.length === 13)) {
      return cleaned;
    }

    // Se for número nacional padrão com 10 ou 11 dígitos, adiciona o DDI 55
    if (cleaned.length === 10 || cleaned.length === 11) {
      return `55${cleaned}`;
    }

    // Outros formatos internacionais (12 a 15 dígitos)
    if (cleaned.length >= 12 && cleaned.length <= 15) {
      return cleaned;
    }

    return null;
  }

  /**
   * Salva as configurações de WhatsApp da própria Academia (Instância individual do Tatame).
   */
  static async saveTenantWhatsAppConfig(tenantId: string, config: TenantWhatsAppConfig) {
    const supabase = createAdminClient();

    const { data: tenant, error: fetchErr } = await supabase
      .from("tenants")
      .select("contact_info")
      .eq("id", tenantId)
      .single();

    if (fetchErr) throw new Error(fetchErr.message);

    const updatedContact = {
      ...(tenant?.contact_info || {}),
      whatsapp_config: {
        apiUrl: config.apiUrl.trim().replace(/\/+$/, ""),
        apiKey: config.apiKey.trim(),
        instanceName: config.instanceName.trim() || "tatamer",
        provider: config.provider || "evolution",
        isEnabled: config.isEnabled !== false,
      },
    };

    const { error } = await supabase
      .from("tenants")
      .update({ contact_info: updatedContact })
      .eq("id", tenantId);

    if (error) throw new Error(error.message);
    return { success: true, config: updatedContact.whatsapp_config };
  }

  /**
   * Retorna as configurações de WhatsApp cadastradas pela Academia.
   */
  static async getTenantWhatsAppConfig(tenantId: string): Promise<TenantWhatsAppConfig | null> {
    const supabase = createAdminClient();

    const { data: tenant, error } = await supabase
      .from("tenants")
      .select("contact_info")
      .eq("id", tenantId)
      .single();

    if (error || !tenant) return null;

    const config = tenant.contact_info?.whatsapp_config;
    if (!config || !config.apiUrl || !config.apiKey) return null;

    return config;
  }

  /**
   * Identifica o provedor de WhatsApp:
   * 1. Primeiro prioriza as credenciais da própria academia (Tenant Config).
   * 2. Se a academia não tiver, recorre às variáveis globais da plataforma (.env.local).
   * 3. Se nenhuma existir, ativa o Modo Simulação com Auditoria.
   */
  static async getProviderConfig(tenantId?: string): Promise<{
    apiUrl: string;
    apiKey: string;
    instanceName: string;
    provider: string;
    isConfigured: boolean;
    source: "tenant" | "global" | "mock_simulated";
  }> {
    // 1. Tenta carregar credenciais cadastradas pela academia
    if (tenantId) {
      try {
        const tenantConfig = await this.getTenantWhatsAppConfig(tenantId);
        if (tenantConfig && tenantConfig.isEnabled !== false && tenantConfig.apiUrl && tenantConfig.apiKey) {
          return {
            apiUrl: tenantConfig.apiUrl,
            apiKey: tenantConfig.apiKey,
            instanceName: tenantConfig.instanceName || "tatamer",
            provider: tenantConfig.provider || "evolution",
            isConfigured: true,
            source: "tenant",
          };
        }
      } catch (err) {
        console.warn("[WhatsAppService] Falha ao consultar config do tenant:", err);
      }
    }

    // 2. Fallback para variáveis globais do SaaS
    const globalApiUrl = process.env.WHATSAPP_API_URL;
    const globalApiKey = process.env.WHATSAPP_API_KEY || process.env.WHATSAPP_API_TOKEN;
    const globalInstanceName = process.env.WHATSAPP_INSTANCE_NAME || "tatamer";
    const globalProvider = (process.env.WHATSAPP_PROVIDER || "evolution").toLowerCase();

    if (globalApiUrl && globalApiKey) {
      return {
        apiUrl: globalApiUrl.replace(/\/+$/, ""),
        apiKey: globalApiKey,
        instanceName: globalInstanceName,
        provider: globalProvider,
        isConfigured: true,
        source: "global",
      };
    }

    // 3. Fallback para simulação auditada
    return {
      apiUrl: "",
      apiKey: "",
      instanceName: "tatamer-mock",
      provider: "mock_simulated",
      isConfigured: false,
      source: "mock_simulated",
    };
  }

  /**
   * Envia uma mensagem de texto individual via WhatsApp Gateway (ou simulação auditada).
   */
  static async sendTextMessage(
    rawPhone: string,
    message: string,
    tenantId?: string
  ): Promise<WhatsAppMessageResult> {
    const phone = this.sanitizePhoneNumber(rawPhone);

    if (!phone) {
      return {
        success: false,
        provider: "mock_simulated",
        error: "Número de telefone inválido para envio via WhatsApp.",
      };
    }

    const config = await this.getProviderConfig(tenantId);

    // 1. Se estiver configurado com Gateway Ativo (da academia ou global)
    if (config.isConfigured) {
      if (!isSafeExternalHttpUrl(config.apiUrl)) {
        return {
          success: false,
          provider: config.provider as any,
          error: "URL de gateway WhatsApp bloqueada por política de segurança (SSRF).",
          simulated: false,
        };
      }
      try {
        let endpoint = "";
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        let body: any = {};

        // Suporte a Evolution API
        if (config.provider === "evolution") {
          endpoint = `${config.apiUrl}/message/sendText/${config.instanceName}`;
          headers["apikey"] = config.apiKey;
          body = {
            number: phone,
            options: {
              delay: 1200,
              presence: "composing",
              linkPreview: true,
            },
            textMessage: {
              text: message,
            },
          };
        }
        // Suporte a Z-API
        else if (config.provider === "zapi") {
          endpoint = `${config.apiUrl}/send-text`;
          headers["Client-Token"] = config.apiKey;
          body = {
            phone,
            message,
          };
        }
        // Gateway Genérico via Webhook HTTP POST
        else {
          endpoint = `${config.apiUrl}/send`;
          headers["Authorization"] = `Bearer ${config.apiKey}`;
          body = {
            to: phone,
            message,
            tenantId,
          };
        }

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10_000);
        const response = await fetch(endpoint, {
          method: "POST",
          headers,
          body: JSON.stringify(body),
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || data.error || `Erro HTTP ${response.status} no gateway WhatsApp.`);
        }

        return {
          success: true,
          messageId: data.key?.id || data.messageId || data.id || `wpp-${Date.now()}`,
          provider: config.provider as any,
          simulated: false,
        };
      } catch (err: any) {
        console.warn(`[WhatsAppService] Falha no disparo externo para ${phone}:`, err.message);
        return {
          success: false,
          provider: config.provider as any,
          error: err.message,
          simulated: false,
        };
      }
    }

    // 2. Modo Simulação / Auditoria Estruturada
    const simulatedId = `mock-wpp-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    console.log(`\n================== [TATAMER WHATSAPP DISPATCHER (MODELO B)] ==================`);
    console.log(`[Status]: Modo Simulação (Origem: ${config.source})`);
    console.log(`[Destinatário]: +${phone}`);
    console.log(`[ID da Mensagem]: ${simulatedId}`);
    console.log(`[Prévia]: ${message.substring(0, 150).replace(/\n/g, " ")}...`);
    console.log(`=================================================================================\n`);

    return {
      success: true,
      messageId: simulatedId,
      provider: "mock_simulated",
      simulated: true,
    };
  }

  /**
   * Dispara o comunicado em massa 1 a 1 para todos os alunos ativos da academia no WhatsApp.
   */
  static async sendAnnouncementBroadcast(
    options: BroadcastAnnouncementOptions
  ): Promise<BroadcastResult> {
    const { tenantId, slug, academyName, title, content } = options;
    const supabase = createAdminClient();

    // 1. Busca todos os alunos ativos da academia com telefone
    const { data: students, error } = await supabase
      .from("students")
      .select(`
        id,
        is_minor,
        emergency_phone,
        app_users(full_name, phone),
        student_guardians(
          guardians(
            app_users(full_name, phone)
          )
        )
      `)
      .eq("tenant_id", tenantId)
      .eq("status", "active");

    if (error || !students || students.length === 0) {
      return {
        totalTarget: 0,
        sentCount: 0,
        failedCount: 0,
        provider: "none",
        simulated: false,
        source: "mock_simulated",
      };
    }

    const origin = process.env.NEXT_PUBLIC_APP_URL || "https://tatamer.com.br";
    const portalUrl = `${origin}/academia/${slug}/aluno`;

    let sentCount = 0;
    let failedCount = 0;
    const config = await this.getProviderConfig(tenantId);

    // 2. Itera com concorrência segura (lotes de 5 para respeitar boas práticas de rede)
    const chunkSize = 5;
    for (let i = 0; i < students.length; i += chunkSize) {
      const chunk = students.slice(i, i + chunkSize);

      await Promise.all(
        chunk.map(async (st: any) => {
          let targetPhone: string | null = null;
          let targetName: string = st.app_users?.full_name || "Atleta";

          // Se for menor de idade, prioriza o telefone do responsável
          if (st.is_minor && st.student_guardians?.[0]?.guardians?.app_users?.phone) {
            targetPhone = st.student_guardians[0].guardians.app_users.phone;
            targetName = st.student_guardians[0].guardians.app_users.full_name || `Responsável de ${targetName}`;
          } else if (st.app_users?.phone) {
            targetPhone = st.app_users.phone;
          } else if (st.emergency_phone) {
            targetPhone = st.emergency_phone;
          }

          if (!targetPhone) {
            failedCount++;
            return;
          }

          // Montagem da mensagem personalizada para cada aluno
          const personalizedMessage = 
            `🥋 *${academyName.toUpperCase()} | COMUNICADO OFICIAL*\n\n` +
            `Olá, *${targetName}*!\n\n` +
            `📢 *${title}*\n\n` +
            `${content}\n\n` +
            `📲 *Portal do Aluno:* Acompanhe seus treinos, graduação e presenças:\n` +
            `${portalUrl}\n\n` +
            `_Mensagem automática enviada pelo sistema TATAMER Tatame._`;

          const result = await this.sendTextMessage(targetPhone, personalizedMessage, tenantId);

          if (result.success) {
            sentCount++;
          } else {
            failedCount++;
          }
        })
      );

      // Pequeno delay preventivo entre lotes se for API externa real
      if (config.isConfigured && i + chunkSize < students.length) {
        await new Promise((resolve) => setTimeout(resolve, 800));
      }
    }

    // 3. Registro de auditoria no Supabase
    try {
      await supabase.from("audit_logs").insert({
        tenant_id: tenantId,
        action: "whatsapp_broadcast_sent",
        resource: "announcements",
        payload: {
          title,
          totalTarget: students.length,
          sentCount,
          failedCount,
          provider: config.provider,
          source: config.source,
          simulated: !config.isConfigured,
        },
      });
    } catch (auditErr) {
      console.warn("[WhatsAppService] Falha ao registrar log de auditoria:", auditErr);
    }

    return {
      totalTarget: students.length,
      sentCount,
      failedCount,
      provider: config.provider,
      simulated: !config.isConfigured,
      source: config.source,
    };
  }
}
