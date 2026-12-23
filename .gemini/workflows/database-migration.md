# Workflow: Migração de Banco de Dados (Database Migration)

## Protocolo de Execução
1. **Modelagem Prévia:** Projetar colunas, tipos primitivos estritos e restrições de integridade referencial.
2. **Garantia Multi-Tenant:**
   - Adicionar coluna `tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE` se a tabela for de academia.
   - Ativar `ALTER TABLE <nome> ENABLE ROW LEVEL SECURITY;`.
   - Criar política de isolamento `CREATE POLICY tenant_isolation_<nome> ON <nome> FOR ALL USING (tenant_id = current_tenant_id());`.
   - Criar índice de performance `CREATE INDEX idx_<nome>_tenant_id ON <nome>(tenant_id);`.
3. **Idempotência:** Usar `CREATE TABLE IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`.
4. **Aplicação Controlada:** Aplicar a migração no Supabase Cloud (CLI ou SQL Editor mediante aprovação), validar com `npm run harness:schema` e `npm run harness:rls` e atualizar `docs/architecture/DATABASE_SCHEMA.md` e `.gemini/knowledge/database-schema-migrations.md`.
