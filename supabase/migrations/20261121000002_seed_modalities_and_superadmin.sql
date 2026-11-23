-- ==============================================================================
-- FIGHTCORE — SEED INICIAL: PLANOS SAAS & SUPER ADMIN
-- ==============================================================================

-- 1. Inserção dos Planos Comerciais SaaS
INSERT INTO subscription_plans (name, slug, description, monthly_price, max_students, max_teachers, max_units, features)
VALUES 
(
    'Starter', 
    'starter', 
    'Para academias e dojos iniciando sua digitalização.', 
    149.00, 
    60, 
    3, 
    1, 
    '["Alunos e Matrículas", "Chamada de Tatame", "Controle de Frequência", "Landing Page Personalizada", "PWA Instalável"]'::jsonb
),
(
    'Pro', 
    'pro', 
    'A solução completa para academias em crescimento.', 
    279.00, 
    200, 
    8, 
    1, 
    '["Tudo do Starter", "Gestão Financeira & Mensalidades", "Emissão de Diplomas em PDF", "Biblioteca de Técnicas", "CRM de Aulas Experimentais", "Notificações In-App"]'::jsonb
),
(
    'Business', 
    'business', 
    'Para grandes academias e centros de treinamento.', 
    449.00, 
    500, 
    20, 
    3, 
    '["Tudo do Pro", "Multiunidades (até 3)", "Graduações Coletivas em Lote", "Relatórios Financeiros Avançados", "Contratos Digitais", "Push Notifications Nativas"]'::jsonb
),
(
    'Enterprise', 
    'enterprise', 
    'Para redes, franquias e federações de artes marciais.', 
    899.00, 
    9999, 
    999, 
    10, 
    '["Tudo do Business", "Unidades Ilimitadas", "Suporte Prioritário", "Auditoria Completa", "Domínio Próprio Customizado"]'::jsonb
)
ON CONFLICT (slug) DO NOTHING;

-- 2. Administrador Geral Padrão da Plataforma (Super Admin)
INSERT INTO platform_admins (email, full_name, cpf, password_hash, mfa_enabled)
VALUES 
(
    'admin@fightcore.com.br', 
    'Super Admin FightCore', 
    '01334314101',
    crypt('Brasil123', gen_salt('bf')), 
    false
)
ON CONFLICT (email) DO UPDATE
SET 
    password_hash = crypt('Brasil123', gen_salt('bf')),
    full_name = EXCLUDED.full_name;
