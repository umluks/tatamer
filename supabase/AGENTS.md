# Regras de Banco de Dados & Migrations (`supabase/`) — TATAMER

Estas diretrizes aplicam-se automaticamente a todas as migrations e arquivos SQL em `supabase/`.

1. **Idempotência Obrigatória:** Use `CREATE TABLE IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS` e `DROP POLICY IF EXISTS` antes de recriar políticas.
2. **Multi-Tenancy e RLS Estrito:** Toda nova tabela associada a uma academia deve conter:
   - `tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE`
   - Índice em `tenant_id` (ou índice composto começando por `tenant_id`)
   - `ALTER TABLE public.<tabela> ENABLE ROW LEVEL SECURITY;`
   - Política estrita com `USING (tenant_id = public.current_tenant_id())` e `WITH CHECK (tenant_id = public.current_tenant_id())`
   - Nunca criar políticas permissivas `USING (true)` ou `WITH CHECK (true)` em tabelas privadas e revogar privilégios desnecessários de `anon`.
3. **Infraestrutura:** O banco oficial é o Supabase Cloud (PostgreSQL 17 + `pgvector`). Não introduzir container PostgreSQL local.
4. **Sincronização Documental:** Toda nova tabela ou alteração de coluna deve atualizar `.gemini/knowledge/database-schema-migrations.md` e `docs/architecture/DATABASE_SCHEMA.md`.
