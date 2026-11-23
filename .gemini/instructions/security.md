# 🛡️ Diretrizes Invioláveis de Segurança & Governança — FightCore

Este documento estabelece os **20 Pilares Fundamentais de Segurança** que devem ser rigorosamente respeitados em qualquer implementação, alteração de código, migração de banco de dados ou provisionamento de serviços no ecossistema FightCore.

---

## 1. Esconda as Chaves de API
- Chaves de serviço, segredos de provedores de e-mail (Resend, SMTP), chaves privadas e credenciais nunca devem ter o prefixo `NEXT_PUBLIC_`.
- Residem exclusivamente no ambiente do servidor (`.env.local` e cofres de segredos do ambiente de produção).

## 2. Limpe Segredos do Git
- O arquivo `.gitignore` deve proibir estritamente `.env`, `.env.local`, `.env.production` e arquivos de credenciais.
- Nunca faça commit de tokens, senhas ou strings de conexão no histórico do Git. Se algum segredo for comitado acidentalmente, realize revogação imediata.

## 3. Use a Chave Pública do Banco no Cliente
- No frontend (navegador/PWA), apenas a chave pública anônima (`NEXT_PUBLIC_SUPABASE_ANON_KEY`) é permitida.
- Operações de service role e mutações privilegiadas acontecem única e exclusivamente dentro dos Route Handlers de API no Next.js.

## 4. Ative e Respeite o RLS (Row Level Security)
- O PostgreSQL deve manter isolamento de dados com políticas RLS ativas para acessos diretos.
- Nenhuma operação pode expor dados de um dojo para outro.

## 5. Criptografe Dados Sensíveis
- Dados sensíveis em trânsito devem trafegar obrigatoriamente sobre TLS 1.3 / HTTPS.
- Dados em repouso no Supabase contam com criptografia de disco AES-256 e segredos sob criptografia do Vault.

## 6. Autenticação Exclusiva no Servidor
- Toda validação de identidade (tokens JWT, cookies de sessão de Super Admin e Tenant Admin) é realizada no servidor através de rotas `/api/...` e Server Components.
- O cliente nunca pode ditar seu próprio nível de privilégio.

## 7. Trave o Acesso aos Registros (RBAC Estrito)
- Aplicação rigorosa do controle de acesso baseado em papéis:
  - `platform_admin`: Acesso exclusivo à governança global do SaaS (`/super-admin`).
  - `tenant_admin`: Gestão da sua academia específica.
  - `teacher`: Lançamento de presenças, turmas e técnicas atribuídas.
  - `student`: Visualização da sua jornada de treino, faturas e check-in.
  - `guardian`: Acompanhamento de atletas Kids vinculados.

## 8. Usuário A Não Edita Dados de Outro Usuário
- Isolamento horizontal estrito: qualquer mutação (UPDATE / DELETE) deve conter a cláusula `WHERE tenant_id = :tenantId AND id = :recordId`.
- Alunos e professores não podem alterar dados de terceiros.

## 9. Cookies de Sessão Seguros
- Cookies de autenticação (`fc_superadmin_token`, `fc_tenant_admin_token`) devem possuir:
  - `HttpOnly = true` (inibe roubo via XSS no JavaScript).
  - `Secure = true` (em ambientes de produção com HTTPS).
  - `SameSite = 'Lax'` (proteção contra CSRF).
  - `Path = '/'`.

## 10. Hash Forte nas Senhas
- Nunca armazene senhas em texto puro.
- Senhas são criptografadas com funções de derivação com salt individual (scrypt com custo de memória configurado ou bcrypt).

## 11. Limite de Tentativas (Rate Limiting)
- Endpoints de autenticação (`/api/admin/auth/login`, `/api/tenants/[slug]/admin-auth`) devem limitar tentativas excessivas para mitigar ataques de força bruta.

## 12. Proteção Contra Bots
- Formulários públicos de onboarding (`/cadastrar-academia`) e leads comerciais contam com validações de integridade, sanitização de requisições e proteção contra preenchimento automatizado abusivo.

## 13. Consultas Parametrizadas (Anti-SQL Injection)
- Proibida a interpolação direta de strings em queries SQL.
- Utilize sempre o query builder do Supabase ou parâmetros preparados (`$1, $2, ...`) em queries PostgreSQL.

## 14. Valide Toda Entrada (Schemas Zod)
- Toda rota de API deve validar o payload de entrada usando schemas estritos com `zod`, checando tipos, comprimentos, formato de e-mail, CPFs e limites numéricos antes de processar.

## 15. Escape Conteúdo do Usuário (Anti-XSS)
- Todo conteúdo inserido por usuários (nomes, comentários, mensagens de mural) deve ser escapado na renderização do React/Next.js ou sanitizado antes de exibição em HTML/e-mails.

## 16. Restrinja Uploads
- Validação no servidor do tipo MIME real do arquivo, extensão permitida (ex: `.png`, `.jpg`, `.pdf`) e limite rígido de tamanho (ex: máximo 5 MB para imagens, 10 MB para diplomas) no Supabase Storage.

## 17. Backup Automático do Banco de Dados
- O PostgreSQL do Supabase opera com rotina de snapshots diários automatizados e suporte a Point-in-Time Recovery (PITR) para recuperação rápida em caso de desastres.

## 18. Cabeçalhos de Segurança HTTP
- Configuração de headers no `next.config.ts`:
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `X-XSS-Protection: 1; mode=block`
  - `Referrer-Policy: strict-origin-when-cross-origin`

## 19. Force HTTPS
- Tráfego HTTP é redirecionado compulsoriamente para HTTPS, com cabeçalho HSTS (`Strict-Transport-Security`) ativado em produção.

## 20. Atualize as Dependências Regularmente
- Auditoria contínua de vulnerabilidades conhecidas com `npm audit` e manutenção preventiva das bibliotecas de runtime.
