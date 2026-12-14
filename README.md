# 🥋 TATAMER — SaaS Multi-Tenant para Academias de Artes Marciais

> **Sua Academia. Sua Gestão. Sua Evolução.**  
> Plataforma SaaS B2B completa para gestão pedagógica, operacional, regulatória, de pessoas e financeira de academias e dojos de artes marciais (Jiu-Jitsu, Judô, Muay Thai, Boxe, Karatê, MMA, Taekwondo, Wrestling e No-Gi).

---

## 🌟 Visão Geral

O **TATAMER** oferece a cada academia cliente um ecossistema digital próprio e isolado, landing page pública customizada, conformidade com federações desportivas oficiais, PWA instalável, portais dedicados (**Super Admin**, **Administrador da Academia**, **Professor** e **Aluno / Responsável**) e controle operacional em tempo real.

### Principais Funcionalidades

#### 🔐 Segurança, Autenticação & Isolamento Multi-Tenant
- **RLS Real no PostgreSQL (`src/lib/db.ts`):** Isolamento estrito de dados por `tenant_id` via transações com `SET LOCAL ROLE authenticated` e `set_config('app.current_tenant_id', ...)` (`withTenantDb`), bloqueando leituras e escritas cruzadas entre academias.
- **Logout Automático por Inatividade Multi-Aba (`InactivityGuard`):** Aplicado em toda a área autenticada (Super Admin, Painel da Academia e Portal do Aluno), sincronizado entre abas via `BroadcastChannel` e `localStorage`, parametrizável por `NEXT_PUBLIC_INACTIVITY_TIMEOUT_MINUTES` (padrão `15` min), com modal de aviso de `60s` e invalidação real da sessão no backend.
- **RBAC por Perfil & Escopo:** Cookies HMAC HTTP-only isolados (`fc_superadmin_token`, `fc_tenant_admin_<slug>`, `fc_student_token_<slug>`) garantindo que cada perfil (`super_admin`, `tenant_admin`, `teacher`, `student`) acesse apenas seus recursos autorizados.

#### 🎨 Identidade Visual, White-Label & Acessibilidade
- **Paleta Institucional TATAMER:** Preto Carbono (`#18191C`), Branco Sal (`#F4F4F1`) e Vermelho Tech (`#D9232E` / `#FF4D58` para texto acessível em fundo escuro), atendendo critérios de contraste **WCAG 2.2 AA** e tokens centralizados em `src/lib/themeTokens.ts` e `src/app/globals.css`.
- **White-Label por Academia:** Personalização individual de cores primária/secundária e **upload/remoção de logotipo** próprio da academia (`tenant_logo` em `tenant_media`), preservada nas landing pages, portais e PWA.

#### 👥 Gestão Centralizada de Pessoas, Docentes & Administradores
- **Cadastro Centralizado de Pessoas:** Diretório único com busca por nome/e-mail/CPF, filtro por perfil (`Administrador`, `Professor`, `Aluno`, `Responsável`) e status, prevenção contra cadastros duplicados na mesma academia e exclusão inteligente (priorizando inativação lógica quando há histórico de turmas, presenças ou cobranças).
- **Corpo Docente & Administradores:** CRUD completo de **Professores** (`Visualizar`, `Editar`, `Excluir`) e **Administradores** com **upload, pré-visualização, substituição e remoção de fotos de perfil** armazenadas em `tenant_media` sob RLS (validação de MIME, magic bytes e limite de 2 MB).
- **Alunos & Ordenação `pt-BR`:** Listagem com ordenação alfabética padrão em português (`Intl.Collator`), busca e paginação.
- **Responsável Obrigatório para Menores de 18 Anos:** No auto-cadastro do portal do aluno, no cadastro de pessoas e na matrícula/edição administrativa, ao informar data de nascimento de menor de idade os campos **Nome do Responsável** e **Telefone de Contato do Responsável** tornam-se obrigatórios tanto na interface quanto no backend.

