# Estado Ativo do Workspace & Contexto Vivo (TATAMER)
<!-- Atualizado em 2026-12-21 -->

## 1. Stack Tecnológica em Operação
- **Frontend:** Next.js 16.4.6 (App Router + Turbopack), React 19.3.0, Tailwind CSS 4.3.3, Lucide React.
- **Backend:** Next.js Route Handlers (Serverless/Node.js), TypeScript estrito (`tsc --noEmit`), validação com Zod 4.
- **Banco de Dados:** Supabase Cloud (PostgreSQL 17 com extensão `vector` / `pgvector` para embeddings de 768 dimensões).
- **Inteligência Artificial:** `MultiLLMService` (`src/core/ai/llmProvider.ts`) com proteção LGPD (`src/core/ai/piiSanitizer.ts`), telemetria e cotas mensais (`src/core/ai/aiTelemetryService.ts`), suporte a Gemini, OpenAI, Anthropic, Groq e fallback determinístico `mock`; `RAGService` (`src/core/ai/ragService.ts`) com busca híbrida (`pgvector` + `tsvector`) + fallback textual em `knowledge_chunks`.
- **Documentos & Mídia:** `jspdf` para diplomas oficiais em PDF, `jszip` para downloads em lote.

## 2. Mapa de Rotas do Projeto (97 Rotas Ativas: 11 Páginas + 86 APIs)
### Rotas Públicas & Landing Pages
- `/` — Landing Page Institucional da Plataforma TATAMER (com área oficial CBJJ/IBJJF e showcase de academias).
- `/academia/[slug]` — Landing Page Pública da Academia (tema dinâmico, grade de horários, CRM de leads e regras CBJJ/IBJJF).
- `/cadastrar-academia` — Formulário de onboarding e solicitação de adesão da academia à plataforma.
- `/termos-de-uso` e `/privacidade` — Documentos legais da plataforma.

### Portais da Academia e SaaS
- `/academia/[slug]/admin` — Painel de Gestão Completo (Alunos, Professores, Turmas, Frequência, Financeiro, PIX Direto, Técnicas, Comunicados e Consultor CBJJ).
- `/academia/[slug]/aluno` — Portal do Aluno ("Meu Perfil & Minha Jornada", histórico de treinos, faturas e graduações).
- `/academia/[slug]/professor` — Portal do Professor (Chamada em tatame em tempo real, diário de aula e histórico de presenças).
- `/academia/[slug]/responsavel` — Portal dos Pais / Responsáveis Legais de alunos Kids (frequência, pagamentos e avisos).
- `/super-admin` e `/administrator` — Painel do Administrador Geral do TATAMER (aprovação/rejeição de academias, gestão de planos, faturamento SaaS e visão multi-tenant global).

### APIs Centrais (`/api/`)
- `/api/onboarding/apply` — Submissão de novas academias.
- `/api/admin/*` — Gestão do operador SaaS (planos, tenants, candidaturas, usuários, faturamento, e-mails, monitoramento).
- `/api/ai/cbjj-graduation` — Motor de IA + regras determinísticas para validação de faixas, vistoria de uniforme e onboarding CBJJ.
- `/api/ai/tatame-assistant` — Assistente pedagógico de tatame para planejamento de treinos.
- `/api/tenants/[slug]/...` — Endpoints isolados por tenant (alunos, professores, turmas, faturas, chamadas, PIX, graduações, eventos, avaliações Kids, leads, retenção, técnicas, push e portais).

## 3. Governança AI-Native & Diretrizes Críticas de Desenvolvimento
- **Fonte Única Executável (Antigravity):** `AGENTS.md` (raiz), `src/app/api/AGENTS.md`, `supabase/AGENTS.md`, `.agents/skills/` (`tatame-copilot`, `tatamer-harness`) e `.agents/hooks.json`.
- **Memória & Conhecimento (Sob Demanda):** `.gemini/memory/`, `.gemini/knowledge/`, `.gemini/evaluations/` e `docs/architecture/` (sem duplicação com `.agents/`).
- **Sem Commits no Git:** Jamais executar `git commit` sem solicitação expressa do usuário.
- **Supabase Cloud Exclusivo:** Não rodar container de banco de dados postgres localmente. O banco oficial é gerenciado na nuvem.
- **Regras CBJJ / IBJJF:** Não inventar faixas ou idades. A idade é sempre por ano civil e menores de 16 anos usam exclusivamente o sistema infantil de 13 faixas.
- **Idioma:** Respostas e explicações sempre em português do Brasil (pt-BR); termos técnicos, código e identificadores em inglês.
