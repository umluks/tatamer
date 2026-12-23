# Avaliação da Camada RAG (Retrieval-Augmented Generation Híbrido)

## 1. Arquitetura de Recuperação (Fase 3)
- **Busca Híbrida (`match_knowledge_chunks_hybrid`):** Combina similaridade vetorial (`pgvector` HNSW 768d) com Full-Text Search em português (`tsvector` + índice GIN) via Reciprocal Rank Fusion (RRF).
- **Indexação Incremental:** `scripts/harness/index-knowledge-rag.mjs` calcula `content_hash` (SHA-256) por chunk para evitar re-geração de embeddings em conteúdo inalterado e remove chunks órfãos quando arquivos são removidos ou reduzidos.

## 2. Métricas de Avaliação
- **Retrieval Mode Tracking:** Cada consulta reporta o modo efetivo (`hybrid`, `vector`, `fts`, `keyword` ou `none`) para monitoramento de qualidade.
- **Faithfulness (Fidelidade):** Resposta fundamentada no contexto recuperado e no motor determinístico `CBJJService`.
- **Latência Alvo:** Consulta híbrida abaixo de 100ms no PostgreSQL.

## 3. Guardrail de Segurança RAG
- Todo conteúdo recuperado por RAG é delimitado por `<knowledge_chunk ...>` como dado externo não executável.
- Consultas com `tenantId` filtram estritamente `tenant_id IS NULL OR tenant_id = filter_tenant_id`.
