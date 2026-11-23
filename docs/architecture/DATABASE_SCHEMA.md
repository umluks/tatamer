# 🗄️ FIGHTCORE — DATABASE SCHEMA & RLS
**Modelagem Relacional, Políticas de Segurança e Índices**

---

## 1. Visão Geral do Banco de Dados
- **Motor:** PostgreSQL 17 gerenciado no Supabase Cloud.
- **Projeto:** `fightcore` (`yawtwtiltxzixkytanic`, região `us-east-2`).
- **Padrão:** Schema Multi-Tenant compartilhado com isolamento estrito via Row Level Security (RLS) por `tenant_id`.

---

## 2. Mapa das Tabelas Principais

### 2.1. Tabelas Globais (Plataforma SaaS)
- **`platform_admins`:** Administradores gerais do FightCore (Super Admins) com controle de acesso via CPF/E-mail.
- **`subscription_plans`:** Planos comerciais SaaS (*Starter, Pro, Business, Enterprise*).
- **`tenant_applications`:** Esteira de onboarding e solicitação de cadastro de novas academias.
- **`tenants`:** Academias aprovadas e provisionadas.

### 2.2. Tabelas Isoladas por Tenant (Com RLS Ativado)
- **`app_users`:** Usuários do sistema (administradores locais, professores, atletas e responsáveis).
- **`user_roles`:** Papéis e permissões RBAC (`tenant_admin`, `teacher`, `student`, `guardian`).
- **`modalities`:** Modalidades oferecidas pela academia (BJJ, Judô, Muay Thai, etc.).
- **`ranks_config`:** Configuração customizada de faixas, graus e carências por modalidade.
- **`students`:** Ficha completa do atleta, dados médicos e flag `is_minor`.
- **`guardians`:** Ficha do responsável legal por menores.
- **`student_guardians`:** Vínculo formal Aluno Menor <-> Responsável (com flag de responsável financeiro e retirada).
- **`teachers`:** Ficha do professor com registro em federação e assinatura digital.
- **`classes`:** Turmas com limite de capacidade, nível e modalidade.
- **`class_schedules`:** Grade de horários semanais vinculados à turma.
- **`attendances`:** Registro de chamada de presença no tatame.
- **`student_graduations`:** Histórico de graduações, faixas e diplomas emitidos.
- **`invoices`:** Mensalidades internas com geração de chave/payload PIX e baixa manual.
- **`leads`:** CRM de aulas experimentais com contato via WhatsApp.
- **`techniques`:** Biblioteca de posições, golpes e vídeos.
- **`announcements`:** Mural de avisos e comunicados.
- **`audit_logs`:** Logs de auditoria para conformidade com a LGPD.
- **`knowledge_chunks`:** Conhecimento vetorial e regras de luta para RAG com pgvector.

---

## 3. Políticas de Row Level Security (RLS)
Todas as tabelas de tenant ativam o isolamento através da política padrão:
```sql
CREATE POLICY tenant_isolation_<tabela> ON <tabela>
    FOR ALL USING (tenant_id = current_tenant_id());
```

---

## 4. Índices de Alta Performance
Para assegurar consultas O(log N) mesmo com milhões de registros de presença e faturas:
- `CREATE INDEX idx_users_tenant_id ON app_users(tenant_id);`
- `CREATE INDEX idx_attendances_tenant_id ON attendances(tenant_id, session_date);`
- `CREATE INDEX idx_invoices_tenant_id ON invoices(tenant_id, status);`
- `CREATE INDEX idx_knowledge_chunks_embedding ON knowledge_chunks USING hnsw (embedding vector_cosine_ops);`
