-- ==============================================================================
-- Migration: 20261122000008_create_portuguese_views.sql
-- Descrição: Criação de Views espelho em Português para todas as 22 tabelas do 
--            banco de dados FightCore.
--
-- Benefícios:
-- 1. Permite visualizar e consultar todas as tabelas em Português no Supabase Studio.
-- 2. Mantém 100% de compatibilidade com o código TypeScript existente.
-- 3. Respeita as políticas de RLS das tabelas base (security_invoker = true).
-- 4. Suporta operações automáticas de leitura e escrita (Updatable Views).
-- ==============================================================================

-- 1. Academias (tenants)
CREATE OR REPLACE VIEW academias WITH (security_invoker = true) AS
SELECT * FROM tenants;
COMMENT ON VIEW academias IS 'Visão em português da tabela tenants (Academias e Dojos credenciados)';

-- 2. Candidaturas de Academias (tenant_applications)
CREATE OR REPLACE VIEW candidaturas_academias WITH (security_invoker = true) AS
SELECT * FROM tenant_applications;
COMMENT ON VIEW candidaturas_academias IS 'Visão em português da tabela tenant_applications (Solicitações de credenciamento e onboarding)';

-- 3. Planos de Assinatura (subscription_plans)
CREATE OR REPLACE VIEW planos_assinatura WITH (security_invoker = true) AS
SELECT * FROM subscription_plans;
COMMENT ON VIEW planos_assinatura IS 'Visão em português da tabela subscription_plans (Planos Starter, Pro, Business)';

-- 4. Administradores da Plataforma (platform_admins)
CREATE OR REPLACE VIEW administradores_plataforma WITH (security_invoker = true) AS
SELECT * FROM platform_admins;
COMMENT ON VIEW administradores_plataforma IS 'Visão em português da tabela platform_admins (Super Admins da governança do FightCore)';

-- 5. Usuários do Sistema (app_users)
CREATE OR REPLACE VIEW usuarios WITH (security_invoker = true) AS
SELECT * FROM app_users;
COMMENT ON VIEW usuarios IS 'Visão em português da tabela app_users (Usuários autenticados no sistema)';

-- 6. Papéis de Usuários (user_roles)
CREATE OR REPLACE VIEW papeis_usuarios WITH (security_invoker = true) AS
SELECT * FROM user_roles;
COMMENT ON VIEW papeis_usuarios IS 'Visão em português da tabela user_roles (Papéis e permissões: tenant_admin, teacher, student, guardian)';

-- 7. Modalidades (modalities)
CREATE OR REPLACE VIEW modalidades WITH (security_invoker = true) AS
SELECT * FROM modalities;
COMMENT ON VIEW modalidades IS 'Visão em português da tabela modalities (Jiu-Jitsu, Judô, Muay Thai, Boxe, Karatê, MMA, etc.)';

-- 8. Configuração de Graduações e Faixas (ranks_config)
CREATE OR REPLACE VIEW configuracao_graduacoes WITH (security_invoker = true) AS
SELECT * FROM ranks_config;
COMMENT ON VIEW configuracao_graduacoes IS 'Visão em português da tabela ranks_config (Configuração de faixas, graus e carência)';

CREATE OR REPLACE VIEW faixas_config WITH (security_invoker = true) AS
SELECT * FROM ranks_config;
COMMENT ON VIEW faixas_config IS 'Sinônimo para configuracao_graduacoes';

-- 9. Alunos (students)
CREATE OR REPLACE VIEW alunos WITH (security_invoker = true) AS
SELECT * FROM students;
COMMENT ON VIEW alunos IS 'Visão em português da tabela students (Cadastro geral de alunos por academia)';

-- 10. Responsáveis (guardians)
CREATE OR REPLACE VIEW responsaveis WITH (security_invoker = true) AS
SELECT * FROM guardians;
COMMENT ON VIEW responsaveis IS 'Visão em português da tabela guardians (Pais e responsáveis financeiros/legais de alunos Kids)';

