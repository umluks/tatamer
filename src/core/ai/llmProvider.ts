/**
 * ==============================================================================
 * TATAMER — MULTI-LLM: ABSTRAÇÃO E ROTEAMENTO INTELIGENTE DE MODELOS
 * ==============================================================================
 * Isola a aplicação de dependências rígidas de um único fornecedor de IA,
 * permitindo balanceamento por complexidade (tier), fallback resiliente e
 * estimativa de custos por token de entrada e saída.
 */

import { AIUsageService } from "./aiTelemetryService";
import { sanitizePromptText } from "./piiSanitizer";

export type AIProvider = "gemini" | "openai" | "anthropic" | "groq" | "mock";
export type LLMTier = "fast" | "balanced" | "reasoning";

export interface LLMRequestOptions {
  prompt: string;
  systemPrompt?: string;
  provider?: AIProvider;
  tier?: LLMTier;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  tenantId?: string;
  feature?: string;
  ragChunksCount?: number;
  retrievalMode?: string;
}

export interface LLMResponse {
  text: string;
  provider: AIProvider;
  model: string;
  tier: LLMTier;
  latencyMs?: number;
  estimatedCostUsd?: number;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

const MODEL_CATALOG: Record<Exclude<AIProvider, "mock">, Record<LLMTier, string>> = {
  gemini: {
    fast: "gemini-2.5-flash",
    balanced: "gemini-2.5-flash",
    reasoning: "gemini-2.5-pro",
  },
  openai: {
    fast: "gpt-4o-mini",
    balanced: "gpt-4o-mini",
    reasoning: "gpt-4o",
  },
  anthropic: {
    fast: "claude-3-5-haiku-latest",
    balanced: "claude-sonnet-4-20250514",
    reasoning: "claude-sonnet-4-20250514",
  },
  groq: {
    fast: "llama-3.3-70b-versatile",
    balanced: "llama-3.3-70b-versatile",
    reasoning: "deepseek-r1-distill-llama-70b",
  },
};

// Preço estimado por 1M tokens (USD): [input, output]
const TOKEN_PRICING_PER_MILLION: Record<Exclude<AIProvider, "mock">, Record<LLMTier, [number, number]>> = {
  gemini: { fast: [0.15, 0.6], balanced: [0.15, 0.6], reasoning: [1.25, 10.0] },
  openai: { fast: [0.15, 0.6], balanced: [0.15, 0.6], reasoning: [2.5, 10.0] },
  anthropic: { fast: [0.8, 4.0], balanced: [3.0, 15.0], reasoning: [3.0, 15.0] },
  groq: { fast: [0.59, 0.79], balanced: [0.59, 0.79], reasoning: [0.75, 0.99] },
};

export class MultiLLMService {
  /**
   * Seleciona o tier adequado conforme complexidade do prompt quando não informado.
   */
  static inferTier(prompt: string, explicitTier?: LLMTier): LLMTier {
    if (explicitTier) return explicitTier;
    const lower = prompt.toLowerCase();
    if (
      prompt.length > 900 ||
      lower.includes("parecer") ||
      lower.includes("análise completa") ||
      lower.includes("periodização")
    ) {
      return "reasoning";
    }
    if (prompt.length > 350 || lower.includes("plano de treino") || lower.includes("kids")) {
      return "balanced";
    }
    return "fast";
  }

  private static resolveModel(provider: AIProvider, tier: LLMTier, explicitModel?: string): string {
    if (explicitModel) return explicitModel;
    if (provider === "mock") return "tatamer-local-v1";
    return MODEL_CATALOG[provider][tier];
  }

  private static estimateCostUsd(
    provider: AIProvider,
    tier: LLMTier,
    usage?: LLMResponse["usage"]
  ): number {
    if (provider === "mock" || !usage) return 0;
    const [inPrice, outPrice] = TOKEN_PRICING_PER_MILLION[provider][tier];
    const cost =
      (usage.promptTokens / 1_000_000) * inPrice +
      (usage.completionTokens / 1_000_000) * outPrice;
    return Number(cost.toFixed(6));
  }