#### 🥋 Operação de Tatame, Técnicas, Avisos & Federações
- **Biblioteca de Técnicas:** Cadastro, edição, visualização e exclusão de técnicas por modalidade e faixa, com suporte a vídeos (incluindo links do YouTube).
- **Mural de Avisos / Comunicados:** Publicação, visualização detalhada, edição e remoção de avisos com notificação opcional por Push, E-mail e WhatsApp.
- **Minha Jornada (Portal do Aluno):** Acompanhamento real de faixas, graus (`stripes`), instrutor responsável e histórico de graduações sem dados fictícios.
- **Regulamento Oficial Multimodalidades (9 Modalidades) & Calculadora de Categorias:** Jiu-Jitsu (CBJJ/IBJJF), Judô (CBJ/IJF), Boxe (CBBoxe/IBA), Muay Thai (CBKB/WMC), Karatê (CBK/WKF), MMA (CABMMA), Taekwondo (CBTKD/WT), Wrestling (CBW/UWW) e No-Gi (ADCC/IBJJF No-Gi).
- **Diplomas em PDF & Lote ZIP:** Emissão individual ou compactada em `.zip` (`jspdf` + `jszip`).

#### 💰 Financeiro (Aluno, Academia e Super Admin SaaS B2B)
- **Portal do Aluno (`Minhas Faturas`):** Destaque automático da mensalidade do mês vigente (sem geração fictícia), histórico agrupado por competência, modal de detalhes por status (`pending`, `paid`, `overdue`, `cancelled`), botão para copiar chave PIX com feedback visual e exibição de QR Code real apenas quando a academia possui `pix_settings` configurado.
- **Financeiro da Academia:** Emissão de cobranças, baixa manual (PIX Direto BACEN EMV / Dinheiro / Cartão), cancelamento preservando histórico, relatórios por competência mensal e bloqueio estrito contra acesso de professores/alunos.
- **Financeiro SaaS B2B & Monitoramento Global (`/super-admin`):**
  - KPIs e **MRR real** calculados a partir dos planos contratados em `subscription_plans`.
  - Gestão de assinaturas das academias, controle de trial, emissão/baixa/cancelamento de faturas B2B (`saas_invoices`) e histórico em `subscription_history`.
  - **Diretório Global de Usuários** cross-tenant e **Monitoramento da Plataforma** com linha do tempo de `audit_logs`.

#### 🧩 Experiência de Uso & Formulários
- **Visibilidade de Senha (`PasswordInput`):** Alternância via ícone de olho presente em 100% dos campos de senha da aplicação.
- **Máscaras Brasileiras (`src/lib/masks.ts`):** Formatação consistente para `CPF`, `CNPJ/CPF`, `telefone`, `CEP`, `e-mail`, horário e moeda (`BRL`).
- **Conformidade Legal & LGPD:** Páginas dedicadas `/termos-de-uso` e `/privacidade`, além de modal legal nas landing pages dos clientes.

---

## 🗄️ Estrutura Principal de Dados dos Alunos (PostgreSQL)

No banco PostgreSQL (`schema public`), os dados dos alunos ficam armazenados principalmente em:
- **`public.app_users`**: `id`, `tenant_id`, `full_name`, `email`, `cpf`, `phone`, `status`, `avatar_url`, `password_hash`, `must_change_password`, `created_at`.
- **`public.students`** (vinculada por `students.user_id = app_users.id`): `id`, `tenant_id`, `user_id`, `birth_date`, `gender`, `is_minor`, `emergency_contact`, `emergency_phone`, `medical_notes`, `photo_url`, `status`, `waiver_signed_at`, `waiver_signature`, `created_at`.
- **Tabelas relacionadas**: `public.student_guardians`, `public.guardians`, `public.student_graduations`, `public.invoices`, `public.attendances` e `public.tenant_media`.

---

## 🤖 Ecossistema de Engenharia AI-Native (`.gemini/` & `AGENTS.md`)

O TATAMER segue uma arquitetura assistida por agentes especializados descritos em [`AGENTS.md`](AGENTS.md):
- `@tatame-copilot`, `@saas-architect`, `@finance-auditor`, `@frontend-engineer`, `@qa-harness-engineer`, `@ai-rag-engineer`, `@devops-engineer` e `@product-owner`.
- **Harness & Qualidade:** `npm run harness:gate`, `npm run harness:eval`, `npm run harness:rag`, além da suíte ponta a ponta `scripts/test-tatamer-e2e.mjs`.
- **RAG (pgvector) & Multi-LLM:** Base vetorial em `knowledge_chunks` e abstração Multi-LLM em `src/core/ai/llmProvider.ts`.

---

## 🚀 Arquitetura e Stack Tecnológica

