# Arquitetura do Código-Fonte & Módulos da Plataforma TATAMER
<!-- Documento de Conhecimento RAG para Indexação e Recuperação Semântica -->

## 1. Organização dos Diretórios de Código
- `src/app/`: Next.js 16 App Router com 97 rotas (11 páginas e 86 Route Handlers de API).
  - `/`: Landing Page Institucional com showcase de academias e regras oficiais CBJJ/IBJJF.
  - `/academia/[slug]/`: Landing page individual de cada academia cliente com PWA e identidade visual própria.
  - `/academia/[slug]/admin`: Painel do Gestor da academia (alunos, professores, turmas, chamadas, financeiro, PIX e consultor CBJJ).
  - `/academia/[slug]/aluno`: Portal do Atleta ("Meu Perfil & Minha Jornada", graduações, treinos e faturas).
  - `/academia/[slug]/professor`: Portal do Professor para chamada mobile em tatame.
  - `/academia/[slug]/responsavel`: Portal dos Pais de alunos Kids para acompanhamento seguro.
  - `/super-admin`: Painel do Operador SaaS para homologação de candidaturas de novas academias.
  - `/cadastrar-academia`: Fluxo público de onboarding e escolha de plano.
- `src/core/services/`: Camada de serviços de domínio com regras de negócio puras:
  - `academyService.ts`: Gestão do ciclo de vida da academia (candidatura, aprovação, rejeição, listagem pública).
  - `studentService.ts`: Matrícula de atletas, validação etária CBJJ, responsáveis de menores e histórico.
  - `cbjjService.ts`: Motor oficial das normas CBJJ/IBJJF (ano civil, graduação, uniformes, carências e RAG).
- `src/core/ai/`: Infraestrutura de Inteligência Artificial:
  - `llmProvider.ts`: Abstração Multi-LLM (Gemini, OpenAI, Claude, Mock) com medição de custo e latência.
  - `ragService.ts`: Recuperação aumentada por geração conectada ao pgvector do Supabase.
- `src/components/`: Componentes reutilizáveis de interface:
  - `landing/IBJJFRulesSection.tsx`: Seção interativa em 5 abas com regulamento completo de artes marciais.
  - `landing/AcademiesShowcase.tsx`: Vitrine pública de academias clientes ativas.
  - `ui/TatamerLogo.tsx`: Identidade visual oficial da plataforma.
- `src/lib/supabase/`: Clientes do Supabase (Client-side, Server Component, Route Handlers e Admin Client com service_role).
