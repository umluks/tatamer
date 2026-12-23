# Esquema do Banco de Dados Relacional & Migrations (Supabase PostgreSQL 17)
<!-- Documento de Conhecimento RAG sincronizado com supabase/migrations/ em 2026-12-21 -->

## 1. Tabelas Globais e Governança SaaS
- `platform_admins`: Super administradores da plataforma (`id`, `email`, `full_name`, `password_hash`, `mfa_enabled`, `avatar_url`).
- `subscription_plans`: Planos SaaS TATAMER (`id`, `name`, `slug`, `description`, `monthly_price`, `annual_price`, `max_students`, `max_teachers`, `max_units`, `features`, `is_active`).
- `tenant_applications`: Candidaturas de adesão de dojos pendentes de aprovação pelo super-admin (`id`, `owner_name`, `owner_cpf`, `owner_email`, `password_hash`, `academy_name`, `trade_name`, `slug`, `selected_plan_id`, `status`).
- `tenants`: Registro da academia cliente (`id`, `slug`, `legal_name`, `trade_name`, `status`, `subscription_plan_id`, `visual_identity`, `contact_info`, `social_links`, `logo_url`, `trial_ends_at`, `billing_status`, `master_lineage`).
- `saas_invoices` & `subscription_history`: Faturamento B2B da plataforma e histórico de mudanças de plano/status por `tenant_id`.
- `platform_settings`: Configurações globais da plataforma (`key`, `value`, `updated_by`, `updated_at`), com acesso restrito ao `service_role`.

## 2. Tabelas de Usuários e Perfis (RBAC & Multi-Tenant com RLS)
- `app_users`: Usuários do ecossistema (`id`, `tenant_id`, `email`, `full_name`, `cpf`, `phone`, `status`, `must_change_password`, `avatar_url`).
- `user_roles`: Papéis concedidos (`tenant_id`, `user_id`, `role: 'super_admin' | 'tenant_admin' | 'teacher' | 'student' | 'guardian'`).
- `students`: Perfil do praticante (`id`, `tenant_id`, `user_id`, `birth_date`, `gender`, `is_minor`, `emergency_contact`, `emergency_phone`, `medical_notes`, `photo_url`, `waiver_signed_at`, `waiver_signature`, `last_retention_contact_at`, `status`).
- `guardians`: Pais ou responsáveis legais (`id`, `tenant_id`, `user_id`, `relationship_type`).
- `student_guardians`: Associação n-para-n entre aluno menor e responsável (`tenant_id`, `student_id`, `guardian_id`, `can_pickup`, `financial_responsible`).
- `teachers`: Instrutores da academia (`id`, `tenant_id`, `user_id`, `biography`, `federation_registry`, `signature_image_url`, `photo_url`, `is_active`).

## 3. Metodologia Marcial, Graduações & Eventos
- `modalities`: Modalidades de luta ativas no dojo (`id`, `tenant_id`, `name`, `description`, `is_active`).
- `ranks_config`: Configuração de faixas e graus (`id`, `tenant_id`, `modality_id`, `rank_name`, `belt_color`, `order_index`, `min_classes_required`, `min_months_required`, `max_stripes`, `is_active`).
- `student_graduations`: Histórico de faixas e graus conquistados (`id`, `tenant_id`, `student_id`, `modality_id`, `rank_id`, `stripes`, `graduation_date`, `teacher_id`, `instructor_name`, `notes`, `certificate_url`).
- `graduation_events` & `graduation_event_students`: Cerimônias e listas de candidatos à graduação em lote por `tenant_id`.
- `kids_evaluations`: Boletins marciais infantis (disciplina, respeito, foco e trabalho em equipe).

## 4. Tatame, Aulas, Comunicação & Retenção
- `classes`: Turmas configuradas (`id`, `tenant_id`, `modality_id`, `teacher_id`, `name`, `age_group`, `skill_level`, `max_capacity`, `is_active`).
- `class_schedules`: Dias da semana e horários de cada turma (`tenant_id`, `class_id`, `day_of_week: 0..6`, `start_time`, `end_time`).
- `attendances`: Registro individual de presença em tatame (`id`, `tenant_id`, `student_id`, `class_id`, `session_date`, `checked_in_at`, `checkin_method: 'qr_code' | 'manual' | 'teacher_app' | 'external_guest_class' | 'student_app'`, `teacher_notes`).
- `techniques`: Biblioteca curricular de técnicas (`id`, `tenant_id`, `modality_id`, `title`, `category`, `curriculum_family`, `difficulty_level`, `description`, `video_url`, `recommended_rank_id`).
- `announcements` & `announcement_rsvps`: Mural de avisos e confirmações de presença (RSVP) em eventos.
- `retention_logs`, `push_subscriptions` & `tenant_media`: Logs da régua de retenção, inscrições Web Push e armazenamento binário isolado por tenant (logos e fotos até 2 MB).

## 5. Gestão Financeira, LGPD & Auditoria
- `invoices`: Cobranças de mensalidades (`id`, `tenant_id`, `student_id`, `amount`, `discount_amount`, `discount_reason`, `due_date`, `paid_at`, `payment_method: 'pix_direct' | 'cash' | 'card_manual'`, `status: 'pending' | 'paid' | 'overdue' | 'waived' | 'cancelled'`, `notes`).
- `leads`: Oportunidades captadas via formulário de aula experimental pública (`id`, `tenant_id`, `name`, `whatsapp`, `email`, `requested_modality`, `age_group`, `preferred_schedule`, `status`).
- `legal_consents`, `support_tickets` & `audit_logs`: Consentimentos versionados LGPD, chamados de suporte SaaS e trilha de auditoria.

## 6. Base de Conhecimento, RAG Híbrido & Telemetria de IA
- `knowledge_chunks`: Tabela de pedaços de conhecimento com extensão `pgvector` (`id`, `tenant_id`, `title`, `content`, `category`, `content_hash`, `search_tsv`, `metadata`, `embedding: vector(768)`), índice HNSW de cosseno (`idx_knowledge_chunks_embedding`), índice GIN (`idx_knowledge_chunks_tsv`) e RPC híbrida `match_knowledge_chunks_hybrid`.
- `ai_usage_logs`: Telemetria de consumo, tokens, latência e custo estimado por `tenant_id` (`id`, `tenant_id`, `feature`, `provider`, `model`, `tier`, `prompt_tokens`, `completion_tokens`, `estimated_cost_usd`, `latency_ms`, `rag_chunks_count`, `retrieval_mode`, `success`, `created_at`) com RLS estrito.