| Camada | Tecnologia |
|---|---|
| **Framework Fullstack** | React 19 + Next.js 16.4.6 (App Router + Turbopack) |
| **Estilização** | Tailwind CSS v4 + Tokens WCAG 2.2 AA & White-Label por tenant |
| **Banco de Dados** | PostgreSQL / Supabase Cloud com RLS transacional (`pg` + `withTenantDb`) |
| **Busca Vetorial (RAG)** | pgvector (`knowledge_chunks`) |
| **Multi-LLM Provider** | Google Gemini / OpenAI / Claude / Mock Local |
| **Documentos & Arquivos** | `jspdf`, `jszip`, `qrcode` e `tenant_media` |
| **Deploy & Containers** | Docker Multi-Stage Standalone + Docker Compose |

---

## 🐳 Executando com Docker Compose

Suba a aplicação em produção local com um único comando:

```bash
docker compose up -d --build --remove-orphans
```

Serviço iniciado:
- **`tatamer_app`**: Aplicação Next.js em `http://localhost:3000`, conectada ao PostgreSQL/Supabase via **Session Pooler IPv4** (`aws-1-us-east-2.pooler.supabase.com:5432`) para compatibilidade nativa com contêineres Docker.

Comandos úteis:
```bash
# Verificar status do contêiner
docker compose ps

# Visualizar logs em tempo real
docker compose logs -f tatamer-app

# Encerrar contêineres
docker compose down
```

---

## 💻 Desenvolvimento Local, Typecheck e Testes E2E

### 1. Instalação das dependências
```bash
npm install
```

### 2. Verificação de tipos TypeScript
```bash
npm run typecheck
```

### 3. Suíte Ponta a Ponta (PostgreSQL RLS + HTTP Auth/RBAC + Fluxos)
Com o banco acessível (e opcionalmente o app rodando em `http://localhost:3000`):
```bash
node scripts/test-tatamer-e2e.mjs
```
Valida automaticamente:
- Bloqueio RLS sem `app.current_tenant_id` ativo;
- Operações `INSERT`/`SELECT`/`UPDATE` em contexto RLS (`announcements`, `techniques`, `invoices`, `tenant_media`);
- Isolamento estrito entre tenants distintos;
- Bloqueio anônimo (`401`/`403`) nos endpoints protegidos;
- Fluxo autenticado Super Admin (`/api/admin/billing`, `/api/admin/monitoring`, CRUD de técnicas e avisos, validação de menor sem responsável e invalidação pós-logout).

### 4. Harness & Servidor de Desenvolvimento
```bash
npm run harness:gate
npm run dev
```
Acesse `http://localhost:3000`.

---

## 🧭 Mapa de Rotas e Portais

### Páginas Públicas & Institucionais
- `/`: Landing page oficial do TATAMER (vitrine de academias e central de regras multimodalidades).
- `/cadastrar-academia`: Onboarding de novas academias.
- `/termos-de-uso`: Termos gerais de uso da plataforma SaaS TATAMER.
- `/privacidade`: Política de Privacidade e LGPD.

### Painel Super Admin
- `/super-admin`: Console root da plataforma (academias, planos comerciais, financeiro SaaS B2B, usuários globais, monitoramento/auditoria, administradores master e logs de e-mail).

### Ecossistema da Academia (`/academia/[slug]`)
- `/academia/[slug]`: Landing page personalizada da academia (identidade visual, logo, descrição institucional, localização/mapa, grade horária e aula experimental).
- `/academia/[slug]/admin`: Painel administrativo da academia (Dashboard, Cadastro Centralizado de Pessoas, Alunos, Professores, Administradores, Chamada em Tatame, Turmas, Técnicas, Financeiro & PIX, CRM de Leads, Mural de Avisos, Consultor CBJJ e Dados da Academia).
- `/academia/[slug]/professor`: Redirecionamento ao ambiente operacional docente autenticado.
- `/academia/[slug]/aluno`: Portal do Aluno PWA (Minha Jornada, Presenças, Minhas Faturas + PIX, Biblioteca de Técnicas e Avisos).
- `/academia/[slug]/responsavel`: Redirecionamento para o Portal do Aluno com acompanhamento de menores.

---

## 🔑 Acesso Inicial & Ambiente de Homologação

- **Painel Super Admin (`/super-admin`):** `admin@tatamer.com.br`
- **Exemplos de Academias Ativas:**
  - `/academia/distrito-61`
  - `/academia/kronos-fight`
  - `/academia/apex-combat`

---

## 📄 Licença e Direitos

© 2026 **TATAMER**. Todos os direitos reservados.  
*Sua Academia. Sua Gestão. Sua Evolução.*
