/**
 * ==============================================================================
 * TATAMER — SERVIÇO DE RAG (RETRIEVAL-AUGMENTED GENERATION)
 * ==============================================================================
 * Fornece contexto semântico e regras oficiais de luta para os agentes de IA.
 */

import { createClient } from "@supabase/supabase-js";

export interface KnowledgeChunk {
  id: string;
  title: string;
  content: string;
  category: string;
  metadata: Record<string, any>;
  similarity?: number;
}

export class RAGService {
  /**
   * Gera embedding vetorial (768 dimensões) quando há provedor configurado.
   */
  private static async generateQueryEmbedding(text: string): Promise<number[] | null> {
    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8_000);
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${geminiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              model: "models/text-embedding-004",
              content: { parts: [{ text }] },
            }),
          }
        );
        clearTimeout(timer);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.embedding?.values) && data.embedding.values.length > 0) {
            return data.embedding.values;
          }
        }
      } catch {
        // Fallback silencioso para busca textual
      }
    }
    return null;
  }

  /**
   * Busca conhecimento relevante por similaridade vetorial (pgvector)
   * com fallback para busca multi-termo no Supabase.
   */
  static async queryKnowledge(
    queryText: string,
    options: {
      category?: string;
      tenantId?: string;
      limit?: number;
    } = {}
  ): Promise<KnowledgeChunk[]> {
    const { category, tenantId, limit = 4 } = options;

    try {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseKey =
        typeof window === "undefined"
          ? process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
          : process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

      if (!supabaseUrl || !supabaseKey) {
        return [];
      }

      const supabase = createClient(supabaseUrl, supabaseKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });

      // 1. Tenta busca vetorial (pgvector) se houver embedding disponível
      const embedding = await this.generateQueryEmbedding(queryText);
      if (embedding) {
        const { data: rpcData, error: rpcError } = await supabase.rpc("match_knowledge_chunks", {
          query_embedding: embedding,
          match_threshold: 0.45,
          match_count: limit,
          filter_category: category || null,
          filter_tenant_id: tenantId || null,
        });

        if (!rpcError && Array.isArray(rpcData) && rpcData.length > 0) {
          return rpcData as KnowledgeChunk[];
        }
      }

      // 2. Fallback para busca multi-palavra-chave
      let query = supabase
        .from("knowledge_chunks")
        .select("id, title, content, category, metadata");

      if (category) {
        query = query.eq("category", category);
      }

      if (tenantId) {
        query = query.or(`tenant_id.is.null,tenant_id.eq.${tenantId}`);
      }

      const keywords = queryText
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, " ")
        .split(/\s+/)
        .filter((w) => w.length > 3)
        .slice(0, 4);

      if (keywords.length > 0) {
        const orFilter = keywords.map((k) => `content.ilike.%${k}%,title.ilike.%${k}%`).join(",");
        query = query.or(orFilter);
      }

      const { data, error } = await query.limit(limit);

      if (error) {
        console.warn("[RAG] Erro ao consultar knowledge_chunks:", error.message);
        return [];
      }

      return (data || []) as KnowledgeChunk[];
    } catch (err: any) {
      console.error("[RAG] Exceção na busca de conhecimento:", err);
      return [];
    }
  }

  /**
   * Formata os pedaços de conhecimento como contexto enriquecido para o prompt de IA
   */
  static formatContextForPrompt(chunks: KnowledgeChunk[]): string {
    if (!chunks.length) return "";

    return (
      "\n--- CONTEXTO DE CONHECIMENTO OFICIAL (TATAMER RAG) ---\n" +
      chunks
        .map(
          (c, i) =>
            `[${i + 1}] ${c.title} (${c.category.toUpperCase()}):\n${c.content}`
        )
        .join("\n\n") +
      "\n--------------------------------------------------------\n"
    );
  }
}
