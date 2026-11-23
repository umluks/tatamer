# 🥋 FIGHTCORE — SaaS Multi-Tenant para Academias de Artes Marciais

> **The Core of Every Fight Academy.**  
> Plataforma SaaS B2B completa para gestão pedagógica, operacional, regulatória e financeira de academias e dojos de artes marciais (Jiu-Jitsu, Judô, Muay Thai, Boxe, Karatê, MMA, Taekwondo, Wrestling e No-Gi).

---

## 🌟 Visão Geral

O **FightCore** transforma a gestão de artes marciais oferecendo a cada academia cliente um ecossistema digital próprio e isolado, landing page pública customizada, conformidade com federações desportivas oficiais, PWA instalável, portais dedicados (Administrador, Professor, Aluno e Responsável de Menor) e controle de tatame em tempo real.

### Principais Funcionalidades

- **Multi-Tenant Nativo com RLS:** Isolamento estrito de dados no PostgreSQL/Supabase por `tenant_id`. Nenhuma academia tem visibilidade sobre dados de outra.
- **Tatame Core:** Gestão de atletas (adultos e Kids vinculados a responsáveis legais), chamada de presença mobile-first no tatame, turmas com múltiplos horários e professores responsáveis.
- **Regulamento Oficial Multimodalidades (9 Modalidades):**
  - **Jiu-Jitsu Brasileiro (CBJJ / IBJJF):** Ano civil, faixas infantis (13 faixas) e adultas, pontuação oficial, regulamento estrito de kimonos (Branco, Azul Royal e Preto).
  - **Judô (CBJ / IJF):** Sistema Kodokan, judogis regulamentares, pontuação (Ippon, Waza-ari) e Golden Score.
  - **Boxe Olímpico & Profissional (CBBoxe / IBA):** Categorias de peso, rounds de combate e regras de luvas/bandagens.
  - **Muay Thai (CBKB / WMC):** Graduação por Prajied, vestimenta tradicional e regras de cotoveladas/clinch.
  - **Karatê (CBK / WKF):** Sistema de Kyu/Dan, Karategis homologados e critérios de Ippon/Waza-ari/Yuko.
  - **MMA (CABMMA / Unified Rules of MMA):** Divisões de peso clássicas, luvas de 4oz e faltas desclassificatórias.
  - **Taekwondo (CBTKD / World Taekwondo):** Gubs e Dans, Dobok oficial e protetores eletrônicos.
  - **Wrestling / Luta Olímpica (CBW / UWW):** Estilos Livre e Greco-Romana, malhas de combate e pontuação.
  - **No-Gi / Submission (ADCC / IBJJF No-Gi):** Rashguards regulamentares e categorias sem quimono.
- **Calculadora Interativa de Categorias Oficiais:**
  - Determinação em tempo real de categoria oficial por modalidade com base em peso, idade civil e gênero.
  - Cálculo de limite de peso, margem/excedente de pesagem e tempo regulamentar de combate.
  - Exibição contextual nas landing pages: a academia apresenta apenas as modalidades que oferece em sua grade.
- **Landing Pages Dinâmicas por Academia (`/academia/[slug]`):**
  - Identidade visual dinâmica (paleta de cores primária e secundária, logotipo oficial e slogan).
  - Seção institucional com história, valores e metodologia do dojô.
  - Bloco de **Localização & Mapa**: endereço completo, rotas diretas para Google Maps e Waze, botão de cópia de endereço com feedback visual e mapa interativo embutido.
  - Grade semanal de horários por turma e faixa etária.
  - CRM integrado de agendamento de aulas experimentais com redirecionamento contextual para WhatsApp.
  - Botão flutuante "Chame no Tatame" para atendimento comercial instantâneo.
- **Conformidade Legal & LGPD:**
  - Páginas públicas dedicadas para **Termos de Uso** (`/termos-de-uso`) e **Privacidade / LGPD** (`/privacidade`).
  - Modal interativo legal (`TermsAndPrivacyModal`) disponível em todas as landing pages de clientes.
- **Diplomas em PDF & Lote ZIP:** Emissão individual com chancela do mestre ou exportação em lote de todos os diplomas da cerimônia compactados em `.zip` (`jspdf` + `jszip`).
- **Financeiro com PIX Direto (BACEN EMV):** Cobrança de mensalidades diretamente na chave PIX da academia (QR Code oficial e Copia e Cola) sem taxas de gateway e com conciliação manual simplificada.
- **Painel Super Admin com Gestão de Administradores:**
  - Visão geral de métricas globais, faturamento estimado e aprovação de academias em 1 clique.
  - Edição de perfil do administrador com suporte a upload de foto/avatar personalizado.
  - Navegação intuitiva com logo unificada direcionando à Home (`/`).

---

## 🤖 Ecossistema de Engenharia AI-Native (Governança .gemini/)

O FightCore foi arquitetado sob o paradigma de Engenharia de Software Assistida por IA, centralizado no diretório `.gemini/` e governado pelo Google Antigravity:

```
[Fase 1: Workspace Inteligente] ──► [Fase 2: Harness Engineering] ──► [Fase 3: RAG (pgvector)]
                                                                               │
[Fase 6: Fine-Tuning & Produto] ◄── [Fase 5: AI Evaluation]       ◄── [Fase 4: Multi-LLM]
```

