-- ==============================================================================
-- FIGHTCORE — SCHEMA INICIAL & ROW LEVEL SECURITY (RLS) MULTI-TENANT
-- ==============================================================================

-- Habilita extensões necessárias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ------------------------------------------------------------------------------
-- 1. TABELAS DE PLATAFORMA (GLOBAL SAAS)
-- ------------------------------------------------------------------------------

-- Administradores Gerais do FightCore (Super Admins)
CREATE TABLE IF NOT EXISTS platform_admins (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    password_hash TEXT,
    mfa_enabled BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Planos de Assinatura Comercial FightCore
CREATE TABLE IF NOT EXISTS subscription_plans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    monthly_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    max_students INT NOT NULL DEFAULT 50,
    max_teachers INT NOT NULL DEFAULT 5,
    max_units INT NOT NULL DEFAULT 1,
    features JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Solicitações de Cadastro de Academias (Esteira de Onboarding)
CREATE TABLE IF NOT EXISTS tenant_applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_name TEXT NOT NULL,
    owner_cpf TEXT NOT NULL,
    owner_email TEXT NOT NULL,
    owner_phone TEXT NOT NULL,
    owner_whatsapp TEXT NOT NULL,
    academy_name TEXT NOT NULL,
    trade_name TEXT NOT NULL,
    slug TEXT NOT NULL,
    description TEXT,
    foundation_year INT,
    estimated_students TEXT,
    address JSONB NOT NULL DEFAULT '{}'::jsonb,
    contact_info JSONB NOT NULL DEFAULT '{}'::jsonb,
    visual_identity JSONB NOT NULL DEFAULT '{"primaryColor": "#0052FF"}'::jsonb,
    social_links JSONB NOT NULL DEFAULT '{}'::jsonb,
    modalities JSONB NOT NULL DEFAULT '[]'::jsonb,
    age_groups JSONB NOT NULL DEFAULT '[]'::jsonb,
    selected_plan_id UUID REFERENCES subscription_plans(id),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_review', 'needs_correction', 'approved', 'rejected')),
    rejection_reason TEXT,
    internal_notes TEXT,
    reviewed_by UUID REFERENCES platform_admins(id),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Academias Aprovadas e Provisionadas (Tenants)
CREATE TABLE IF NOT EXISTS tenants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug TEXT UNIQUE NOT NULL,
    legal_name TEXT NOT NULL,
    trade_name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'trial', 'suspended', 'cancelled')),
    subscription_plan_id UUID REFERENCES subscription_plans(id),
    visual_identity JSONB NOT NULL DEFAULT '{"primaryColor": "#0052FF"}'::jsonb,
    contact_info JSONB NOT NULL DEFAULT '{}'::jsonb,
    social_links JSONB NOT NULL DEFAULT '{}'::jsonb,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ------------------------------------------------------------------------------
-- 2. TABELAS DE TENANT (COM ISOLAMENTO MULTI-TENANT VIA tenant_id)
-- ------------------------------------------------------------------------------

-- Usuários vinculados a um tenant (ou globais)
CREATE TABLE IF NOT EXISTS app_users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    full_name TEXT NOT NULL,
    cpf TEXT,
    phone TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(tenant_id, email)
);

-- Perfis e Permissões (RBAC)
CREATE TABLE IF NOT EXISTS user_roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID REFERENCES app_users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('super_admin', 'tenant_admin', 'teacher', 'student', 'guardian')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(tenant_id, user_id, role)
);

-- Modalidades de Artes Marciais da Academia
CREATE TABLE IF NOT EXISTS modalities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(tenant_id, name)
);

