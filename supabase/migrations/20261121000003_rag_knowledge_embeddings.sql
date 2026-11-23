-- ==============================================================================
-- FIGHTCORE — FASE 3: RAG & KNOWLEDGE EMBEDDINGS (PGVECTOR)
-- ==============================================================================

-- 1. Habilita a extensão pgvector
CREATE EXTENSION IF NOT EXISTS "vector";

-- 2. Tabela de Conhecimento e Documentação Indexada
CREATE TABLE IF NOT EXISTS knowledge_chunks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE, -- NULL se for conhecimento global de artes marciais/plataforma
    category TEXT NOT NULL CHECK (category IN ('martial_arts_rules', 'curriculum', 'saas_architecture', 'faq', 'technique')),
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    embedding vector(768), -- Suporta embeddings modernos de 768 dimensões (ex: text-embedding-004 do Gemini ou nomic-embed)
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Índice vetorial HNSW para busca semântica em tempo real
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_embedding 
ON knowledge_chunks 
USING hnsw (embedding vector_cosine_ops);

-- 4. Função de busca por similaridade de cosseno
CREATE OR REPLACE FUNCTION match_knowledge_chunks(
    query_embedding vector(768),
    match_threshold float DEFAULT 0.5,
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
BEGIN
    RETURN QUERY
    SELECT
        kc.id,
        kc.title,
        kc.content,
        kc.category,
        kc.metadata,
        1 - (kc.embedding <=> query_embedding) AS similarity
    FROM knowledge_chunks kc
    WHERE 
        (filter_category IS NULL OR kc.category = filter_category)
        AND (filter_tenant_id IS NULL OR kc.tenant_id IS NULL OR kc.tenant_id = filter_tenant_id)
        AND (1 - (kc.embedding <=> query_embedding)) > match_threshold
    ORDER BY kc.embedding <=> query_embedding
    LIMIT match_count;
END;
$$;
