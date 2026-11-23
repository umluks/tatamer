-- Migration: 20261122000010_add_password_hash_to_tenant_applications.sql
-- Descrição: Adiciona coluna password_hash na tabela tenant_applications para armazenar a senha do proprietário no cadastro.

ALTER TABLE tenant_applications ADD COLUMN IF NOT EXISTS password_hash TEXT;