-- 11. Vínculo Alunos-Responsáveis (student_guardians)
CREATE OR REPLACE VIEW alunos_responsaveis WITH (security_invoker = true) AS
SELECT * FROM student_guardians;
COMMENT ON VIEW alunos_responsaveis IS 'Visão em português da tabela student_guardians (Associação de alunos aos seus responsáveis)';

-- 12. Professores e Instrutores (teachers)
CREATE OR REPLACE VIEW professores WITH (security_invoker = true) AS
SELECT * FROM teachers;
COMMENT ON VIEW professores IS 'Visão em português da tabela teachers (Mestres, professores e instrutores de tatame)';

-- 13. Turmas (classes)
CREATE OR REPLACE VIEW turmas WITH (security_invoker = true) AS
SELECT * FROM classes;
COMMENT ON VIEW turmas IS 'Visão em português da tabela classes (Turmas e aulas das modalidades)';

-- 14. Horários das Turmas (class_schedules)
CREATE OR REPLACE VIEW horarios_turmas WITH (security_invoker = true) AS
SELECT * FROM class_schedules;
COMMENT ON VIEW horarios_turmas IS 'Visão em português da tabela class_schedules (Grade semanal de dias e horários das aulas)';

-- 15. Presenças e Frequências (attendances)
CREATE OR REPLACE VIEW presencas WITH (security_invoker = true) AS
SELECT * FROM attendances;
COMMENT ON VIEW presencas IS 'Visão em português da tabela attendances (Chamadas e presenças de alunos no tatame)';

CREATE OR REPLACE VIEW frequencias WITH (security_invoker = true) AS
SELECT * FROM attendances;
COMMENT ON VIEW frequencias IS 'Sinônimo para presencas (frequência de treinos)';

-- 16. Graduações dos Alunos (student_graduations)
CREATE OR REPLACE VIEW graduacoes_alunos WITH (security_invoker = true) AS
SELECT * FROM student_graduations;
COMMENT ON VIEW graduacoes_alunos IS 'Visão em português da tabela student_graduations (Histórico de graduações e troca de faixas/graus)';

-- 17. Faturas e Mensalidades (invoices)
CREATE OR REPLACE VIEW faturas WITH (security_invoker = true) AS
SELECT * FROM invoices;
COMMENT ON VIEW faturas IS 'Visão em português da tabela invoices (Cobranças, faturas e controle de mensalidades PIX)';

-- 18. Leads e Potenciais Alunos (leads)
CREATE OR REPLACE VIEW potenciais_alunos WITH (security_invoker = true) AS
SELECT * FROM leads;
COMMENT ON VIEW potenciais_alunos IS 'Visão em português da tabela leads (Contatos comerciais capturados na landing page)';

-- 19. Técnicas e Grade Curricular (techniques)
CREATE OR REPLACE VIEW tecnicas WITH (security_invoker = true) AS
SELECT * FROM techniques;
COMMENT ON VIEW tecnicas IS 'Visão em português da tabela techniques (Currículo de técnicas marciais, posições e vídeos)';

-- 20. Comunicados e Avisos do Tatame (announcements)
CREATE OR REPLACE VIEW comunicados WITH (security_invoker = true) AS
SELECT * FROM announcements;
COMMENT ON VIEW comunicados IS 'Visão em português da tabela announcements (Mural de avisos e notificações da academia)';

-- 21. Logs de Auditoria (audit_logs)
CREATE OR REPLACE VIEW logs_auditoria WITH (security_invoker = true) AS
SELECT * FROM audit_logs;
COMMENT ON VIEW logs_auditoria IS 'Visão em português da tabela audit_logs (Histórico de eventos, segurança e disparos de e-mail)';

-- 22. Base de Conhecimento RAG / IA (knowledge_chunks)
CREATE OR REPLACE VIEW base_conhecimento_ia WITH (security_invoker = true) AS
SELECT * FROM knowledge_chunks;
COMMENT ON VIEW base_conhecimento_ia IS 'Visão em português da tabela knowledge_chunks (Fragmentos vetoriais e regras oficiais de luta)';
