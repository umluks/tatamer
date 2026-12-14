-- ==============================================================================
-- TATAMER — HARDENING RLS MULTI-TENANT, ÍNDICES COMPOSTOS & TABELAS SAAS/LGPD
-- ==============================================================================

-- 1. Revoga privilégios excessivos de `anon` em tabelas privadas
REVOKE ALL ON public.app_users FROM anon;
REVOKE ALL ON public.user_roles FROM anon;
REVOKE ALL ON public.students FROM anon;
REVOKE ALL ON public.guardians FROM anon;
REVOKE ALL ON public.student_guardians FROM anon;
REVOKE ALL ON public.invoices FROM anon;
REVOKE ALL ON public.attendances FROM anon;
REVOKE ALL ON public.student_graduations FROM anon;
REVOKE ALL ON public.audit_logs FROM anon;
REVOKE ALL ON public.platform_admins FROM anon;
REVOKE ALL ON public.saas_invoices FROM anon;
REVOKE ALL ON public.subscription_history FROM anon;

-- 2. Remove políticas permissivas legadas (USING (true) / WITH CHECK (true))
DROP POLICY IF EXISTS allow_all_app_users ON public.app_users;
DROP POLICY IF EXISTS public_read_teacher_users ON public.app_users;
DROP POLICY IF EXISTS allow_all_user_roles ON public.user_roles;
DROP POLICY IF EXISTS allow_insert_modalities ON public.modalities;
DROP POLICY IF EXISTS allow_select_modalities ON public.modalities;
DROP POLICY IF EXISTS allow_insert_ranks ON public.ranks_config;
DROP POLICY IF EXISTS allow_select_ranks ON public.ranks_config;
DROP POLICY IF EXISTS allow_insert_audit_logs ON public.audit_logs;
DROP POLICY IF EXISTS allow_insert_students ON public.students;
DROP POLICY IF EXISTS allow_select_students ON public.students;
DROP POLICY IF EXISTS allow_insert_teachers ON public.teachers;
DROP POLICY IF EXISTS allow_select_teachers ON public.teachers;
DROP POLICY IF EXISTS allow_insert_classes ON public.classes;
DROP POLICY IF EXISTS allow_insert_class_schedules ON public.class_schedules;
DROP POLICY IF EXISTS allow_insert_attendances ON public.attendances;
DROP POLICY IF EXISTS allow_insert_invoices ON public.invoices;
DROP POLICY IF EXISTS allow_insert_graduations ON public.student_graduations;
DROP POLICY IF EXISTS allow_insert_guardians ON public.guardians;
DROP POLICY IF EXISTS allow_insert_student_guardians ON public.student_guardians;

-- 3. Reativa RLS em app_users e user_roles e aplica isolamento estrito por tenant_id
ALTER TABLE public.app_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant_isolation_app_users ON public.app_users;
CREATE POLICY tenant_isolation_app_users ON public.app_users
    FOR ALL TO authenticated
    USING (tenant_id = public.current_tenant_id())
    WITH CHECK (tenant_id = public.current_tenant_id());

DROP POLICY IF EXISTS tenant_isolation_user_roles ON public.user_roles;
CREATE POLICY tenant_isolation_user_roles ON public.user_roles
    FOR ALL TO authenticated
    USING (tenant_id = public.current_tenant_id())
    WITH CHECK (tenant_id = public.current_tenant_id());

-- 4. Garante políticas estritas (USING + WITH CHECK) para todas as tabelas de tenant
DO $$
DECLARE
  tbl TEXT;
  pol TEXT;