-- Sistema de Faixas, Graus e Graduações por Modalidade
CREATE TABLE IF NOT EXISTS ranks_config (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    modality_id UUID NOT NULL REFERENCES modalities(id) ON DELETE CASCADE,
    rank_name TEXT NOT NULL,
    belt_color TEXT NOT NULL,
    order_index INT NOT NULL,
    min_classes_required INT NOT NULL DEFAULT 0,
    min_months_required INT NOT NULL DEFAULT 0,
    max_stripes INT NOT NULL DEFAULT 4,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Atletas e Alunos (Kids e Adultos)
CREATE TABLE IF NOT EXISTS students (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    birth_date DATE NOT NULL,
    gender TEXT,
    is_minor BOOLEAN NOT NULL DEFAULT FALSE,
    emergency_contact TEXT,
    emergency_phone TEXT,
    medical_notes TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Responsáveis por Alunos Menores
CREATE TABLE IF NOT EXISTS guardians (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    relationship_type TEXT NOT NULL DEFAULT 'pai/mãe',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Vínculo Aluno Menor <-> Responsável
CREATE TABLE IF NOT EXISTS student_guardians (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    guardian_id UUID NOT NULL REFERENCES guardians(id) ON DELETE CASCADE,
    can_pickup BOOLEAN NOT NULL DEFAULT TRUE,
    financial_responsible BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(student_id, guardian_id)
);

-- Professores e Instrutores
CREATE TABLE IF NOT EXISTS teachers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    biography TEXT,
    federation_registry TEXT,
    signature_image_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Turmas
CREATE TABLE IF NOT EXISTS classes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    modality_id UUID NOT NULL REFERENCES modalities(id) ON DELETE CASCADE,
    teacher_id UUID REFERENCES teachers(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    age_group TEXT NOT NULL DEFAULT 'Adulto',
    skill_level TEXT NOT NULL DEFAULT 'Todos os níveis',
    max_capacity INT NOT NULL DEFAULT 30,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Horários da Grade Semanal
CREATE TABLE IF NOT EXISTS class_schedules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    class_id UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    day_of_week INT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Frequência e Chamada em Tatame
CREATE TABLE IF NOT EXISTS attendances (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    class_id UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    session_date DATE NOT NULL,
    checked_in_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    checkin_method TEXT NOT NULL DEFAULT 'teacher_app' CHECK (checkin_method IN ('qr_code', 'manual', 'teacher_app')),
    teacher_notes TEXT,
    UNIQUE(tenant_id, class_id, student_id, session_date)
);

-- Histórico de Graduações e Diplomas
CREATE TABLE IF NOT EXISTS student_graduations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    modality_id UUID NOT NULL REFERENCES modalities(id) ON DELETE CASCADE,
    rank_id UUID NOT NULL REFERENCES ranks_config(id) ON DELETE CASCADE,
    stripes INT NOT NULL DEFAULT 0,
    graduation_date DATE NOT NULL DEFAULT CURRENT_DATE,
    teacher_id UUID REFERENCES teachers(id) ON DELETE SET NULL,
    certificate_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Mensalidades e Faturas Internas da Academia
CREATE TABLE IF NOT EXISTS invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    amount NUMERIC(10, 2) NOT NULL,
    due_date DATE NOT NULL,
    paid_at TIMESTAMP WITH TIME ZONE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'overdue', 'waived', 'cancelled')),
    payment_method TEXT CHECK (payment_method IN ('pix_direct', 'cash', 'card_manual')),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- CRM / Aulas Experimentais / Leads
CREATE TABLE IF NOT EXISTS leads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    email TEXT,
    whatsapp TEXT NOT NULL,
    requested_modality TEXT NOT NULL,
    age_group TEXT,
    preferred_schedule TEXT,
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'scheduled', 'attended', 'converted', 'lost')),
    scheduled_for TIMESTAMP WITH TIME ZONE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Biblioteca de Técnicas
