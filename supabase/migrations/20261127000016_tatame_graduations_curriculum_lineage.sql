-- ==============================================================================
-- FIGHTCORE — TATAME CORE: GRADUATION READINESS, CURRICULUM & LINEAGE
-- ==============================================================================

-- 1. Linhagem Marcial da Academia (Tenants)
ALTER TABLE tenants 
ADD COLUMN IF NOT EXISTS master_lineage JSONB DEFAULT '[]'::jsonb;

-- 2. Matriz Curricular & Árvore de Técnicas (Techniques)
ALTER TABLE techniques 
ADD COLUMN IF NOT EXISTS curriculum_family TEXT DEFAULT 'Fundamentos',
ADD COLUMN IF NOT EXISTS difficulty_level TEXT DEFAULT 'Iniciante';

-- 3. Eventos e Cerimônias de Graduação em Lote
CREATE TABLE IF NOT EXISTS graduation_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    event_date DATE NOT NULL DEFAULT CURRENT_DATE,
    modality_id UUID REFERENCES modalities(id) ON DELETE SET NULL,
    master_name TEXT,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'completed', 'cancelled')),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Alunos Vinculados ao Evento de Graduação
CREATE TABLE IF NOT EXISTS graduation_event_students (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    event_id UUID NOT NULL REFERENCES graduation_events(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    modality_id UUID NOT NULL REFERENCES modalities(id) ON DELETE CASCADE,
    target_rank_id UUID NOT NULL REFERENCES ranks_config(id) ON DELETE CASCADE,
    target_stripes INT NOT NULL DEFAULT 0,
    is_approved BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(event_id, student_id)
);

-- 5. Row Level Security (RLS) Multi-Tenant
ALTER TABLE graduation_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE graduation_event_students ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'graduation_events' AND policyname = 'tenant_isolation_graduation_events'
    ) THEN
        CREATE POLICY tenant_isolation_graduation_events ON graduation_events
            FOR ALL USING (tenant_id = current_tenant_id());
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'graduation_event_students' AND policyname = 'tenant_isolation_graduation_event_students'
    ) THEN
        CREATE POLICY tenant_isolation_graduation_event_students ON graduation_event_students
            FOR ALL USING (tenant_id = current_tenant_id());
    END IF;
END $$;

-- 6. Índices de Alta Performance
CREATE INDEX IF NOT EXISTS idx_grad_events_tenant_id ON graduation_events(tenant_id);
CREATE INDEX IF NOT EXISTS idx_grad_event_students_event_id ON graduation_event_students(event_id);
CREATE INDEX IF NOT EXISTS idx_grad_event_students_tenant_id ON graduation_event_students(tenant_id);
