# Estado Ativo do Workspace & Contexto Vivo (FightCore)
<!-- Atualizado em 2026-11-22 -->

## 1. Stack Tecnológica em Operação
- **Frontend:** Next.js 16.4.6 (App Router + Turbopack), React 19, Tailwind CSS 3.4, Lucide React.
- **Backend:** Next.js Route Handlers (Serverless/Edge compatible), TypeScript estrito.
- **Banco de Dados:** Supabase Cloud (PostgreSQL 17 com extensão `vector` para embeddings).
- **Inteligência Artificial:** MultiLLMService (Gemini, OpenAI, Mock), RAGService com busca semântica em `knowledge_chunks`.
- **Documentos & Mídia:** `jspdf` para diplomas oficiais em PDF, `jszip` para downloads em lote.

## 2. Mapa de Rotas do Projeto (41 Rotas Ativas)
### Rotas Públicas & Landing Pages
- `/` — Landing Page Institucional da Plataforma FightCore (com área oficial CBJJ/IBJJF e showcase de academias).
- `/academia/[slug]` — Landing Page Pública da Academia (com tema dinâmico, grade de horários, CRM de leads e regras CBJJ/IBJJF).
- `/cadastrar-academia` — Formulário de onboarding e solicitação de adesão da academia à plataforma.

### Portais da Academia
- `/academia/[slug]/admin` — Painel de Gestão Completo (Alunos, Professores, Turmas, Frequência, Financeiro, PIX Direto, Técnicas, Comunicados e Consultor CBJJ).
- `/academia/[slug]/aluno` — Portal do Aluno ("Meu Perfil & Minha Jornada", histórico de treinos, faturas e graduações).
- `/academia/[slug]/professor` — Portal do Professor (Chamada em tatame em tempo real, diário de aula e histórico de presenças).
- `/academia/[slug]/responsavel` — Portal dos Pais / Responsáveis Legais de alunos Kids (frequência, pagamentos e avisos).

### Governança & Super Admin
- `/super-admin` — Painel do Administrador Geral do FightCore (aprovação/rejeição de academias, gestão de planos e visão multi-tenant global).

### APIs Centrais (`/api/`)
- `/api/onboarding/apply` — Submissão de novas academias.
- `/api/admin/applications` — Listagem, aprovação e rejeição de solicitações.
- `/api/ai/cbjj-graduation` — Motor de IA para validação de faixas, vistoria de kimono/uniforme e pareceres de alunos Kids/Adultos.
- `/api/ai/tatame-assistant` — Assistente pedagógico de tatame para planejamento de treinos.
- `/api/tenants/[slug]/...` — Endpoints isolados por tenant (alunos, professores, turmas, faturas, chamadas, PIX, graduações, leads).

## 3. Diretrizes Críticas de Desenvolvimento
- **Sem Commits no Git:** Jamais executar `git commit` sem solicitação expressa do usuário.
- **Supabase Cloud Exclusivo:** Não rodar container de banco de dados postgres localmente. O banco oficial é gerenciado na nuvem.
- **Regras CBJJ / IBJJF:** Não inventar faixas ou idades. A idade é sempre por ano civil e menores de 16 anos usam exclusivamente o sistema infantil de 13 faixas.
- **Idioma:** Respostas e explicações sempre em português do Brasil (pt-BR); termos técnicos, código e identificadores em inglês.
