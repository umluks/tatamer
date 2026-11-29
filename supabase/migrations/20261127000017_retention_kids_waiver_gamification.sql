-- ==============================================================================
-- FIGHTCORE — RETENÇÃO INTELIGENTE, BOLETIM KIDS & TERMO COM ASSINATURA TOUCH
-- ==============================================================================

-- 1. Campos de Termo de Responsabilidade / Assinatura Touch e Retenção em Students
ALTER TABLE students
ADD COLUMN IF NOT EXISTS waiver_signed_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS waiver_signature TEXT,
ADD COLUMN IF NOT EXISTS last_retention_contact_at TIMESTAMP WITH TIME ZONE;

-- 2. Tabela de Boletins Marciais Infantis (Kids Evaluations)
CREATE TABLE IF NOT EXISTS kids_evaluations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    teacher_id UUID REFERENCES teachers(id) ON DELETE SET NULL,
    evaluation_date DATE NOT NULL DEFAULT CURRENT_DATE,
    period_label TEXT NOT NULL DEFAULT '1º Ciclo',
    discipline_score INT NOT NULL DEFAULT 5 CHECK (discipline_score BETWEEN 1 AND 5),
    respect_score INT NOT NULL DEFAULT 5 CHECK (respect_score BETWEEN 1 AND 5),
    focus_score INT NOT NULL DEFAULT 5 CHECK (focus_score BETWEEN 1 AND 5),
    teamwork_score INT NOT NULL DEFAULT 5 CHECK (teamwork_score BETWEEN 1 AND 5),
    teacher_feedback TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Row Level Security (RLS) Multi-Tenant
ALTER TABLE kids_evaluations ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'kids_evaluations' AND policyname = 'tenant_isolation_kids_evaluations'
    ) THEN
        CREATE POLICY tenant_isolation_kids_evaluations ON kids_evaluations
            FOR ALL USING (tenant_id = current_tenant_id());
    END IF;
END $$;

-- 4. Índices de Alta Performance
CREATE INDEX IF NOT EXISTS idx_kids_eval_tenant_id ON kids_evaluations(tenant_id);
CREATE INDEX IF NOT EXISTS idx_kids_eval_student_id ON kids_evaluations(student_id);
