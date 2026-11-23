# 🥋 FIGHTCORE — ROADMAP DE ENGENHARIA AI-NATIVE
**Evolução da Inteligência Artificial: Da Engenharia de Software ao Tatame**
<!-- Documento de Arquitetura Oficial — Alinhado com o Roadmap de 6 Fases -->

---

## 1. Visão Geral da Estratégia de IA
A inteligência artificial no **FightCore** não é um adereço ou ferramenta isolada. Ela é uma camada estrutural dividida em duas grandes frentes:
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
  - `AGENTS.md`: Roster de 8 agentes especializados (`@tatame-copilot`, `@saas-architect`, `@finance-auditor`, `@frontend-engineer`, `@qa-harness-engineer`, `@ai-rag-engineer`, `@devops-engineer`, `@product-owner`).
  - `.gemini/memory/decisions.md`: Registro de Decisões de Arquitetura (ADRs 001 a 009).
  - `.gemini/memory/active-context.md`: Contexto vivo, rotas ativas (41 rotas) e restrições.
  - `.gemini/instructions/`: Diretrizes para frontend, backend, segurança, testes e DevOps.
  - `docs/architecture/`: Documentação viva do sistema, integrações, schema e modelo de segurança.

---

### 📌 FASE 2 — Harness Engineering (Implementada & Ativa ✅)
- **Objetivo:** Criar redes de contenção, validações automáticas, testes de isolamento e aprovações.
- **Entregáveis Implementados:**
  - `scripts/harness/validate-rls-isolation.ts`: Teste automatizado que simula acessos cruzados e atesta a blindagem de dados por `tenant_id`.
  - `scripts/harness/validate-schema.ts`: Auditoria de consistência das tabelas relacionais no Supabase.
  - `scripts/harness/run-quality-gate.ts`: Pipeline unificado de execução de harness retornando Exit Code 0/1.
  - Comandos no `package.json`: `npm run harness:gate`, `npm run harness:rls`, `npm run harness:eval`.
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
  - `scripts/harness/index-knowledge-rag.ts`: Script de indexação e sincronização contínua na tabela `knowledge_chunks`.
  - `src/core/ai/ragService.ts`: Serviço de busca híbrida com injeção semântica em prompts.

---

### 📌 FASE 4 — Multi-LLM (Implementada & Ativa ✅)
- **Objetivo:** Abstrair provedores de IA, rotear requisições conforme complexidade e otimizar custos operacionais.
- **Entregáveis Implementados:**
  - `src/core/ai/llmProvider.ts`:
    - Suporte a Google Gemini (`gemini-2.5-flash`, `gemini-1.5-pro`), OpenAI (`gpt-4o`, `gpt-4o-mini`), Claude e Mock offline.
    - Roteamento por camadas (`tier: "fast" | "reasoning" | "balanced"`).
    - Métricas em tempo real: tempo de resposta (latência em ms), contagem de tokens e custo estimado em USD por chamada.
    - Fallback resiliente: se a API externa oscilar, o sistema recorre ao motor local determinístico sem interromper a experiência do usuário.

---

### 📌 FASE 5 — AI Evaluation (Implementada & Ativa ✅)
- **Objetivo:** Avaliar a qualidade das respostas dos agentes, precisão técnica das regras e confiabilidade do RAG.
- **Entregáveis Implementados:**
  - `scripts/harness/eval-ai-agent.ts`: Bateria automatizada de testes que avalia:
    - Fidelidade ao contexto da CBJJ/IBJJF (sem alucinações).
    - Recusa mandatória de faixas irregulares para Kids (< 16 anos).
    - Regras estritas de uniformes (cores válidas e proibição de bolsos no No-Gi).
    - Isolamento de tenant em respostas textuais.
  - `.gemini/evaluations/agent-evaluation.md` e `rag-evaluation.md`: Métricas de avaliação contínua.

---

### 📌 FASE 6 — Fine-Tuning e IA no Produto (Evolução Futura Orientada a Dados 🔮)
- **Objetivo:** Aplicar fine-tuning apenas quando houver dados reais de uso suficientes e benefícios mensuráveis que superem o RAG.
- **Critérios de Ativação:**
  - Acúmulo de ao menos 1.000 interações reais de professores em tatame validadas com feedback positivo.
  - Identificação de padrões pedagógicos específicos por estilo de academia que justifiquem especialização de pesos.
- **Casos de Uso no Produto:**
  - Assistente Tatame Copilot integrado ao aplicativo móvel/PWA do professor para montagem dinâmica de aulas.
  - Alerta preditivo de risco de lesão e fadiga baseado em histórico de chamadas.
  - Sugestão automática de aptidão para graduação com base no plano pedagógico da academia.