BEGIN
  FOR tbl, pol IN VALUES
    ('modalities', 'tenant_isolation_modalities'),
    ('ranks_config', 'tenant_isolation_ranks'),
    ('students', 'tenant_isolation_students'),
    ('guardians', 'tenant_isolation_guardians'),
    ('student_guardians', 'tenant_isolation_student_guardians'),
    ('teachers', 'tenant_isolation_teachers'),
    ('classes', 'tenant_isolation_classes'),
    ('class_schedules', 'tenant_isolation_schedules'),
    ('attendances', 'tenant_isolation_attendances'),
    ('student_graduations', 'tenant_isolation_graduations'),
    ('retention_logs', 'tenant_isolation_retention_logs'),
    ('push_subscriptions', 'tenant_isolation_push_subscriptions'),
    ('audit_logs', 'tenant_isolation_audit_logs')
  LOOP
    IF to_regclass('public.' || tbl) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol, tbl);
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (tenant_id = public.current_tenant_id()) WITH CHECK (tenant_id = public.current_tenant_id())',
        pol, tbl
      );
    END IF;
  END LOOP;
END $$;

-- 5. Índices compostos para performance em escala multi-tenant
CREATE INDEX IF NOT EXISTS idx_app_users_tenant_cpf ON public.app_users(tenant_id, cpf);
CREATE INDEX IF NOT EXISTS idx_student_graduations_tenant_student_date ON public.student_graduations(tenant_id, student_id, graduation_date DESC);
CREATE INDEX IF NOT EXISTS idx_attendances_tenant_student_date ON public.attendances(tenant_id, student_id, session_date DESC);
CREATE INDEX IF NOT EXISTS idx_invoices_tenant_student_due ON public.invoices(tenant_id, student_id, due_date DESC);
CREATE INDEX IF NOT EXISTS idx_push_subscriptions_tenant_user ON public.push_subscriptions(tenant_id, user_id);

-- 6. Suporte a ciclo anual de planos comerciais (TAT-P2-01)
ALTER TABLE public.subscription_plans
  ADD COLUMN IF NOT EXISTS annual_price NUMERIC(10, 2);

-- 7. Descontos e bolsas em faturas da academia (TAT-P2-02)
ALTER TABLE public.invoices
  ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS discount_reason TEXT;

-- 8. Registro versionado de consentimento LGPD (TAT-P2-03)
CREATE TABLE IF NOT EXISTS public.legal_consents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.app_users(id) ON DELETE SET NULL,
    subject_email TEXT,
    document_type TEXT NOT NULL CHECK (document_type IN ('terms', 'privacy', 'waiver')),
    document_version TEXT NOT NULL DEFAULT '2026.1',
    accepted_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    ip_address TEXT,
    user_agent TEXT
);

ALTER TABLE public.legal_consents ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_legal_consents ON public.legal_consents;
CREATE POLICY tenant_isolation_legal_consents ON public.legal_consents
    FOR ALL TO authenticated
    USING (tenant_id = public.current_tenant_id())
    WITH CHECK (tenant_id = public.current_tenant_id());

CREATE INDEX IF NOT EXISTS idx_legal_consents_tenant_user ON public.legal_consents(tenant_id, user_id);

-- 9. Solicitações de suporte SaaS (TAT-P2-03)
CREATE TABLE IF NOT EXISTS public.support_tickets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
    requester_user_id UUID,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'general',
    priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
    admin_response TEXT,
    resolved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.support_tickets
    ADD COLUMN IF NOT EXISTS requester_user_id UUID,
    ADD COLUMN IF NOT EXISTS message TEXT,
    ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'general',
    ADD COLUMN IF NOT EXISTS admin_response TEXT,
    ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_support_tickets ON public.support_tickets;
CREATE POLICY tenant_isolation_support_tickets ON public.support_tickets
    FOR ALL TO authenticated
    USING (tenant_id = public.current_tenant_id())
    WITH CHECK (tenant_id = public.current_tenant_id());

-- 10. Configurações globais da plataforma TATAMER (TAT-P2-03)
CREATE TABLE IF NOT EXISTS public.platform_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_by UUID REFERENCES public.platform_admins(id) ON DELETE SET NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.platform_settings FROM anon, authenticated;
REVOKE ALL ON public.legal_consents FROM anon;
REVOKE ALL ON public.support_tickets FROM anon;
