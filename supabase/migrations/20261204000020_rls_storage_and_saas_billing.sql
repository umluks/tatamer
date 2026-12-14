-- ==============================================================================
-- TATAMER — CORREÇÃO DE RLS, MÍDIA SEGURA (TENANT_MEDIA) E FINANCEIRO B2B SAAS
-- ==============================================================================

-- 1. Permissões base para roles PostgREST / PostgreSQL (sem desabilitar RLS)
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated, service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;

-- 2. Função current_tenant_id() segura e resiliente
CREATE OR REPLACE FUNCTION public.current_tenant_id() RETURNS UUID AS $$
BEGIN
    RETURN NULLIF(current_setting('app.current_tenant_id', true), '')::UUID;
EXCEPTION
    WHEN OTHERS THEN
        RETURN NULL;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- 3. Correção estrita das políticas RLS (USING + WITH CHECK)
-- Mantém RLS ativo e impede inserções/leituras cross-tenant ou sem contexto.

-- announcements
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_announcements ON public.announcements;
DROP POLICY IF EXISTS allow_insert_announcements ON public.announcements;
DROP POLICY IF EXISTS allow_select_announcements ON public.announcements;
CREATE POLICY tenant_isolation_announcements ON public.announcements
    FOR ALL TO public
    USING (tenant_id = public.current_tenant_id())
    WITH CHECK (tenant_id = public.current_tenant_id());

-- invoices
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS allow_insert_invoices ON public.invoices;
DROP POLICY IF EXISTS allow_select_invoices ON public.invoices;
DROP POLICY IF EXISTS tenant_isolation_invoices ON public.invoices;
CREATE POLICY tenant_isolation_invoices ON public.invoices
    FOR ALL TO public
    USING (tenant_id = public.current_tenant_id())
    WITH CHECK (tenant_id = public.current_tenant_id());

-- techniques
ALTER TABLE public.techniques ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_techniques ON public.techniques;
DROP POLICY IF EXISTS allow_insert_techniques ON public.techniques;
DROP POLICY IF EXISTS allow_select_techniques ON public.techniques;
CREATE POLICY tenant_isolation_techniques ON public.techniques
    FOR ALL TO public
    USING (tenant_id = public.current_tenant_id())
    WITH CHECK (tenant_id = public.current_tenant_id());

-- Demais tabelas com políticas WITH CHECK explícitas (condicional para compatibilidade)
DO $$
DECLARE
  tbl TEXT;
  pol TEXT;
BEGIN
  FOR tbl, pol IN VALUES
    ('leads', 'tenant_isolation_leads'),
    ('graduation_events', 'tenant_isolation_graduation_events'),
    ('graduation_event_students', 'tenant_isolation_graduation_event_students'),
    ('kids_evaluations', 'tenant_isolation_kids_evaluations'),
    ('retention_actions', 'tenant_isolation_retention_actions'),
    ('waivers', 'tenant_isolation_waivers'),
    ('communication_milestones', 'tenant_isolation_communication_milestones'),
    ('announcement_rsvps', 'tenant_isolation_announcement_rsvps')
  LOOP
    IF to_regclass('public.' || tbl) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol, tbl);
      EXECUTE format('CREATE POLICY %I ON public.%I FOR ALL TO public USING (tenant_id = public.current_tenant_id()) WITH CHECK (tenant_id = public.current_tenant_id())', pol, tbl);
    END IF;
  END LOOP;
END $$;

-- 4. Evolução de colunas existentes (compatível com dados já cadastrados)
ALTER TABLE public.app_users ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE public.teachers ADD COLUMN IF NOT EXISTS photo_url TEXT;
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS logo_url TEXT;
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS billing_status TEXT DEFAULT 'active'
    CHECK (billing_status IN ('active', 'trial', 'pending', 'overdue', 'suspended', 'cancelled'));

ALTER TABLE public.student_graduations ADD COLUMN IF NOT EXISTS instructor_name TEXT;
ALTER TABLE public.student_graduations ADD COLUMN IF NOT EXISTS notes TEXT;

-- 5. Armazenamento seguro e isolado de mídia por tenant (logos e fotos de perfil)
CREATE TABLE IF NOT EXISTS public.tenant_media (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    owner_type TEXT NOT NULL CHECK (owner_type IN ('tenant_logo', 'user_avatar', 'student_photo', 'teacher_photo')),
    owner_id UUID,
    file_name TEXT NOT NULL,
    mime_type TEXT NOT NULL CHECK (mime_type IN ('image/png', 'image/jpeg', 'image/webp', 'image/svg+xml')),
    size_bytes INT NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 2097152),
    data BYTEA NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.tenant_media ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_tenant_media ON public.tenant_media;
CREATE POLICY tenant_isolation_tenant_media ON public.tenant_media
    FOR ALL TO public
    USING (tenant_id = public.current_tenant_id())
    WITH CHECK (tenant_id = public.current_tenant_id());

CREATE INDEX IF NOT EXISTS idx_tenant_media_tenant_owner ON public.tenant_media(tenant_id, owner_type, owner_id);

-- 6. Financeiro B2B da Plataforma TATAMER (Super Admin)
CREATE TABLE IF NOT EXISTS public.saas_invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    plan_id UUID REFERENCES public.subscription_plans(id) ON DELETE SET NULL,
    reference_month TEXT NOT NULL,
    amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
    due_date DATE NOT NULL,
    paid_at TIMESTAMP WITH TIME ZONE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'overdue', 'cancelled', 'waived')),
    payment_method TEXT,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_saas_invoices_tenant_status ON public.saas_invoices(tenant_id, status, due_date);

CREATE TABLE IF NOT EXISTS public.subscription_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    previous_plan_id UUID REFERENCES public.subscription_plans(id) ON DELETE SET NULL,
    new_plan_id UUID REFERENCES public.subscription_plans(id) ON DELETE SET NULL,
    previous_status TEXT,
    new_status TEXT,
    changed_by UUID REFERENCES public.platform_admins(id) ON DELETE SET NULL,
    reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_subscription_history_tenant ON public.subscription_history(tenant_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.tenant_media TO authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saas_invoices TO authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subscription_history TO authenticated, service_role;
