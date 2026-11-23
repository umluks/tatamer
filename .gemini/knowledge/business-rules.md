# Base de Conhecimento: Regras de Negócio do FightCore

## 1. Onboarding & Aprovação
- O cadastro de uma nova academia não ativa o ambiente imediatamente.
- A solicitação entra em status `pending` na tabela `tenant_applications`.
- O Super Admin analisa os dados em `/super-admin` e clica em "Aprovar & Provisionar".
- O provisionamento cria o registro em `tenants`, provisiona o administrador em `app_users` e `user_roles`, e inicializa as modalidades padrão (BJJ, Muay Thai, Judô, Boxe).

## 2. Graduações & Diplomas
- O histórico de graduação registra data, professor graduador, faixa, graus e gera diploma em PDF vetorial.
- O download em lote gera um arquivo compactado `.zip` contendo os PDFs de todos os atletas graduados no exame.

## 3. Cobranças PIX
- A academia informa sua Chave PIX e nome do titular.
- As faturas geram o payload EMV oficial do Banco Central com o valor exato preenchido.
- A baixa é manual e auditada, liberando o gestor de qualquer taxa de gateway bancário.
