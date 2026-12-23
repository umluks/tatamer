# Regras de Multi-Tenancy & Segurança — TATAMER

1. Toda nova tabela relacional associada a uma academia deve conter `tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE` e índice em `tenant_id`.
2. Ative `ENABLE ROW LEVEL SECURITY` imediatamente após criar a tabela, com política estrita `USING (tenant_id = public.current_tenant_id())` e `WITH CHECK (tenant_id = public.current_tenant_id())`.
3. Rotas de API em `src/app/api/tenants/[slug]/` devem resolver e validar `tenant_id`, sessão e RBAC no servidor (`src/lib/rbac.ts`), nunca confiando em parâmetros enviados pelo cliente.
4. Nunca insira senhas, tokens, JWT secrets ou chaves de API hardcoded no código-fonte ou em arquivos versionados.
