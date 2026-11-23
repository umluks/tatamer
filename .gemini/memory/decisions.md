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
- **Decisão:** Utilização direta do Supabase Cloud gerenciado (`fightcore`), eliminando a necessidade de banco local em container Docker para desenvolvimento ou produção.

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

## ADR 008 — Governança do Ecossistema AI-Native no Diretório Oculto `.gemini/`
- **Data:** 2026-11-21
- **Decisão:** Centralizar todas as instruções, agentes, regras, memórias, workflows, conhecimento e avaliações de IA em `.gemini/`.
- **Motivo:** Manter a raiz do repositório limpa e profissional, evitando poluição de arquivos de suporte e garantindo descoberta nativa pelo Google Antigravity e Gemini.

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