### 1. Fase 1 — Workspace Inteligente & Roster de Agentes
- Roster com 8 agentes especialistas registrado em `AGENTS.md`:
  - `@tatame-copilot`: Especialista em normas CBJJ, IBJJF, CBJ, CBKB e metodologia marcial.
  - `@saas-architect`: Modelagem relacional, isolamento RLS e segurança multi-tenant.
  - `@finance-auditor`: Fluxo de caixa de dojos, faturas PIX e combate à inadimplência.
  - `@frontend-engineer`: Next.js 16 App Router, Tailwind CSS e PWA mobile-first.
  - `@qa-harness-engineer`: Automação de testes, Quality Gates e verificação de contratos.
  - `@ai-rag-engineer`: RAG, embeddings e indexação vetorial no pgvector.
  - `@devops-engineer`: Docker, Docker Compose, variáveis seguras e observabilidade.
  - `@product-owner`: Métricas SaaS B2B, retenção de atletas e jornada dos dojos.
- Memória arquitetural em `.gemini/memory/decisions.md` (ADRs) e `.gemini/memory/active-context.md`.

### 2. Fase 2 — Harness Engineering & Quality Gate
- Validação contínua da integridade do software via scripts dedicados:
  - `npm run harness:gate` — Quality Gate com 7 testes automatizados (ambiente Supabase, governança, idade civil, barreiras Kids vs Adulto, uniformes e seções esportivas).
  - `npm run harness:eval` — Avaliação de alucinação e fidelidade técnica dos modelos.
  - `npm run harness:rag` — Sincronização da base vetorial marcial.

### 3. Fase 3 — RAG (pgvector)
- Base de conhecimento vetorial indexada na tabela `knowledge_chunks` do Supabase Cloud.
- Recuperação semântica de regras desportivas, esquemas de dados e boas práticas de gestão.

### 4. Fase 4 — Multi-LLM Provider
- Abstração resiliente em `src/core/ai/llmProvider.ts`:
  - Suporte a Google Gemini (`gemini-2.5-flash`, `gemini-1.5-pro`), OpenAI (`gpt-4o`, `gpt-4o-mini`), Claude e Mock local.
  - Roteamento inteligente por perfil de complexidade e controle de custos em USD.

---

## 🚀 Arquitetura e Stack Tecnológica

| Camada | Tecnologia |
|---|---|
| **Framework Fullstack** | React 19 + Next.js 16.4.6 (App Router com Turbopack) |
| **Estilização** | Tailwind CSS v4 com variáveis dinâmicas de tema por tenant |
| **Banco de Dados** | Supabase Cloud PostgreSQL 17 com Row Level Security (RLS) nativo |
| **Busca Vetorial (RAG)** | pgvector 0.8.2 indexado na tabela `knowledge_chunks` |
| **Multi-LLM Provider** | Google Gemini 2.5 Flash / OpenAI GPT-4o / Claude / Mock Local |
| **Documentos & Arquivos** | `jspdf` para certificados vetoriais e `jszip` para download em lote |
| **Deploy & Containers** | Docker Multi-Stage Standalone + Docker Compose |

---

## 🐳 Executando com Docker Compose

Suba a aplicação com um único comando:

```bash
docker compose up --build -d
```

Serviços iniciados:
- **`fightcore-app`**: Aplicação Next.js na porta `http://localhost:3000`, conectada diretamente ao Supabase Cloud.

Comandos úteis:
```bash
# Visualizar logs em tempo real
docker compose logs -f fightcore-app

# Encerrar containers
docker compose down
```

---

## 💻 Desenvolvimento Local & Harness

### 1. Instalação das dependências
```bash
npm install
```

### 2. Executando o Quality Gate do Harness
Valida contratos, integridade de regras esportivas e governança:
```bash
npm run harness:gate
```

Executando a suite de AI Evaluation:
```bash
npm run harness:eval
```

### 3. Executando o servidor de desenvolvimento
```bash
npm run dev
```
Acesse `http://localhost:3000`.

### 4. Compilação para Produção
```bash
npm run build
```

---

## 🧭 Mapa de Rotas e Portais

### Páginas Públicas & Institucionais
- `/`: Landing page oficial do FightCore (vitrine de academias e central de regras multimodalidades).
- `/cadastrar-academia`: Fluxo de cadastro e onboarding de novos dojos com geração de PIX do plano.
- `/termos-de-uso`: Termos gerais de uso da plataforma SaaS FightCore.
- `/privacidade`: Política de Privacidade e Tratamento de Dados Pessoais (LGPD).

### Painel Super Admin
- `/super-admin`: Painel do Administrador Geral da plataforma (gestão de academias, planos, administradores com avatar e métricas globais).

### Ecossistema da Academia (`/academia/[slug]`)
- `/academia/[slug]`: Landing page pública personalizada (cores, logo, biografia, mapa interativo, grade e regras das modalidades da academia).
- `/academia/[slug]/admin`: Painel de Gestão da Academia (Atletas, Professores, Turmas, Frequência, Faturas PIX, CRM de Leads, Técnicas e Graduações).
- `/academia/[slug]/professor`: Portal do Professor (chamada ágil mobile-first no tatame e consulta de turmas).
- `/academia/[slug]/aluno`: Portal do Aluno (histórico de frequência, timeline de faixas/graus, faturas PIX e biblioteca de técnicas).
- `/academia/[slug]/responsavel`: Portal dos Pais/Responsáveis (acompanhamento pedagógico de filhos Kids, presença e faturas).

---

## 🔑 Credenciais Padrão de Homologação

- **Super Administrador Geral:** `lucas.sga@gmail.com` ou CPF `013.343.140-01`
- **Academias de Demonstração:**
  - Gracie Barra Matriz: `/academia/gracie-barra-matriz`
  - Tatame Dojô Central: `/academia/tatame-dojo-central`
  - Lucas dos Anjos BJJ: `/academia/lucas-dos-anjos-bjj`

---

## 📄 Licença e Direitos

© 2026 **FightCore**. Todos os direitos reservados.  
*A essência da luta. A gestão da sua academia.*
