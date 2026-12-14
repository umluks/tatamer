-- ==============================================================================
-- TATAMER — ENSURE DEFAULT SUPER ADMIN (admin@tatamer.com.br / Brasil123)
-- ==============================================================================

-- Garante extensão pgcrypto
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Cria ou atualiza o usuário Super Admin padrão da plataforma
INSERT INTO platform_admins (email, full_name, cpf, password_hash, mfa_enabled)
VALUES (
    'admin@tatamer.com.br',
    'Super Admin TATAMER',
    '01334314101',
    crypt('Brasil123', gen_salt('bf')),
    false
)
ON CONFLICT (email) DO UPDATE 
SET 
    full_name = EXCLUDED.full_name,
    cpf = COALESCE(EXCLUDED.cpf, platform_admins.cpf),
    password_hash = crypt('Brasil123', gen_salt('bf')),
    mfa_enabled = false;
