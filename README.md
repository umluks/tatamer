# TATAMER — Plataforma SaaS Multi-Tenant para Academias de Artes Marciais

O **TATAMER** é uma plataforma SaaS B2B Multi-Tenant construída em **Next.js 16 (App Router + Turbopack)**, **React 19**, **Tailwind CSS 4**, **TypeScript** e **Supabase Cloud (PostgreSQL 17 + `pgvector`)**, projetada para gestão completa de dojos e centros de treinamento (Jiu-Jitsu, Judô, Muay Thai, Boxe, Karatê, MMA e demais modalidades).

## Pilares Principais

- **Isolamento Multi-Tenant:** PostgreSQL Row Level Security (RLS) via `public.current_tenant_id()`, helper transacional `withTenantDb` (`src/lib/db.ts`) e RBAC no servidor (`src/lib/rbac.ts`).
- **Conformidade Federativa (CBJJ / IBJJF):** Motor determinístico `CBJJService` (`src/core/services/cbjjService.ts`) com cálculo de idade por ano civil, barreira etária infantil (< 16 anos), validação de uniformes e categorias de peso.
- **Financeiro com PIX Direto:** Geração local de payload EMV BR Code BACEN com CRC-16 (`src/lib/pix.ts`), sem taxas de gateway intermediário.
- **Documentos em Lote:** Emissão de certificados em PDF via `jspdf` e empacotamento `.zip` via `jszip` (`src/core/services/diplomaService.ts`).
- **IA & RAG no Produto:** `MultiLLMService` (`src/core/ai/llmProvider.ts`) com fallback determinístico offline + `RAGService` (`src/core/ai/ragService.ts`) sobre `knowledge_chunks` (`pgvector` 768d).

## Estrutura do Projeto

- `src/app/`: 11 páginas e 86 Route Handlers de API (`/`, `/cadastrar-academia`, `/administrator`, `/academia/[slug]`, `/api/...`).
- `src/core/services/`: Regras de negócio e domínio desacopladas de HTTP.
- `src/core/ai/`: Abstração Multi-LLM e consulta semântica RAG.
- `src/lib/`: Banco (`db.ts`, `supabase/`), autenticação HMAC/scrypt (`authAdmin.ts`), RBAC (`rbac.ts`), PIX (`pix.ts`), sanitização (`sanitize.ts`) e rate limiting (`rateLimit.ts`).
- `supabase/migrations/`: Migrações SQL idempotentes versionadas.
- `docs/`: Documentação arquitetural (`docs/architecture/`), dicionário de dados (`docs/dicionario_banco_dados.md`) e deploy (`docs/deploy/`).
- `AGENTS.md`, `src/app/api/AGENTS.md`, `supabase/AGENTS.md`, `.agents/` e `.gemini/`: Governança AI-Native isolada deste workspace.

## Configuração Local

1. Copie `.env.example` para `.env.local` e configure as variáveis do Supabase Cloud e `JWT_SECRET` (mínimo 16 caracteres). As chaves de IA (`GEMINI_API_KEY`, etc.) são opcionais; sem elas o sistema utiliza o fallback determinístico local.
2. Instale as dependências:
   ```bash
   npm install
   ```
3. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```

> **Nota:** O banco oficial é o Supabase Cloud. Não é necessário subir container PostgreSQL local.

## Scripts de Validação e Harness

```bash
npm run typecheck            # Verificação estática TypeScript (tsc --noEmit)
npm run lint                 # ESLint
npm test                     # Testes unitários e de domínio (scripts/tests/tatamer-core.test.mjs)
npm run harness:gate         # Quality gate completo (inclui typecheck, npm test e harness:eval)
npm run harness:gate -- --fast  # Verificações rápidas de ambiente, governança, hardening e CBJJ
npm run harness:rls          # Auditoria RLS no Supabase (requer .env.local configurado)
npm run harness:schema       # Integridade das tabelas críticas no Supabase
npm run harness:rag -- --dry-run  # Simulação de chunking RAG local
npm run harness:eval         # Benchmark de IA, RAG e regras determinísticas CBJJ
npm run build                # Build de produção Next.js
```