CREATE TABLE IF NOT EXISTS techniques (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    modality_id UUID NOT NULL REFERENCES modalities(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    category TEXT NOT NULL, -- Raspagem, Passagem, Finalização, Queda, etc.
    description TEXT,
    video_url TEXT,
    recommended_rank_id UUID REFERENCES ranks_config(id) ON DELETE SET NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Comunicados e Avisos
CREATE TABLE IF NOT EXISTS announcements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    target_type TEXT NOT NULL DEFAULT 'all' CHECK (target_type IN ('all', 'modality', 'class')),
    target_id UUID,
    is_published BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Logs de Auditoria e Segurança (LGPD)
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID,
    action TEXT NOT NULL,
    resource TEXT NOT NULL,
    payload JSONB,
    ip_address TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ------------------------------------------------------------------------------
-- 3. FUNÇÕES E PROCEDIMENTOS DE ISOLAMENTO ROW LEVEL SECURITY (RLS)
-- ------------------------------------------------------------------------------

-- Função para ler o tenant_id ativo da sessão
CREATE OR REPLACE FUNCTION current_tenant_id() RETURNS UUID AS $$
BEGIN
    RETURN NULLIF(current_setting('app.current_tenant_id', true), '')::UUID;
EXCEPTION
    WHEN OTHERS THEN
        RETURN NULL;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- Ativa RLS em todas as tabelas de tenant
ALTER TABLE app_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE modalities ENABLE ROW LEVEL SECURITY;
ALTER TABLE ranks_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE guardians ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_guardians ENABLE ROW LEVEL SECURITY;
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendances ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_graduations ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE techniques ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- 4. POLÍTICAS RLS (GARANTIA DE ISOLAMENTO HORIZONTAL)
-- ------------------------------------------------------------------------------

CREATE POLICY tenant_isolation_modalities ON modalities
    FOR ALL USING (tenant_id = current_tenant_id());

CREATE POLICY tenant_isolation_ranks ON ranks_config
    FOR ALL USING (tenant_id = current_tenant_id());

CREATE POLICY tenant_isolation_students ON students
    FOR ALL USING (tenant_id = current_tenant_id());

CREATE POLICY tenant_isolation_guardians ON guardians
    FOR ALL USING (tenant_id = current_tenant_id());

CREATE POLICY tenant_isolation_student_guardians ON student_guardians
    FOR ALL USING (tenant_id = current_tenant_id());

CREATE POLICY tenant_isolation_teachers ON teachers
    FOR ALL USING (tenant_id = current_tenant_id());

CREATE POLICY tenant_isolation_classes ON classes
    FOR ALL USING (tenant_id = current_tenant_id());

CREATE POLICY tenant_isolation_schedules ON class_schedules
    FOR ALL USING (tenant_id = current_tenant_id());

CREATE POLICY tenant_isolation_attendances ON attendances
    FOR ALL USING (tenant_id = current_tenant_id());

CREATE POLICY tenant_isolation_graduations ON student_graduations
    FOR ALL USING (tenant_id = current_tenant_id());

CREATE POLICY tenant_isolation_invoices ON invoices
    FOR ALL USING (tenant_id = current_tenant_id());

CREATE POLICY tenant_isolation_leads ON leads
    FOR ALL USING (tenant_id = current_tenant_id());

CREATE POLICY tenant_isolation_techniques ON techniques
    FOR ALL USING (tenant_id = current_tenant_id());

CREATE POLICY tenant_isolation_announcements ON announcements
    FOR ALL USING (tenant_id = current_tenant_id());

CREATE POLICY tenant_isolation_audit_logs ON audit_logs
    FOR ALL USING (tenant_id = current_tenant_id());

-- Índices de alta performance em tenant_id
CREATE INDEX IF NOT EXISTS idx_users_tenant_id ON app_users(tenant_id);
CREATE INDEX IF NOT EXISTS idx_modalities_tenant_id ON modalities(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ranks_tenant_id ON ranks_config(tenant_id);
CREATE INDEX IF NOT EXISTS idx_students_tenant_id ON students(tenant_id);
CREATE INDEX IF NOT EXISTS idx_teachers_tenant_id ON teachers(tenant_id);
CREATE INDEX IF NOT EXISTS idx_classes_tenant_id ON classes(tenant_id);
CREATE INDEX IF NOT EXISTS idx_attendances_tenant_id ON attendances(tenant_id, session_date);
CREATE INDEX IF NOT EXISTS idx_invoices_tenant_id ON invoices(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_leads_tenant_id ON leads(tenant_id);
