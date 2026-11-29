-- ==============================================================================
-- FIGHTCORE — EXPANDIR CHECKIN_METHOD EM ATTENDANCES E POLÍTICAS
-- ==============================================================================

DO $$
BEGIN
    -- Remove o check constraint antigo se existir
    IF EXISTS (
        SELECT 1 FROM information_schema.constraint_column_usage 
        WHERE table_name = 'attendances' AND constraint_name = 'attendances_checkin_method_check'
    ) THEN
        ALTER TABLE attendances DROP CONSTRAINT attendances_checkin_method_check;
    END IF;

    -- Adiciona o novo check constraint permitindo métodos adicionais como external_guest_class e student_app
    ALTER TABLE attendances 
    ADD CONSTRAINT attendances_checkin_method_check 
    CHECK (checkin_method IN ('qr_code', 'manual', 'teacher_app', 'external_guest_class', 'student_app'));
END $$;
