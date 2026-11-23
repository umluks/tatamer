-- Adiciona avatar_url e cpf na tabela platform_admins
ALTER TABLE platform_admins ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE platform_admins ADD COLUMN IF NOT EXISTS cpf TEXT;
