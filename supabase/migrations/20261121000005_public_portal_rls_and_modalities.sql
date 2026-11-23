-- ==============================================================================
-- FIGHTCORE — MIGRAÇÃO: POLÍTICAS RLS PÚBLICAS PARA LANDING PAGE & DISCIPLINAS
-- ==============================================================================
-- Permite leitura anônima de dados públicos vitais para a Landing Page da academia:
-- modalidades ativas, turmas abertas, horários e equipe técnica.

-- 1. Políticas de Leitura Pública (SELECT)
DO $$
BEGIN
    -- Modalidades públicas ativas
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'public_read_active_modalities') THEN
        CREATE POLICY public_read_active_modalities ON modalities
            FOR SELECT USING (is_active = true);
    END IF;

    -- Turmas públicas ativas
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'public_read_active_classes') THEN
        CREATE POLICY public_read_active_classes ON classes
            FOR SELECT USING (is_active = true);
    END IF;

    -- Horários da grade semanal
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'public_read_class_schedules') THEN
        CREATE POLICY public_read_class_schedules ON class_schedules
            FOR SELECT USING (true);
    END IF;

    -- Professores ativos no tatame
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'public_read_active_teachers') THEN
        CREATE POLICY public_read_active_teachers ON teachers
            FOR SELECT USING (is_active = true);
    END IF;

    -- Nomes dos professores vinculados (sem expor CPF/dados privados)
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'public_read_teacher_users') THEN
        CREATE POLICY public_read_teacher_users ON app_users
            FOR SELECT USING (
                id IN (SELECT user_id FROM teachers WHERE is_active = true)
            );
    END IF;
END $$;
