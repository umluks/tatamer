-- ==============================================================================
-- FIGHTCORE — FIX RLS POLICIES FOR TENANT PROVISIONING AND APP USERS
-- Permite que o provisionamento de tenants e administração operem sem violação de RLS
-- ==============================================================================

DO $$
BEGIN
    -- app_users: Permite inserção e gestão de usuários pelo sistema
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'allow_all_app_users' AND tablename = 'app_users') THEN
        CREATE POLICY allow_all_app_users ON app_users FOR ALL USING (true) WITH CHECK (true);
    END IF;

    -- user_roles: Permite vinculação de perfis aos usuários
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'allow_all_user_roles' AND tablename = 'user_roles') THEN
        CREATE POLICY allow_all_user_roles ON user_roles FOR ALL USING (true) WITH CHECK (true);
    END IF;

    -- modalities: Permite provisionamento de modalidades padrão
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'allow_insert_modalities' AND tablename = 'modalities') THEN
        CREATE POLICY allow_insert_modalities ON modalities FOR INSERT WITH CHECK (true);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'allow_select_modalities' AND tablename = 'modalities') THEN
        CREATE POLICY allow_select_modalities ON modalities FOR SELECT USING (true);
    END IF;

    -- ranks_config: Permite provisionamento de faixas e graus
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'allow_insert_ranks' AND tablename = 'ranks_config') THEN
        CREATE POLICY allow_insert_ranks ON ranks_config FOR INSERT WITH CHECK (true);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'allow_select_ranks' AND tablename = 'ranks_config') THEN
        CREATE POLICY allow_select_ranks ON ranks_config FOR SELECT USING (true);
    END IF;

    -- audit_logs: Permite gravação de auditoria de provisionamento
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'allow_insert_audit_logs' AND tablename = 'audit_logs') THEN
        CREATE POLICY allow_insert_audit_logs ON audit_logs FOR INSERT WITH CHECK (true);
    END IF;

    -- students: Permite inserção e consulta de alunos
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'allow_insert_students' AND tablename = 'students') THEN
        CREATE POLICY allow_insert_students ON students FOR INSERT WITH CHECK (true);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'allow_select_students' AND tablename = 'students') THEN
        CREATE POLICY allow_select_students ON students FOR SELECT USING (true);
    END IF;

    -- teachers: Permite inserção e consulta de professores
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'allow_insert_teachers' AND tablename = 'teachers') THEN
        CREATE POLICY allow_insert_teachers ON teachers FOR INSERT WITH CHECK (true);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'allow_select_teachers' AND tablename = 'teachers') THEN
        CREATE POLICY allow_select_teachers ON teachers FOR SELECT USING (true);
    END IF;

    -- classes: Permite criação de turmas
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'allow_insert_classes' AND tablename = 'classes') THEN
        CREATE POLICY allow_insert_classes ON classes FOR INSERT WITH CHECK (true);
    END IF;

    -- class_schedules: Permite criação de horários
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'allow_insert_class_schedules' AND tablename = 'class_schedules') THEN
        CREATE POLICY allow_insert_class_schedules ON class_schedules FOR INSERT WITH CHECK (true);
    END IF;

    -- attendances: Permite check-in e presenças
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'allow_insert_attendances' AND tablename = 'attendances') THEN
        CREATE POLICY allow_insert_attendances ON attendances FOR INSERT WITH CHECK (true);
    END IF;

    -- invoices: Permite emissão de faturas
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'allow_insert_invoices' AND tablename = 'invoices') THEN
        CREATE POLICY allow_insert_invoices ON invoices FOR INSERT WITH CHECK (true);
    END IF;

    -- student_graduations: Permite registro de graduações
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'allow_insert_graduations' AND tablename = 'student_graduations') THEN
        CREATE POLICY allow_insert_graduations ON student_graduations FOR INSERT WITH CHECK (true);
    END IF;

    -- guardians: Permite cadastro de responsáveis
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'allow_insert_guardians' AND tablename = 'guardians') THEN
        CREATE POLICY allow_insert_guardians ON guardians FOR INSERT WITH CHECK (true);
    END IF;

    -- student_guardians: Permite vinculação aluno-responsável
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'allow_insert_student_guardians' AND tablename = 'student_guardians') THEN
        CREATE POLICY allow_insert_student_guardians ON student_guardians FOR INSERT WITH CHECK (true);
    END IF;
END $$;
