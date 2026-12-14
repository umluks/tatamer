/**
 * ==============================================================================
 * TATAMER — MULTI-LLM: ABSTRAÇÃO E ROTEAMENTO INTELIGENTE DE MODELOS
 * ==============================================================================
 * Isola a aplicação de dependências rígidas de um único fornecedor de IA,
 * permitindo balanceamento de carga, fallback resiliente e otimização de custos.
 */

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
}

export interface LLMResponse {
  text: string;
  provider: AIProvider;
  model: string;
  latencyMs?: number;
  estimatedCostUsd?: number;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export class MultiLLMService {
  /**
   * Resolve o modelo adequado com base no provedor e tier de custo/raciocínio
   */
  private static resolveModel(provider: AIProvider, tier: LLMTier = "fast", explicitModel?: string): string {
    if (explicitModel) return explicitModel;

    switch (provider) {
      case "gemini":
        return tier === "reasoning" ? "gemini-1.5-pro" : "gemini-2.5-flash";
      case "openai":
        return tier === "reasoning" ? "gpt-4o" : "gpt-4o-mini";
      case "anthropic":
        return tier === "reasoning" ? "claude-3-5-sonnet-20241022" : "claude-3-haiku-20240307";
      case "groq":
        return tier === "reasoning" ? "deepseek-r1-distill-llama-70b" : "llama-3.3-70b-versatile";
      default:
        return "tatamer-local-v1";
    }
  }

  /**
   * Executa a geração de resposta com fallback automático entre provedores e otimização de custos
   */
  static async complete(options: LLMRequestOptions): Promise<LLMResponse> {
    const startTime = Date.now();
    const tier = options.tier || "fast";

    // Ordem de prioridade de provedores disponíveis no ambiente
    const availableProviders: AIProvider[] = [];
    if (process.env.GEMINI_API_KEY) availableProviders.push("gemini");
    if (process.env.OPENAI_API_KEY) availableProviders.push("openai");
    if (process.env.ANTHROPIC_API_KEY) availableProviders.push("anthropic");
    if (process.env.GROQ_API_KEY) availableProviders.push("groq");

    const preferredProvider: AIProvider = options.provider || availableProviders[0] || "mock";
    let response: LLMResponse | null = null;
    let lastError: Error | null = null;

    // Tentativa 1: Provedor preferencial
    try {
      response = await this.executeCall(preferredProvider, tier, options);
    } catch (err: any) {
      console.warn(`[Multi-LLM] Provedor ${preferredProvider} falhou:`, err.message);
      lastError = err;

      // Tentativa 2: Fallback para outro provedor configurado
      const fallbackProvider = availableProviders.find((p) => p !== preferredProvider);
      if (fallbackProvider) {
        try {
          console.log(`[Multi-LLM] Acionando fallback secundário: ${fallbackProvider}...`);
          response = await this.executeCall(fallbackProvider, tier, options);
        } catch (fbErr: any) {
          console.warn(`[Multi-LLM] Fallback secundário ${fallbackProvider} também falhou:`, fbErr.message);
        }
      }
    }

    // Tentativa 3: Se nenhum provedor remoto respondeu, usa o Mock determinístico local
    if (!response) {
      response = this.callMock(options);
    }

    const latencyMs = Date.now() - startTime;
    const tokens = response.usage?.totalTokens || 0;

    // Cálculo estimado de custo por 1M tokens ($0.15 para modelos flash, $2.50 para reasoning)
    const costPerMillion = tier === "reasoning" ? 2.50 : 0.15;
    const estimatedCostUsd = Number(((tokens / 1_000_000) * costPerMillion).toFixed(6));

    return {
      ...response,
      latencyMs,
      estimatedCostUsd,
    };
  }

  private static async executeCall(provider: AIProvider, tier: LLMTier, options: LLMRequestOptions): Promise<LLMResponse> {
    const model = this.resolveModel(provider, tier, options.model);

    if (provider === "gemini") {
      return this.callGemini(model, options);
    } else if (provider === "openai") {
      return this.callOpenAI(model, options);
    } else if (provider === "anthropic") {
      return this.callAnthropic(model, options);
    } else if (provider === "groq") {
      return this.callGroq(model, options);
    }
    return this.callMock(options);
  }

  private static async fetchWithTimeout(url: string, init: RequestInit, timeoutMs = 20_000): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  private static async callGemini(model: string, options: LLMRequestOptions): Promise<LLMResponse> {
    const apiKey = process.env.GEMINI_API_KEY;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const res = await this.fetchWithTimeout(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          ...(options.systemPrompt
            ? [{ role: "user", parts: [{ text: `System Instruction: ${options.systemPrompt}` }] }]
            : []),
          { role: "user", parts: [{ text: options.prompt }] },
        ],
        generationConfig: {
          temperature: options.temperature ?? 0.2,
          maxOutputTokens: options.maxTokens ?? 1500,
        },
      }),
    });

    if (!res.ok) throw new Error(`Gemini API error ${res.status}: ${res.statusText}`);

    const data = await res.json();
    const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";

    return {
      text: candidateText,
      provider: "gemini",
      model,
      usage: {
        promptTokens: data.usageMetadata?.promptTokenCount || 0,
        completionTokens: data.usageMetadata?.candidatesTokenCount || 0,
        totalTokens: data.usageMetadata?.totalTokenCount || 0,
      },
    };
  }

  private static async callOpenAI(model: string, options: LLMRequestOptions): Promise<LLMResponse> {
    const apiKey = process.env.OPENAI_API_KEY;

    const res = await this.fetchWithTimeout("https://api.openai.com/v1/chat/completions", {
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

    if (!res.ok) throw new Error(`OpenAI API error ${res.status}: ${res.statusText}`);

    const data = await res.json();
    const message = data.choices?.[0]?.message?.content || "";

    return {
      text: message,
      provider: "openai",
      model,
      usage: {
        promptTokens: data.usage?.prompt_tokens || 0,
        completionTokens: data.usage?.completion_tokens || 0,
        totalTokens: data.usage?.total_tokens || 0,
      },
    };
  }

  private static async callAnthropic(model: string, options: LLMRequestOptions): Promise<LLMResponse> {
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
      usage: {
        promptTokens: data.usage?.input_tokens || 0,
        completionTokens: data.usage?.output_tokens || 0,
        totalTokens: (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0),
      },
    };
  }

  private static async callGroq(model: string, options: LLMRequestOptions): Promise<LLMResponse> {
    const apiKey = process.env.GROQ_API_KEY;

    const res = await this.fetchWithTimeout("https://api.groq.com/openai/v1/chat/completions", {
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

    if (!res.ok) throw new Error(`Groq API error ${res.status}: ${res.statusText}`);

    const data = await res.json();
    const message = data.choices?.[0]?.message?.content || "";

    return {
      text: message,
      provider: "groq",
      model,
      usage: {
        promptTokens: data.usage?.prompt_tokens || 0,
        completionTokens: data.usage?.completion_tokens || 0,
        totalTokens: data.usage?.total_tokens || 0,
      },
    };
  }

  private static callMock(options: LLMRequestOptions): LLMResponse {
    let responseText = "Resposta fundamentada pelo motor normativo oficial TATAMER Tatame Copilot.";

    const promptLower = options.prompt.toLowerCase();

    if (promptLower.includes("kids") || promptLower.includes("criança") || promptLower.includes("faixa")) {
      responseText = `🥋 **Consultor Oficial de Graduação CBJJ / IBJJF (TATAMER)**:
1. **Regra do Ano Civil:** A idade do atleta é calculada exclusivamente por: (Ano Vigente - Ano de Nascimento).
2. **Sistema Infantil (Kids):** Menores de 16 anos usam estritamente as 13 faixas infantis (Branca, Grupo Cinza de 4 a 15 anos, Grupo Amarelo de 7 a 15 anos, Grupo Laranja de 10 a 15 anos e Grupo Verde de 13 a 15 anos).
3. **Barreira Normativa:** É estritamente proibido graduar menores de 16 anos nas faixas adultas (Azul, Roxa, Marrom ou Preta).
4. **Uniformes Gi:** Homologados apenas nas cores Branco, Azul Royal ou Preto monocromático. No-Gi com rashguard de 10% da faixa e bermuda sem bolsos/zíperes.

Fontes Oficiais:
- https://cbjj.com.br/graduation-system
- https://cbjj.com.br/uniform
- https://cbjj.com.br/books-videos`;
    } else if (promptLower.includes("treino") || promptLower.includes("aula")) {
      responseText = `🥋 **Planejamento Pedagógico de Tatame (TATAMER Tatame Copilot)**:
1. **Aquecimento Específico (15 min):** Fugas de quadril, rolamentos frente/trás, sprawl e movimentação de guarda.
2. **Técnica do Dia (25 min):** Transição de guarda fechada para raspagem tesoura com variação para armlock se o oponente posturar.
3. **Drill e Repetição (15 min):** 3 séries de 10 repetições de cada lado com resistência progressiva.
4. **Rola / Sparring Controlado (20 min):** Treino situacional iniciando da guarda fechada (estabilização de 3 segundos para pontuar).
5. **Volta à Calma & Cumprimento (5 min):** Respiração e feedback do instrutor.`;
    }

    return {
      text: responseText,
      provider: "mock",
      model: "tatamer-local-v1",
      usage: {
        promptTokens: 50,
        completionTokens: 180,
        totalTokens: 230,
      },
    };
  }
}
