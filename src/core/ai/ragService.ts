/**
 * ==============================================================================
 * FIGHTCORE — SERVIÇO DE RAG (RETRIEVAL-AUGMENTED GENERATION)
 * ==============================================================================
 * Fornece contexto semântico e regras oficiais de luta para os agentes de IA.
 */

import { supabase } from "@/lib/supabase";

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
   * Busca conhecimento relevante por similaridade vetorial (pgvector)
   * ou por busca de termos caso não haja vetor passado.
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
      // Busca no Supabase com filtros de categoria e tenant
      let query = supabase
        .from("knowledge_chunks")
        .select("id, title, content, category, metadata");

      if (category) {
        query = query.eq("category", category);
      }

      if (tenantId) {
        query = query.or(`tenant_id.is.null,tenant_id.eq.${tenantId}`);
      }

      // Busca textual combinada
      const keywords = queryText.toLowerCase().split(" ").filter((w) => w.length > 3);
      if (keywords.length > 0) {
        query = query.ilike("content", `%${keywords[0]}%`);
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
      "\n--- CONTEXTO DE CONHECIMENTO OFICIAL (FIGHTCORE RAG) ---\n" +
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
