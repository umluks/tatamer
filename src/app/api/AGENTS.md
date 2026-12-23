# Regras de API & Multi-Tenancy (`src/app/api/`) — TATAMER

Estas diretrizes aplicam-se automaticamente a todos os Route Handlers em `src/app/api/`.

1. **Isolamento de Tenant no Servidor:** Nunca confie em `tenantId`, `role` ou `userId` enviados no body/query sem validar a sessão no servidor via `src/lib/rbac.ts` (`checkTenantAccess`, `checkFinancialAccess`, `checkStudentAccess`, `checkGuardianAccess`, `checkSuperAdminAccess`).
2. **Acesso ao Banco:** Prefira `withTenantDb(tenantId, fn)` (`src/lib/db.ts`) para operações de tenant com PostgreSQL RLS ativo. Quando usar `createAdminClient()`, documente a justificativa e aplique obrigatoriamente `.eq("tenant_id", tenantId)` em todas as consultas/mutações.
3. **Validação de Entrada:** Valide payloads de entrada com schemas `zod` (retornando HTTP `400` claro em caso de erro) e aplique `checkRateLimit` (`src/lib/rateLimit.ts`) em endpoints públicos, autenticação e IA.
4. **Exportação Dinâmica & Erros:** Rotas que leem cookies, headers ou parâmetros dinâmicos devem declarar `export const dynamic = "force-dynamic";` e nunca expor stack traces ou segredos nas respostas HTTP.
5. **Proteção LGPD em Rotas de IA:** Antes de chamar `MultiLLMService`, não inclua dados pessoais identificáveis desnecessários (CPF, e-mail, telefone ou texto bruto de fichas médicas) nos prompts enviados a provedores externos.
