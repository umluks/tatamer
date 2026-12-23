# Registro Histórico de Decisões de Arquitetura (ADRs)

## ADR 001 — Modelo de Cobrança Interna: PIX Direto sem Gateway
- **Data:** 2026-11-21
- **Decisão:** Não integrar gateways bancários de terceiros (como Asaas ou Stripe) na fase inicial.
- **Motivo:** Reduzir custo operacional e taxas para os donos de academias. A academia cadastra sua Chave PIX e o sistema gera o payload EMV BR Code oficial do Banco Central com valor exato preenchido. O administrador realiza a baixa manual em 1 clique.

## ADR 002 — Motor de Documentos: Geração Local no Cliente/Servidor
- **Data:** 2026-11-21
- **Decisão:** Uso de `jspdf` para geração de certificados/diplomas e `jszip` para download coletivo de graduações em lote.
- **Motivo:** Não onerar a CPU do banco de dados e evitar dependências de microsserviços externos de renderização de PDF.

## ADR 003 — Multi-Tenancy Baseado em RLS no PostgreSQL
- **Data:** 2026-11-21
- **Decisão:** Banco único compartilhado com isolamento por linha (RLS) via `tenant_id`.
- **Motivo:** Otimização máxima de custos, simplicidade em backups e escalabilidade horizontal eficiente sem a complexidade de gerenciar centenas de bancos separados.

## ADR 004 — Banco Oficial no Supabase Cloud (PostgreSQL 17 + pgvector)
- **Data:** 2026-11-21
- **Decisão:** Utilização direta do Supabase Cloud gerenciado (`tatamer`), eliminando a necessidade de banco local em container Docker para desenvolvimento ou produção.

## ADR 005 — Ingestão Normativa Oficial CBJJ / IBJJF
- **Data:** 2026-11-21
- **Decisão:** Adotar como fonte de verdade para regras de artes marciais os portais oficiais da Confederação Brasileira de Jiu-Jitsu e Federação Internacional:
  1. Sistema de Graduação: `https://cbjj.com.br/graduation-system`
  2. Livro de Regras e Vídeos: `https://cbjj.com.br/books-videos`
  3. Regulamento de Uniformes: `https://cbjj.com.br/uniform`
- **Motivo:** Garantir respaldo federativo oficial para dojos, evitando invenções de regras e conferindo credibilidade aos certificados emitidos.

## ADR 006 — Integração dos LLMs no Cadastro de Alunos Kids e Adultos
- **Data:** 2026-11-21
- **Decisão:** Integrar o motor de IA e as tabelas oficiais da CBJJ na tela de matrícula de alunos, calculando a idade civil (`Ano Vigente - Ano de Nascimento`), barrando faixas adultas para menores de 16 anos e gerando pareceres de boas-vindas com IA.
- **Motivo:** Prevenir erros regulamentares cometidos por recepcionistas ou administradores e fornecer orientação imediata sobre uniformes e segurança infantil para pais e professores.

## ADR 007 — Área de Regras Oficiais CBJJ / IBJJF em Todas as Landing Pages
- **Data:** 2026-11-21
- **Decisão:** Inserir o componente `IBJJFRulesSection` na landing page principal (`/`) e na landing page de cada academia (`/academia/[slug]`).
- **Motivo:** Proporcionar transparência para visitantes, pais e alunos sobre o sistema de graduação, tabela de pesos, tempos de luta, uniformes homologados e faltas que causam desclassificação.

## ADR 008 — Governança do Ecossistema AI-Native (`.agents/` + `.gemini/`)
- **Data:** 2026-11-21 (revisada em 2026-12-21)
- **Decisão:** Separar a governança em duas camadas complementares sem duplicação de conteúdo:
  1. **Camada Executável Nativa Antigravity:** `AGENTS.md` (raiz e subdiretórios `src/app/api/`, `supabase/`), `.agents/skills/` e `.agents/hooks.json`.
  2. **Camada de Referência, Memória & Base RAG:** `.gemini/memory/`, `.gemini/knowledge/`, `.gemini/evaluations/`, `.gemini/workflows/` e `docs/architecture/`.
- **Motivo:** A descoberta nativa de workspace do Google Antigravity lê `AGENTS.md`/`GEMINI.md` e `.agents/`, não lendo `.gemini/` do workspace automaticamente. A separação mantém as instruções carregadas enxutas e evita regras conflitantes.

## ADR 009 — Implementação do Roadmap AI-Native em 6 Fases Estruturadas
- **Data:** 2026-11-22
- **Decisão:** Adotar um roadmap progressivo e não-simultâneo de 6 fases:
  1. Workspace Inteligente (Configuração, Agentes, Memória e Documentação)
  2. Harness Engineering (Workflows, Validações, RLS, Quality Gates)
  3. RAG (Indexação de Código, Schemas, Migrations e Regras no pgvector)
  4. Multi-LLM (Abstração de Gemini, OpenAI, Claude, Roteamento e Otimização de Custos)
  5. AI Evaluation (Benchmarks de Qualidade, Fidelidade e RAG)
  6. Fine-Tuning e IA no Produto (Evolução orientada a casos reais)
- **Motivo:** Garantir sustentabilidade, controle de custos, segurança jurídica e qualidade antes de qualquer tentativa de fine-tuning precoce.

## ADR 010 — Consolidação de Workspace Inteligente, Isolamento e Hooks (Fase 1)
- **Data:** 2026-12-21
- **Decisão:** Consolidar a fonte única de governança em `AGENTS.md` (raiz e sub-escopos), eliminar duplicação da skill `tatame-copilot` e da regra `multi-tenant.md`, implantar `.agents/hooks.json` para bloqueio de operações destrutivas e adicionar verificação de drift documental no `run-quality-gate.mjs`.
- **Motivo:** Prevenir perda de contexto entre sessões, impedir alterações fora do escopo autorizado e manter a documentação sincronizada com o código e as migrations reais.

## ADR 011 — Endurecimento de Harness, RAG Híbrido, LGPD Guard & Telemetria (Fases 2–6)
- **Data:** 2026-12-21
- **Decisão:**
  1. Padronizar validação Zod com `parseRequestBody` (`src/lib/validation.ts`) nas rotas críticas e adicionar auditoria estática RBAC + teste cross-tenant RLS (`Tenant A -> Tenant B`) no Harness.
  2. Evoluir `RAGService` e `knowledge_chunks` para busca híbrida (`pgvector` + `tsvector` RRF via `match_knowledge_chunks_hybrid`) e indexação incremental por `content_hash`.
  3. Proteger dados pessoais com `piiSanitizer.ts` (LGPD), registrar consumo/custo por tenant em `ai_usage_logs` (`AIUsageService`) com cotas mensais por plano, e expandir a suíte `eval-ai-agent.ts` + `eval-dataset.json`.
  4. Conectar o Tatame Copilot ao currículo interno (`techniques`) do próprio tenant e habilitar rascunho de retenção assistido por IA, mantendo **Fine-tuning** explicitamente adiado até atingir >= 1.000 interações curadas.
- **Motivo:** Maximizar segurança, previsibilidade, precisão normativa e controle econômico sem dependências ou custos de infraestrutura externa.
