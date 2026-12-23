# 🥋 TATAMER — ROADMAP DE ENGENHARIA AI-NATIVE
**Evolução da Inteligência Artificial: Da Engenharia de Software ao Tatame**
<!-- Documento de Arquitetura Oficial — Alinhado com o Roadmap de 6 Fases -->

---

## 1. Visão Geral da Estratégia de IA
A inteligência artificial no **TATAMER** não é um adereço ou ferramenta isolada. Ela é uma camada estrutural dividida em duas grandes frentes:
1. **Engenharia de Software Assistida por IA (Harness & Multi-Agent):** Roster de agentes que sustentam o ciclo de vida do software, auditam isolamento de tenants (RLS), validam schemas e verificam quality gates antes do deploy.
2. **IA no Produto & Tatame Copilot:** Motor normativo e pedagógico que auxilia gestores, professores, atletas e responsáveis a seguirem as diretrizes oficiais das artes marciais (CBJJ / IBJJF) sem atritos.

---

## 2. O Roadmap de Implementação em 6 Fases

O ecossistema é construído de forma progressiva e sustentável, evitando complexidade prematura:

```
┌─────────────────────────────────┐
│ Fase 1: Workspace Inteligente   │ ──► Agentes, Diretrizes, Memória & Documentação
└────────────────┬────────────────┘
                 ▼
┌─────────────────────────────────┐
│ Fase 2: Harness Engineering     │ ──► Workflows, Validações, RLS, Quality Gates
└────────────────┬────────────────┘
                 ▼
┌─────────────────────────────────┐
│ Fase 3: RAG (pgvector Supabase) │ ──► Indexação de Código, Schemas, Migrations & Regras
└────────────────┬────────────────┘
                 ▼
┌─────────────────────────────────┐
│ Fase 4: Multi-LLM               │ ──► Abstração, Roteamento Inteligente & Custos
└────────────────┬────────────────┘
                 ▼
┌─────────────────────────────────┐
│ Fase 5: AI Evaluation           │ ──► Benchmarks de Fidelidade, Anti-Alucinação & RAG
└────────────────┬────────────────┘
                 ▼
┌─────────────────────────────────┐
│ Fase 6: Fine-Tuning & Produto   │ ──► Especialização orientada a dados reais de tatame
└─────────────────────────────────┘
```

---

### 📌 FASE 1 — Workspace Inteligente (Prioridade Máxima — Concluída ✅)
- **Objetivo:** Estabelecer a fundação do ambiente de engenharia AI-Native no Google Antigravity e `.gemini/`.
- **Entregáveis Implementados:**
  - `.agents/rules/` e `.agents/skills/`: Regras e skills nativas descobertas automaticamente pelo Google Antigravity.
  - `AGENTS.md`: Roster de 8 agentes especializados (`@tatame-copilot`, `@saas-architect`, `@finance-auditor`, `@frontend-engineer`, `@qa-harness-engineer`, `@ai-rag-engineer`, `@devops-engineer`, `@product-owner`).
  - `.gemini/memory/decisions.md`: Registro de Decisões de Arquitetura (ADRs 001 a 009).
  - `.gemini/memory/active-context.md`: Contexto vivo e mapa real de rotas (11 páginas + 86 APIs).
  - `.gemini/instructions/`: Diretrizes para frontend, backend, segurança, testes e DevOps.
  - `docs/architecture/`: Documentação viva do sistema, integrações, schema e modelo de segurança.

---

### 📌 FASE 2 — Harness Engineering (Implementada & Ativa ✅)
- **Objetivo:** Criar redes de contenção, validações automáticas, testes de isolamento e aprovações.
- **Entregáveis Implementados:**
  - `scripts/harness/validate-rls-isolation.ts`: Teste automatizado que valida o bloqueio de leitura/escrita anônima por `tenant_id`.
  - `scripts/harness/validate-schema.ts`: Auditoria de consistência das tabelas relacionais no Supabase.
  - `scripts/harness/run-quality-gate.mjs`: Pipeline unificado de execução de harness (typecheck, testes, hardening, regras CBJJ e AI Eval) retornando Exit Code 0/1.
  - Comandos no `package.json`: `npm run harness:gate`, `npm run harness:rls`, `npm run harness:schema`, `npm run harness:rag`, `npm run harness:eval`.
  - `.gemini/workflows/`: Workflows para novas funcionalidades, correção de bugs, revisão de segurança e migrações.

---

