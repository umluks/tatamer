-- ==============================================================================
-- FIGHTCORE — SEED DE CONHECIMENTO BASE (RAG KNOWLEDGE BASE)
-- ==============================================================================

INSERT INTO knowledge_chunks (category, title, content, metadata)
VALUES
(
    'martial_arts_rules',
    'Sistema Oficial de Graduação do Jiu-Jitsu (IBJJF / CBJJ)',
    'No Jiu-Jitsu brasileiro, as graduações de adultos (a partir de 16 anos) seguem a ordem: Branca, Azul (mínimo 2 anos de carência), Roxa (mínimo 1,5 anos), Marrom (mínimo 1 ano) e Preta. A faixa preta pode ser obtida a partir dos 19 anos. Para menores de 16 anos, utiliza-se o sistema infantil: Branca, Cinza, Amarela, Laranja e Verde, cada uma com variações de faixa lisa, com lista branca e com lista preta.',
    '{"sport": "bjj", "federation": "IBJJF", "age_groups": ["adult", "kids"]}'::jsonb
),
(
    'martial_arts_rules',
    'Sistema de Graduação do Judô (CBJ / IJF)',
    'O Judô utiliza o sistema de Kyus (graus de aprendizagem) e Dans (graus de mestria). Para adultos, os Kyus são: Branca (7º Kyu), Cinza (6º Kyu opcional), Azul (5º Kyu), Amarela (4º Kyu), Laranja (3º Kyu), Verde (2º Kyu) e Roxa/Marrom (1º Kyu), culminando na Faixa Preta (Sho-Dan).',
    '{"sport": "judo", "federation": "IJF", "age_groups": ["adult", "kids"]}'::jsonb
),
(
    'martial_arts_rules',
    'Sistema de Graduação do Muay Thai (Prajied / Kruang)',
    'No Muay Thai tradicional ocidentalizado e nas federações brasileiras (CBMT / WMBF), a evolução é indicada pelo Prajied (braçadeira) nas cores: Branco, Branco/Amarelo, Amarelo, Amarelo/Laranja, Laranja, Verde, Azul, Castanho, Vermelho (Instrutor) e Prata/Ouro (Mestre/Grão-Mestre).',
    '{"sport": "muay_thai", "federation": "CBMT", "age_groups": ["adult"]}'::jsonb
),
(
    'saas_architecture',
    'Isolamento Multi-Tenant do FightCore',
    'O FightCore utiliza isolamento de dados a nível de banco de dados via PostgreSQL Row Level Security (RLS). Cada tabela pertencente a uma academia possui a coluna tenant_id. A função current_tenant_id() valida a sessão e garante que nenhuma academia consiga acessar dados de outra.',
    '{"system": "fightcore", "topic": "multi_tenancy", "security": "RLS"}'::jsonb
),
(
    'faq',
    'Pagamentos e Mensalidades com PIX Direto',
    'O FightCore não cobra taxas de intermediação bancária sobre as mensalidades dos alunos. A academia cadastra sua chave PIX e o sistema gera automaticamente o código BR Code oficial do Banco Central com o valor exato preenchido. O administrador realiza a baixa manual em um clique após confirmar o recebimento na sua conta bancária.',
    '{"feature": "financial", "payment_method": "pix_direct"}'::jsonb
);
