---
name: tatamer-harness
description: Runbook oficial de Harness Engineering, RAG e Avaliação de IA do TATAMER. Use quando precisar validar quality gates, isolamento RLS multi-tenant, integridade do schema Supabase, indexação RAG ou benchmarks de avaliação de IA.
---

# TATAMER Harness Engineering & AI Evaluation

Execute os comandos abaixo a partir da raiz do repositório para validar alterações:

1. **Verificação estática e testes unitários:**
   - `npm run typecheck`
   - `npm run lint`
   - `npm test`
2. **Quality Gate Unificado (Harness):**
   - `npm run harness:gate`
3. **Auditoria de Banco e Isolamento Multi-Tenant (requer `.env.local` com Supabase acessível):**
   - `npm run harness:rls`
   - `npm run harness:schema`
4. **Indexação RAG e Avaliação de IA:**
   - `npm run harness:rag` (sincroniza `.gemini/knowledge/`, `docs/architecture/`, `supabase/migrations/` e serviços em `knowledge_chunks`)
   - `npm run harness:eval` (executa benchmarks reais contra `CBJJService`, `RAGService` e `MultiLLMService`)
5. **Build de Produção:**
   - `npm run build`