### 📌 FASE 3 — RAG (Retrieval-Augmented Generation) (Implementada & Ativa ✅)
- **Objetivo:** Indexar semanticamente o código-fonte, migrations, regras de negócio e regulamentos oficiais de luta no pgvector do Supabase.
- **Entregáveis Implementados:**
  - Base de Conhecimento (`.gemini/knowledge/`):
    - `cbjj-graduation-system.md`: Carências, idades mínimas por ano civil e faixas infantis.
    - `cbjj-uniform-rules.md`: Cores homologadas (Branco/Azul/Preto) e regras No-Gi.
    - `cbjj-combat-rules.md`: Pontuação oficial (4/3/2 pts), tempos de luta e faltas graves.
    - `codebase-architecture.md`: Estrutura de rotas, componentes e serviços.
    - `database-schema-migrations.md`: Esquema relacional e políticas RLS.
    - `business-rules-multitenant.md`: Planos de assinatura e regras de negócio.
  - `scripts/harness/index-knowledge-rag.mjs`: Script de indexação com UUIDs determinísticos, chunking por seções e embeddings 768d na tabela `knowledge_chunks`.
  - `src/core/ai/ragService.ts`: Serviço de busca híbrida com injeção semântica em prompts.

---

### 📌 FASE 4 — Multi-LLM (Implementada & Ativa ✅)
- **Objetivo:** Abstrair provedores de IA, rotear requisições conforme complexidade e otimizar custos operacionais.
- **Entregáveis Implementados:**
  - `src/core/ai/llmProvider.ts`:
    - Suporte a Google Gemini (`gemini-2.5-flash`, `gemini-2.5-pro`), OpenAI (`gpt-4o-mini`, `gpt-4o`), Anthropic Claude, Groq e Mock offline.
    - Roteamento por camadas (`tier: "fast" | "balanced" | "reasoning"`).
    - Métricas em tempo real: tempo de resposta (latência em ms), contagem de tokens e custo estimado em USD por chamada.
    - Fallback resiliente: se a API externa oscilar, o sistema recorre ao motor local determinístico sem interromper a experiência do usuário.

---

### 📌 FASE 5 — AI Evaluation (Implementada & Ativa ✅)
- **Objetivo:** Avaliar a qualidade das respostas dos agentes, precisão técnica das regras e confiabilidade do RAG.
- **Entregáveis Implementados:**
  - `scripts/harness/eval-ai-agent.ts` e `scripts/harness/eval-ai-agent.mjs`: Bateria automatizada de testes reais que avalia:
    - Fidelidade ao contexto da CBJJ/IBJJF (sem alucinações).
    - Recusa mandatória de faixas irregulares para Kids (< 16 anos).
    - Regras estritas de uniformes (cores válidas e proibição de bolsos no No-Gi).
    - Isolamento de tenant em respostas textuais.
  - `.gemini/evaluations/agent-evaluation.md` e `rag-evaluation.md`: Métricas de avaliação contínua.

---

### 📌 FASE 6 — Fine-Tuning e IA no Produto (IA no Produto Ativa ✅ | Fine-Tuning Aguardando Dados 🔮)
- **Entregáveis Implementados no Produto (Fases 2–6):**
  - **Workspace & Hooks (Fase 1):** `AGENTS.md` raiz e sub-escopos (`src/app/api/AGENTS.md`, `supabase/AGENTS.md`), `.agents/hooks.json` e verificador de drift documental.
  - **Harness & Validação (Fase 2):** `src/lib/validation.ts` (`parseRequestBody` com Zod), auditoria estática de RBAC/Zod no `run-quality-gate.mjs` e validação cross-tenant RLS (Tenant A vs. Tenant B) no `validate-rls-isolation.ts`.
  - **RAG Híbrido & Incremental (Fase 3):** `match_knowledge_chunks_hybrid` (`pgvector` + `tsvector` RRF), `content_hash` incremental e limpeza de chunks órfãos no `index-knowledge-rag.mjs`.
  - **Multi-LLM, LGPD & Cotas (Fase 4):** `piiSanitizer.ts`, `ai_usage_logs`, `AIUsageService` (cotas por plano) e `AI_PRIMARY_PROVIDER`.
  - **AI Evaluation (Fase 5):** `scripts/harness/eval-dataset.json` + `eval-ai-agent.ts` cobrindo regras multi-modalidades, prompt injection, LGPD e distinção `mock` vs. `live`.
  - **IA no Produto (Fase 6):** Tatame Copilot conectado ao currículo interno (`techniques`) do próprio tenant (`/api/ai/tatame-assistant`) e geração de rascunhos de retenção em `RetentionService.generateAIRetentionDraft`.
- **Critérios de Ativação para Fine-Tuning (Mantido para o Futuro):**
  - Acúmulo de ao menos 1.000 interações reais de professores em tatame validadas com feedback positivo.
  - Constatação empírica de insuficiência do RAG híbrido + Prompt Engineering.
