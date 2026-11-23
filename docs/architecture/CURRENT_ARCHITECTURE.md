# 🏗️ FIGHTCORE — CURRENT ARCHITECTURE
**Arquitetura Atual da Aplicação (Clean Architecture & Modular Monolith)**

---

## 1. Estilo Arquitetural
O FightCore adota o padrão **Modular Monolith com Clean Architecture** sobre o **Next.js 16+ App Router**. Essa abordagem foi escolhida intencionalmente para evitar a complexidade prematura de microsserviços, garantindo ao mesmo tempo alta coesão e baixo acoplamento entre os módulos.

---

## 2. Camadas da Aplicação

```
┌─────────────────────────────────────────────────────────────┐
│ 1. Camada de Apresentação (UI & Client Components)          │
│    - Landing Page Oficial (/)                               │
│    - Onboarding (/cadastrar-academia)                       │
│    - Super Admin Dashboard (/super-admin)                   │
│    - Portais de Tenant (/academia/[slug]/admin, aluno, etc) │
└──────────────────────────────┬──────────────────────────────┘
                               │ HTTP / Route Handlers
┌──────────────────────────────▼──────────────────────────────┐
│ 2. Camada de Transporte & Orquestração (App Router APIs)    │
│    - Validação de entrada via Zod Schemas                   │
│    - Extração e validação do contexto do Tenant             │
│    - Emissão de Respostas RESTful Padronizadas              │
└──────────────────────────────┬──────────────────────────────┘
                               │ Invocação de Serviços Puros
┌──────────────────────────────▼──────────────────────────────┐
│ 3. Camada de Domínio & Serviços de Negócio (Core Services)  │
│    - AcademyService (Onboarding & Provisionamento)          │
│    - StudentService (Atletas, Kids & Graduações)            │
│    - AttendanceService (Chamada em Tatame)                  │
│    - PaymentService (PIX EMV & Faturas)                     │
│    - DiplomaService (jsPDF & ZIP via JSZip)                 │
│    - MultiLLMService & RAGService (Inteligência Artificial) │
└──────────────────────────────┬──────────────────────────────┘
                               │ SQL & Row Level Security
┌──────────────────────────────▼──────────────────────────────┐
│ 4. Camada de Persistência & Dados (Supabase PostgreSQL 17)  │
│    - Row Level Security (RLS) nativo                        │
│    - Extensão pgvector para busca semântica de regras       │
│    - Índices O(log N) em tenant_id                          │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. Padrão de Isolamento Multi-Tenant
O isolamento é aplicado no ponto mais seguro da stack: o motor do banco de dados.
- O contexto de tenant é determinado a partir do usuário autenticado ou resolvido pelo slug validado pelo backend.
- A função PostgreSQL `current_tenant_id()` lê a variável de sessão `app.current_tenant_id` ou valida o token de autorização.
- Nenhuma query de tenant permite acesso cruzado entre academias.

---

## 4. Estrutura de Diretórios
- `src/app/`: Rotas, páginas e Server/Client Components.
- `src/app/api/`: Route Handlers REST para consumo interno e frontend.
- `src/core/services/`: Lógica de domínio pura independente de framework HTTP.
- `src/core/ai/`: Provedor Multi-LLM resiliente e serviço de RAG.
- `src/lib/`: Utilitários (Supabase SSR, gerador PIX EMV BACEN, authAdmin).
- `src/types/`: Interfaces e tipos TypeScript estritos do domínio.
- `supabase/migrations/`: Migrações versionadas em SQL puro.
- `.gemini/`: Workspace inteligente de agentes, regras, instruções e memórias.
- `docs/architecture/`: Documentação viva do sistema.