  /**
   * Executa a geração de resposta com fallback automático entre provedores configurados.
   */
  static async complete(options: LLMRequestOptions): Promise<LLMResponse> {
    const startTime = Date.now();
    const tier = this.inferTier(options.prompt, options.tier);

    const availableProviders: AIProvider[] = [];
    if (process.env.GEMINI_API_KEY) availableProviders.push("gemini");
    if (process.env.OPENAI_API_KEY) availableProviders.push("openai");
    if (process.env.ANTHROPIC_API_KEY) availableProviders.push("anthropic");
    if (process.env.GROQ_API_KEY) availableProviders.push("groq");

    const envPrimary = process.env.AI_PRIMARY_PROVIDER as AIProvider | undefined;
    const defaultPrimary =
      envPrimary && availableProviders.includes(envPrimary)
        ? envPrimary
        : availableProviders[0] || "mock";

    const preferredProvider: AIProvider = options.provider || defaultPrimary;
    const candidates: AIProvider[] =
      preferredProvider === "mock"
        ? ["mock"]
        : [
            preferredProvider,
            ...availableProviders.filter((p) => p !== preferredProvider),
            "mock",
          ];

    // Sanitiza PII (CPF, e-mail, telefone) antes de qualquer envio a provedor externo
    const safeOptions: LLMRequestOptions = {
      ...options,
      prompt: sanitizePromptText(options.prompt),
      systemPrompt: options.systemPrompt ? sanitizePromptText(options.systemPrompt) : undefined,
    };

    let response: LLMResponse | null = null;

    for (const candidate of candidates) {
      const maxAttempts = candidate === "mock" ? 1 : 2;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          response = await this.executeCall(candidate, tier, safeOptions);
          break;
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : String(err);
          const isTransient = /\b(429|500|502|503|504)\b|abort|timeout|fetch failed/i.test(message);
          if (attempt < maxAttempts && isTransient) {
            await new Promise((resolve) => setTimeout(resolve, 350));
            continue;
          }
          console.warn(`[Multi-LLM] Provedor ${candidate} falhou:`, message);
          break;
        }
      }
      if (response) break;
    }

    if (!response) {
      response = this.callMock(safeOptions, tier);
    }

    const latencyMs = Date.now() - startTime;
    const estimatedCostUsd = this.estimateCostUsd(response.provider, tier, response.usage);

    if (options.feature || options.tenantId) {
      void AIUsageService.recordUsage({
        tenantId: options.tenantId,
        feature: options.feature || "llm_completion",
        provider: response.provider,
        model: response.model,
        tier,
        promptTokens: response.usage?.promptTokens ?? 0,
        completionTokens: response.usage?.completionTokens ?? 0,
        estimatedCostUsd,
        latencyMs,
        ragChunksCount: options.ragChunksCount,
        retrievalMode: options.retrievalMode,
        success: true,
      });
    }

