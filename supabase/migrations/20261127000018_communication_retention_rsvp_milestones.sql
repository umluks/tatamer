-- ==============================================================================
-- FIGHTCORE — COMUNICAÇÃO AVANÇADA, RSVP DE EVENTOS & RETENÇÃO (30 DIAS)
-- ==============================================================================

-- 1. Suporte a Eventos e RSVP nos Comunicados
ALTER TABLE announcements 
ADD COLUMN IF NOT EXISTS has_rsvp BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS event_date DATE;

-- 2. Tabela de Confirmações de Presença (RSVP) em Eventos e Seminários
CREATE TABLE IF NOT EXISTS announcement_rsvps (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    announcement_id UUID NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    status TEXT NOT NULL CHECK (status IN ('going', 'not_going', 'maybe')),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(announcement_id, student_id)
);

-- 3. Histórico da Régua de Retenção Anti-Desistência
CREATE TABLE IF NOT EXISTS retention_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    days_absent INT NOT NULL DEFAULT 30,
    channel TEXT NOT NULL DEFAULT 'whatsapp' CHECK (channel IN ('whatsapp', 'push', 'email', 'all')),
    message_sent TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Habilitação de RLS Multi-Tenant
ALTER TABLE announcement_rsvps ENABLE ROW LEVEL SECURITY;
ALTER TABLE retention_logs ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'announcement_rsvps' AND policyname = 'tenant_isolation_announcement_rsvps'
    ) THEN
        CREATE POLICY tenant_isolation_announcement_rsvps ON announcement_rsvps
            FOR ALL
            USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'retention_logs' AND policyname = 'tenant_isolation_retention_logs'
    ) THEN
        CREATE POLICY tenant_isolation_retention_logs ON retention_logs
            FOR ALL
            USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);
    END IF;
END $$;
