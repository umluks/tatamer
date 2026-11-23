# Esquema do Banco de Dados Relacional & Migrations (Supabase PostgreSQL 17)
<!-- Documento de Conhecimento RAG para Indexação e Recuperação Semântica -->

## 1. Tabelas Centrais de Governança Multi-Tenant
- `tenants`: Registro da academia cliente (`id`, `slug`, `trade_name`, `legal_name`, `cnpj`, `status`, `visual_identity`, `social_links`, `pix_key`, `pix_type`).
- `subscription_plans`: Planos SaaS FightCore (`id`, `name`, `slug`, `price_cents`, `max_students`, `max_teachers`, `features`).
- `tenant_subscriptions`: Vínculo ativo da academia com o plano (`id`, `tenant_id`, `plan_id`, `status`, `current_period_end`).
- `academy_applications`: Candidaturas de adesão de dojos pendentes de aprovação pelo super-admin.

## 2. Tabelas de Usuários e Perfis (RBAC & Multi-Tenant)
- `app_users`: Usuários gerais do ecossistema (`id`, `tenant_id`, `email`, `full_name`, `cpf`, `phone`, `status`).
- `user_roles`: Papeis concedidos (`tenant_id`, `user_id`, `role: 'super_admin' | 'tenant_admin' | 'teacher' | 'student' | 'guardian'`).
- `students`: Perfil do praticante (`id`, `tenant_id`, `user_id`, `birth_date`, `gender`, `is_minor`, `emergency_contact`, `emergency_phone`, `medical_notes`, `status`).
- `guardians`: Pais ou responsáveis legais (`id`, `tenant_id`, `user_id`, `relationship_type`).
- `student_guardians`: Associação n-para-n entre aluno menor e responsável (`student_id`, `guardian_id`, `can_pickup`, `financial_responsible`).
- `teachers`: Instrutores da academia (`id`, `tenant_id`, `user_id`, `biography`, `federation_registry`, `is_active`).

## 3. Metodologia Marcial & Graduações
- `modalities`: Modalidades de luta ativas no dojo (`id`, `tenant_id`, `name: 'Jiu-Jitsu' | 'Judô' | 'Muay Thai' | etc.`, `description`).
- `ranks_config`: Configuração de faixas e graus (`id`, `tenant_id`, `modality_id`, `rank_name`, `belt_color`, `order_index`, `min_classes_required`, `min_months_required`, `max_stripes`).
- `student_graduations`: Histórico de faixas e graus conquistados (`id`, `tenant_id`, `student_id`, `modality_id`, `rank_id`, `stripes`, `graduation_date`, `promoted_by_teacher_id`, `certificate_url`).

## 4. Tatame & Aulas
- `classes`: Turmas configuradas (`id`, `tenant_id`, `modality_id`, `teacher_id`, `name`, `age_group`, `skill_level`, `max_capacity`).
- `class_schedules`: Dias da semana e horários de cada turma (`class_id`, `day_of_week: 0..6`, `start_time`, `end_time`).
- `attendances`: Registro individual de presença em tatame (`id`, `tenant_id`, `student_id`, `class_id`, `session_date`, `checked_in_at`, `checkin_method`, `teacher_notes`, `is_external`).

## 5. Gestão Financeira & PIX Direto
- `invoices`: Cobranças de mensalidades (`id`, `tenant_id`, `student_id`, `amount`, `due_date`, `paid_at`, `payment_method`, `status: 'pending' | 'paid' | 'cancelled' | 'overdue'`, `pix_copy_paste`, `notes`).
- `leads`: Oportunidades captadas via formulário de aula experimental pública (`id`, `tenant_id`, `name`, `whatsapp`, `email`, `requested_modality`, `age_group`, `preferred_schedule`, `status`).

## 6. Base de Conhecimento & RAG
- `knowledge_chunks`: Tabela de pedaços de conhecimento com extensão pgvector (`id`, `tenant_id`, `title`, `content`, `category`, `metadata`, `embedding: vector(1536)`).
