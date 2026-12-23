-- ==============================================================================
-- TATAMER — FASES 3 & 4: RAG HÍBRIDO (PGVECTOR + FTS) & TELEMETRIA DE IA
-- ==============================================================================

-- 1. Evolução incremental e busca textual Full-Text Search (FTS) em knowledge_chunks
ALTER TABLE public.knowledge_chunks
  ADD COLUMN IF NOT EXISTS content_hash TEXT,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'knowledge_chunks'
      AND column_name = 'search_tsv'
  ) THEN
    ALTER TABLE public.knowledge_chunks
      ADD COLUMN search_tsv tsvector
      GENERATED ALWAYS AS (
        to_tsvector('portuguese', coalesce(title, '') || ' ' || coalesce(content, ''))
      ) STORED;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_tsv
  ON public.knowledge_chunks USING gin (search_tsv);

CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_tenant_cat
  ON public.knowledge_chunks(tenant_id, category);

-- 2. Função RPC de Busca Híbrida (pgvector + tsvector RRF) com fallback textual puro
CREATE OR REPLACE FUNCTION public.match_knowledge_chunks_hybrid(
    query_text text DEFAULT NULL,
    query_embedding vector(768) DEFAULT NULL,
    match_threshold float DEFAULT 0.42,
    match_count int DEFAULT 5,
    filter_category text DEFAULT NULL,
    filter_tenant_id uuid DEFAULT NULL
)
RETURNS TABLE (
    id UUID,
    title TEXT,
    content TEXT,
    category TEXT,
    metadata JSONB,
    similarity float
)
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
    ts_query tsquery;
BEGIN
    IF query_text IS NOT NULL AND length(trim(query_text)) > 0 THEN
        ts_query := websearch_to_tsquery('portuguese', query_text);
    ELSE
        ts_query := NULL;
    END IF;

    RETURN QUERY
    WITH vec AS (
        SELECT
            kc.id,
            ROW_NUMBER() OVER (ORDER BY kc.embedding <=> query_embedding) AS r_rank,
            (1 - (kc.embedding <=> query_embedding))::float AS vec_sim
        FROM public.knowledge_chunks kc
        WHERE query_embedding IS NOT NULL
          AND kc.embedding IS NOT NULL
          AND (filter_category IS NULL OR kc.category = filter_category)
          AND (filter_tenant_id IS NULL OR kc.tenant_id IS NULL OR kc.tenant_id = filter_tenant_id)
          AND (1 - (kc.embedding <=> query_embedding)) > match_threshold
        ORDER BY kc.embedding <=> query_embedding
        LIMIT GREATEST(match_count * 3, 12)
    ),
    fts AS (
        SELECT
            kc.id,
            ROW_NUMBER() OVER (ORDER BY ts_rank_cd(kc.search_tsv, ts_query) DESC) AS k_rank,
            ts_rank_cd(kc.search_tsv, ts_query)::float AS fts_score
        FROM public.knowledge_chunks kc
        WHERE ts_query IS NOT NULL
          AND kc.search_tsv @@ ts_query
          AND (filter_category IS NULL OR kc.category = filter_category)
          AND (filter_tenant_id IS NULL OR kc.tenant_id IS NULL OR kc.tenant_id = filter_tenant_id)
        ORDER BY ts_rank_cd(kc.search_tsv, ts_query) DESC
        LIMIT GREATEST(match_count * 3, 12)
    ),
    combined AS (
        SELECT
            COALESCE(vec.id, fts.id) AS chunk_id,
            (
              COALESCE(1.0 / (60.0 + vec.r_rank), 0.0) +
              COALESCE(1.0 / (60.0 + fts.k_rank), 0.0)
            )::float AS rrf_score,
            COALESCE(vec.vec_sim, LEAST(0.95, 0.5 + COALESCE(fts.fts_score, 0.0)))::float AS eff_sim
        FROM vec
        FULL OUTER JOIN fts ON vec.id = fts.id
    )
    SELECT
        kc.id,
        kc.title,
        kc.content,
        kc.category,
        kc.metadata,
        GREATEST(c.eff_sim, c.rrf_score)::float AS similarity
    FROM combined c
    JOIN public.knowledge_chunks kc ON kc.id = c.chunk_id
    ORDER BY c.rrf_score DESC, c.eff_sim DESC
    LIMIT match_count;
END;
$$;

-- 3. Tabela de Telemetria, Custos & Cotas de IA por Tenant (Fase 4)
CREATE TABLE IF NOT EXISTS public.ai_usage_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
    feature TEXT NOT NULL,
    provider TEXT NOT NULL,
    model TEXT NOT NULL,
    tier TEXT NOT NULL,
    prompt_tokens INT NOT NULL DEFAULT 0 CHECK (prompt_tokens >= 0),
    completion_tokens INT NOT NULL DEFAULT 0 CHECK (completion_tokens >= 0),
    estimated_cost_usd NUMERIC(10, 6) NOT NULL DEFAULT 0 CHECK (estimated_cost_usd >= 0),
    latency_ms INT NOT NULL DEFAULT 0 CHECK (latency_ms >= 0),
    rag_chunks_count INT NOT NULL DEFAULT 0 CHECK (rag_chunks_count >= 0),
    retrieval_mode TEXT,
    success BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_tenant_created
  ON public.ai_usage_logs(tenant_id, created_at DESC);

ALTER TABLE public.ai_usage_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ai_usage_logs FROM anon;
GRANT SELECT, INSERT ON public.ai_usage_logs TO authenticated, service_role;

DROP POLICY IF EXISTS tenant_isolation_ai_usage_logs ON public.ai_usage_logs;
CREATE POLICY tenant_isolation_ai_usage_logs ON public.ai_usage_logs
    FOR ALL TO authenticated
    USING (tenant_id = public.current_tenant_id())
    WITH CHECK (tenant_id = public.current_tenant_id());
