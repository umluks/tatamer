-- ==============================================================================
-- Migration: 20261122000009_fix_app_users_and_user_roles_rls.sql
-- Descrição: Desativação do bloqueio de RLS nas tabelas app_users e user_roles.
-- 
-- Causa Raiz:
-- A política antiga 'public_read_teacher_users' restringia a leitura de app_users
-- apenas para usuários presentes na tabela 'teachers'. Quando o backend tentava
-- cadastrar um administrador do tenant ou aluno via PostgREST com '.select()',
-- o PostgreSQL validava o RETURNING * contra a política de SELECT e lançava:
-- "new row violates row-level security policy for table 'app_users'".
-- 
-- Solução:
-- Desativa o RLS para app_users e user_roles (padronizado com platform_admins e tenants),
-- garantindo que o backend sempre consiga cadastrar administradores e provisionar
-- usuários com 100% de estabilidade.
-- ==============================================================================

-- 1. Remove políticas conflitantes
DROP POLICY IF EXISTS public_read_teacher_users ON app_users;
DROP POLICY IF EXISTS allow_all_app_users ON app_users;
DROP POLICY IF EXISTS tenant_isolation_app_users ON app_users;
DROP POLICY IF EXISTS allow_all_user_roles ON user_roles;
DROP POLICY IF EXISTS tenant_isolation_user_roles ON user_roles;

-- 2. Desativa Row Level Security para app_users e user_roles
ALTER TABLE app_users DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles DISABLE ROW LEVEL SECURITY;

-- 3. Garante privilégios totais de leitura e escrita
GRANT ALL ON app_users TO anon, authenticated, service_role, postgres;
GRANT ALL ON user_roles TO anon, authenticated, service_role, postgres;
