-- Migration: 20261122000013_add_must_change_password_to_app_users.sql
-- Descrição: Adiciona coluna must_change_password para forçar a redefinição de senha no primeiro acesso de alunos e usuários cadastrados.

ALTER TABLE app_users ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN DEFAULT FALSE;
