# 🥋 Dicionário de Dados & Tabelas em Português — FightCore

Este documento lista todas as tabelas e entidades do banco de dados PostgreSQL/Supabase do **FightCore**, com as respectivas **Views em Português** criadas no schema `public`.

Todas as views foram criadas com o parâmetro `WITH (security_invoker = true)`, o que garante:
1. **Segurança e Isolamento Total (RLS Multi-Tenant):** As mesmas regras de segurança das tabelas base são aplicadas automaticamente.
2. **Atualizações Automáticas (Updatable Views):** Permitem consultas (`SELECT`), inserções (`INSERT`) e alterações (`UPDATE`) diretamente no Table Editor do Supabase ou via SQL.
3. **Compatibilidade Contínua:** Mantém a integridade total do código TypeScript do SaaS.

---

## 📊 Mapeamento Geral de Tabelas e Views

| # | Tabela Base (Inglês) | View em Português | Descrição do Domínio |
| :-: | :--- | :--- | :--- |
| 1 | `tenants` | **`academias`** | Cadastro principal das academias e dojos credenciados (multi-tenancy, slug, cores e status). |
| 2 | `tenant_applications` | **`candidaturas_academias`** | Solicitações de novas academias vindas do onboarding público para aprovação. |
| 3 | `subscription_plans` | **`planos_assinatura`** | Planos comerciais do FightCore (Starter, Pro, Business). |
| 4 | `platform_admins` | **`administradores_plataforma`** | Super administradores com acesso de governança global ao SaaS (`/super-admin`). |
| 5 | `app_users` | **`usuarios`** | Contas de usuários no sistema vinculadas aos tenants. |
| 6 | `user_roles` | **`papeis_usuarios`** | Papéis e permissões (`tenant_admin`, `teacher`, `student`, `guardian`). |
| 7 | `modalities` | **`modalidades`** | Modalidades marciais praticadas (Jiu-Jitsu, Judô, Muay Thai, Boxe, Karatê, MMA). |
| 8 | `ranks_config` | **`configuracao_graduacoes`** / **`faixas_config`** | Sistema oficial de faixas, graus, carência de tempo e número de aulas por modalidade. |
| 9 | `students` | **`alunos`** | Alunos matriculados na academia (dados pessoais, faixa atual, graus, status ativo). |
| 10 | `guardians` | **`responsaveis`** | Pais e responsáveis financeiros/legais por alunos menores de idade (Kids). |
| 11 | `student_guardians` | **`alunos_responsaveis`** | Relação de parentesco entre alunos Kids e seus responsáveis. |
| 12 | `teachers` | **`professores`** | Professores, instrutores e mestres com credenciais e faixas homologadas. |
| 13 | `classes` | **`turmas`** | Turmas ativas divididas por modalidade, faixa etária (Kids/Adulto) e professor. |
| 14 | `class_schedules` | **`horarios_turmas`** | Grade horária semanal de cada turma (dias da semana, horário de início e fim). |
| 15 | `attendances` | **`presencas`** / **`frequencias`** | Registro de presença em treinos (chamada de tatame, contagem para graduação). |
| 16 | `student_graduations` | **`graduacoes_alunos`** | Histórico cronológico de exames de faixa e graus concedidos aos alunos. |
| 17 | `invoices` | **`faturas`** | Cobranças, faturas, valores, controle de vencimentos e QR Code PIX direto. |
| 18 | `leads` | **`potenciais_alunos`** | Contatos interessados capturados através da landing page da academia. |
| 19 | `techniques` | **`tecnicas`** | Currículo pedagógico de técnicas, raspagens, finalizações e vídeos instrutivos. |
| 20 | `announcements` | **`comunicados`** | Mural de avisos da academia para alunos e responsáveis. |
| 21 | `audit_logs` | **`logs_auditoria`** | Registro de ações sensíveis, eventos de provisionamento e histórico de disparos de e-mail. |
| 22 | `knowledge_chunks` | **`base_conhecimento_ia`** | Base vetorial (pgvector) de regras oficiais (CBJJ/IBJJF/IJF) usada pelo Tatame Copilot. |

---

## 💡 Exemplos de Consultas em Português no Supabase

Você pode rodar qualquer uma das queries abaixo no **SQL Editor** do Supabase ou navegar visualmente pelas views no **Table Editor**:

```sql
-- 1. Consultar os Super Administradores da Plataforma
SELECT id, email, full_name, created_at 
FROM administradores_plataforma;

-- 2. Listar todas as Academias ativas
SELECT id, trade_name, slug, status, created_at 
FROM academias 
WHERE status = 'active';

-- 3. Visualizar as Candidaturas pendentes de aprovação
SELECT id, trade_name, owner_name, owner_email, status, created_at 
FROM candidaturas_academias 
WHERE status = 'pending';

-- 4. Consultar Alunos de uma academia
SELECT id, full_name, belt, stripes, active 
FROM alunos 
ORDER BY full_name ASC;

-- 5. Consultar Faturas em aberto
SELECT id, student_id, amount_cents, status, due_date 
FROM faturas 
WHERE status = 'open';

-- 6. Histórico de Notificações e E-mails Disparados
SELECT id, action, resource, payload, created_at 
FROM logs_auditoria 
WHERE resource = 'email' 
ORDER BY created_at DESC;
```
