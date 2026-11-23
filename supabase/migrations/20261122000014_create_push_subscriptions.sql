-- ==============================================================================
-- FIGHTCORE — TABELA DE INSCRIÇÕES DE NOTIFICAÇÕES WEB PUSH (PWA)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS push_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID REFERENCES app_users(id) ON DELETE CASCADE,
    endpoint TEXT NOT NULL UNIQUE,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices de alta performance para busca e disparo multi-tenant
CREATE INDEX IF NOT EXISTS idx_push_sub_tenant ON push_subscriptions(tenant_id);
CREATE INDEX IF NOT EXISTS idx_push_sub_user ON push_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_push_sub_endpoint ON push_subscriptions(endpoint);

-- Habilita Row Level Security
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS
DROP POLICY IF EXISTS "push_subscriptions_tenant_isolation" ON push_subscriptions;
CREATE POLICY "push_subscriptions_tenant_isolation" ON push_subscriptions
    FOR ALL
    USING (
        tenant_id IS NULL OR 
        tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    );

-- Permissões
GRANT ALL ON push_subscriptions TO authenticated;
GRANT ALL ON push_subscriptions TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON push_subscriptions TO anon;