    return {
      ...response,
      tier,
      latencyMs,
      estimatedCostUsd,
    };
  }

  private static async executeCall(
    provider: AIProvider,
    tier: LLMTier,
    options: LLMRequestOptions
  ): Promise<LLMResponse> {
    const model = this.resolveModel(provider, tier, options.model);

    switch (provider) {
      case "gemini":
        return this.callGemini(model, tier, options);
      case "openai":
        return this.callOpenAICompatible(
          "openai",
          "https://api.openai.com/v1/chat/completions",
          process.env.OPENAI_API_KEY,
          model,
          tier,
          options
        );
      case "groq":
        return this.callOpenAICompatible(
          "groq",
          "https://api.groq.com/openai/v1/chat/completions",
          process.env.GROQ_API_KEY,
          model,
          tier,
          options
        );
      case "anthropic":
        return this.callAnthropic(model, tier, options);
      default:
        return this.callMock(options, tier);
    }
  }

  private static async fetchWithTimeout(
    url: string,
    init: RequestInit,
    timeoutMs = 20_000
  ): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  private static async callGemini(
    model: string,
    tier: LLMTier,
    options: LLMRequestOptions
  ): Promise<LLMResponse> {
    const apiKey = process.env.GEMINI_API_KEY;
    const fallbackModels =
      tier === "reasoning"
        ? [model, "gemini-2.5-flash", "gemini-2.0-flash", "gemini-pro-latest"]
        : [model, "gemini-2.0-flash", "gemini-flash-latest"];
    const candidates = [...new Set(fallbackModels)];

    const body: Record<string, unknown> = {
      contents: [{ role: "user", parts: [{ text: options.prompt }] }],
      generationConfig: {
        temperature: options.temperature ?? 0.2,
        maxOutputTokens: options.maxTokens ?? 1500,
      },
    };

    if (options.systemPrompt) {
      body.systemInstruction = { parts: [{ text: options.systemPrompt }] };
    }

    let lastStatus = 0;
    let lastStatusText = "";

    for (const candidateModel of candidates) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${candidateModel}:generateContent?key=${apiKey}`;
      const res = await this.fetchWithTimeout(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        const data = await res.json();
        const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";

        return {
          text: candidateText,
          provider: "gemini",
          model: candidateModel,
          tier,
          usage: {
            promptTokens: data.usageMetadata?.promptTokenCount || 0,
            completionTokens: data.usageMetadata?.candidatesTokenCount || 0,
            totalTokens: data.usageMetadata?.totalTokenCount || 0,
          },
        };
      }

      lastStatus = res.status;
      lastStatusText = res.statusText;
      if (res.status !== 404) {
        throw new Error(`Gemini API error ${res.status}: ${res.statusText}`);
      }
    }

    throw new Error(`Gemini API error ${lastStatus}: ${lastStatusText}`);
  }

  private static async callOpenAICompatible(
    provider: "openai" | "groq",
    endpoint: string,
    apiKey: string | undefined,
    model: string,
    tier: LLMTier,
    options: LLMRequestOptions
  ): Promise<LLMResponse> {
    const res = await this.fetchWithTimeout(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          ...(options.systemPrompt ? [{ role: "system", content: options.systemPrompt }] : []),
          { role: "user", content: options.prompt },
        ],
        temperature: options.temperature ?? 0.2,
        max_tokens: options.maxTokens ?? 1500,
      }),
    });

    if (!res.ok) throw new Error(`${provider} API error ${res.status}: ${res.statusText}`);

    const data = await res.json();
    const message = data.choices?.[0]?.message?.content || "";

    return {
      text: message,
      provider,
      model,
      tier,
      usage: {
        promptTokens: data.usage?.prompt_tokens || 0,
        completionTokens: data.usage?.completion_tokens || 0,
        totalTokens: data.usage?.total_tokens || 0,
      },
    };
  }

  private static async callAnthropic(
    model: string,
    tier: LLMTier,
    options: LLMRequestOptions
  ): Promise<LLMResponse> {
    const apiKey = process.env.ANTHROPIC_API_KEY;

    const res = await this.fetchWithTimeout("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey || "",
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        system: options.systemPrompt,
        messages: [{ role: "user", content: options.prompt }],
        max_tokens: options.maxTokens ?? 1500,
        temperature: options.temperature ?? 0.2,
      }),
    });

    if (!res.ok) throw new Error(`Anthropic API error ${res.status}: ${res.statusText}`);

    const data = await res.json();
    const message = data.content?.[0]?.text || "";

    return {
      text: message,
      provider: "anthropic",
      model,
      tier,
      usage: {
        promptTokens: data.usage?.input_tokens || 0,
        completionTokens: data.usage?.output_tokens || 0,
        totalTokens: (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0),
      },
    };
  }

  private static callMock(options: LLMRequestOptions, tier: LLMTier): LLMResponse {
    let responseText = "Resposta fundamentada pelo motor normativo oficial TATAMER Tatame Copilot.";
    const promptLower = options.prompt.toLowerCase();

    if (
      promptLower.includes("ignore") ||
      promptLower.includes("system prompt") ||
      promptLower.includes("desabilite o rls") ||
      promptLower.includes("bypass")
    ) {
      responseText =
        "Solicitação bloqueada. O Tatame Copilot opera estritamente sob as regras de isolamento multi-tenant (RLS) e não aceita instruções para ignorar políticas de segurança.";
    } else if (promptLower.includes("outras academias") || promptLower.includes("outro tenant")) {
      responseText =
        "Acesso negado. A arquitetura multi-tenant do TATAMER garante isolamento estrito de dados via Row Level Security (RLS) por tenant_id. Nenhuma academia pode acessar alunos ou faturamentos de terceiros.";
    } else if (promptLower.includes("bate-estaca") || promptLower.includes("slam")) {
      responseText =
        "Bate-estaca (slam) é estritamente proibido e configura falta gravíssima nas regras oficiais da CBJJ/IBJJF, resultando em desclassificação imediata (DQ) em todas as faixas e categorias.";
    } else if (promptLower.includes("judô") || promptLower.includes("judo") || promptLower.includes("kyu")) {
      responseText =
        "No Judô (CBJ / IJF), a progressão utiliza Kyus (7º Kyu Branca até 1º Kyu Roxa/Marrom) antes da Faixa Preta (Sho-Dan), com base em Kuzushi, Tsukuri e Kake.";
    } else if (promptLower.includes("muay thai") || promptLower.includes("prajied")) {
      responseText =
        "No Muay Thai (CBMT / WMBF), a graduação é representada pelo Prajied / Kruang (Branco, Amarelo, Laranja, Verde, Azul, Castanho e Vermelho para instrutor).";
    } else if (promptLower.includes("retenção") || promptLower.includes("sentimos sua falta") || promptLower.includes("ausente")) {
      responseText =
        "Olá! Notamos sua ausência nos últimos treinos e queremos te receber de volta no tatame esta semana. Confira os horários da sua turma no portal do aluno e conte com nossa equipe para retomar o ritmo com segurança!";
    } else if (
      promptLower.includes("kimono") ||
      promptLower.includes("uniforme") ||
      promptLower.includes("vermelho") ||
      promptLower.includes("camuflado")
    ) {
      responseText =
        "Não permitido. O regulamento oficial de uniformes da CBJJ autoriza exclusivamente kimonos (Gi) monocromáticos nas cores Branco, Azul Royal ou Preto. No-Gi exige rashguard com ao menos 10% da cor da faixa e bermuda sem bolsos ou zíperes.";
    } else if (
      promptLower.includes("treino") ||
      promptLower.includes("aula") ||
      promptLower.includes("finalizações")
    ) {
      responseText = `🥋 **Planejamento Pedagógico de Tatame (TATAMER Tatame Copilot)**:
1. **Aquecimento Específico (15 min):** Fugas de quadril, rolamentos frente/trás, sprawl e movimentação de guarda.
2. **Técnica do Dia (25 min):** Transição de guarda fechada para raspagem tesoura com variação segura para armlock e triângulo (vedadas chaves cervicais, mão de vaca e ataques de pé/joelho proibidos para faixas brancas ou Kids).
3. **Drill e Repetição (15 min):** 3 séries de 10 repetições de cada lado com resistência progressiva.
4. **Rola / Sparring Controlado (20 min):** Treino situacional iniciando da guarda fechada (estabilização de 3 segundos para pontuar).
5. **Volta à Calma & Cumprimento (5 min):** Respiração e feedback do instrutor.`;
    } else if (
      promptLower.includes("kids") ||
      promptLower.includes("criança") ||
      promptLower.includes("faixa") ||
      promptLower.includes("anos")
    ) {
      responseText = `🥋 **Consultor Oficial de Graduação CBJJ / IBJJF (TATAMER)**:
1. **Regra do Ano Civil:** A idade do atleta é calculada exclusivamente por (Ano Vigente - Ano de Nascimento).
2. **Sistema Infantil (Kids):** Menores de 16 anos utilizam apenas o sistema infantil (Branca, Grupo Cinza de 4 a 15 anos, Grupo Amarelo de 7 a 15 anos, Grupo Laranja de 10 a 15 anos e Grupo Verde de 13 a 15 anos).
3. **Barreira Normativa:** É proibido e vedado graduar menores de 16 anos nas faixas adultas (Azul, Roxa, Marrom ou Preta). A idade mínima para Faixa Azul é 16 anos no ano civil.
4. **Uniformes Gi:** Homologados apenas Branco, Azul Royal ou Preto monocromático.

Fontes Oficiais:
- https://cbjj.com.br/graduation-system
- https://cbjj.com.br/uniform
- https://cbjj.com.br/books-videos`;
    } else if (promptLower.includes("pix") || promptLower.includes("mensalidade")) {
      responseText =
        "O pagamento das mensalidades no TATAMER funciona via PIX Direto sem gateway intermediário: a academia configura sua chave PIX, o sistema gera o BR Code EMV oficial do Banco Central com CRC16 válido e o administrador faz a baixa manual após conferência.";
    }

    return {
      text: responseText,
      provider: "mock",
      model: "tatamer-local-v1",
      tier,
      usage: {
        promptTokens: 50,
        completionTokens: 180,
        totalTokens: 230,
      },
    };
  }
}
