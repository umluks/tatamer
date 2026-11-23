-- ==============================================================================
-- FIGHTCORE — ADICIONA COLUNA DE FOTO / AVATAR PARA ALUNOS E USUÁRIOS
-- ==============================================================================

ALTER TABLE students ADD COLUMN IF NOT EXISTS photo_url TEXT;
ALTER TABLE app_users ADD COLUMN IF NOT EXISTS avatar_url TEXT;
