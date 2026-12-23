/**
 * ==============================================================================
 * TATAMER — TELEMETRIA, CUSTOS & COTAS MENSAIS DE IA POR TENANT
 * ==============================================================================
 */

import { createClient } from "@supabase/supabase-js";

export interface AIUsageRecord {
  tenantId?: string;
  feature: string;
  provider: string;
  model: string;
  tier: string;
  promptTokens: number;
  completionTokens: number;
  estimatedCostUsd: number;
  latencyMs: number;
  ragChunksCount?: number;
  retrievalMode?: string;
  success?: boolean;
}

export interface AIQuotaCheckResult {
  allowed: boolean;
  usedThisMonth: number;
  monthlyLimit: number;
  planName: string;
  message?: string;
}

const AI_MONTHLY_QUOTAS: Record<string, number> = {
  starter: 100,
  pro: 500,
  business: 2000,
  enterprise: 10000,
};

function getTelemetryClient() {
  if (typeof window !== "undefined") return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (
    !url ||
    !key ||
    url.includes("placeholder.supabase.co") ||
    url.includes("127.0.0.1") ||
    key.includes("placeholder")
  ) {
    return null;
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export class AIUsageService {
  /**
   * Registra telemetria de uso/custo LLM de forma não-bloqueante.
   */
  static async recordUsage(record: AIUsageRecord): Promise<void> {
    const supabase = getTelemetryClient();
    if (!supabase) return;

    try {
      const { error } = await supabase.from("ai_usage_logs").insert({
        tenant_id: record.tenantId || null,
        feature: record.feature,
        provider: record.provider,
        model: record.model,
        tier: record.tier,
        prompt_tokens: Math.max(0, Math.round(record.promptTokens)),
        completion_tokens: Math.max(0, Math.round(record.completionTokens)),
        estimated_cost_usd: Math.max(0, Number(record.estimatedCostUsd || 0)),
        latency_ms: Math.max(0, Math.round(record.latencyMs)),
        rag_chunks_count: Math.max(0, Math.round(record.ragChunksCount || 0)),
        retrieval_mode: record.retrievalMode || null,
        success: record.success ?? true,
      });

      if (error && !error.message.includes("does not exist")) {
        console.warn("[AI Telemetry] Erro ao gravar ai_usage_logs:", error.message);
      }
    } catch {
      // Telemetria nunca deve interromper o fluxo principal
    }
  }

  /**
   * Verifica se a academia ainda possui cota mensal disponível de consultas de IA.
   */
  static async checkMonthlyQuota(tenantId?: string | null): Promise<AIQuotaCheckResult> {
    const supabase = getTelemetryClient();
    if (!tenantId || !supabase) {
      return {
        allowed: true,
        usedThisMonth: 0,
        monthlyLimit: AI_MONTHLY_QUOTAS.pro,
        planName: "Default",
      };
    }

    try {
      const { data: tenant } = await supabase
        .from("tenants")
        .select("id, subscription_plans(name)")
        .eq("id", tenantId)
        .maybeSingle();

      const planObj = Array.isArray((tenant as any)?.subscription_plans)
        ? (tenant as any).subscription_plans[0]
        : (tenant as any)?.subscription_plans;

      const planName = String(planObj?.name || "Starter");
      const monthlyLimit = AI_MONTHLY_QUOTAS[planName.toLowerCase()] || AI_MONTHLY_QUOTAS.starter;

      const monthStart = new Date();
      monthStart.setUTCDate(1);
      monthStart.setUTCHours(0, 0, 0, 0);

      const { count, error } = await supabase
        .from("ai_usage_logs")
        .select("id", { count: "exact", head: true })
        .eq("tenant_id", tenantId)
        .gte("created_at", monthStart.toISOString());

      if (error) {
        return { allowed: true, usedThisMonth: 0, monthlyLimit, planName };
      }

      const usedThisMonth = count || 0;
      if (usedThisMonth >= monthlyLimit) {
        return {
          allowed: false,
          usedThisMonth,
          monthlyLimit,
          planName,
          message: `Cota mensal de IA do plano ${planName} atingida (${usedThisMonth}/${monthlyLimit} consultas).`,
        };
      }

      return { allowed: true, usedThisMonth, monthlyLimit, planName };
    } catch {
      return { allowed: true, usedThisMonth: 0, monthlyLimit: AI_MONTHLY_QUOTAS.pro, planName: "Default" };
    }
  }
}
