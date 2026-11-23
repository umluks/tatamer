# Diretrizes de Segurança & Row Level Security (RLS)

## 1. Ativação de RLS
Todas as tabelas que contêm dados específicos de uma academia devem:
1. Possuir a coluna `tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE`.
2. Executar `ALTER TABLE <tabela> ENABLE ROW LEVEL SECURITY;`.
3. Conter uma política estrita:
```sql
CREATE POLICY tenant_isolation_<tabela> ON <tabela>
    FOR ALL USING (tenant_id = current_tenant_id());
```

## 2. Índices de Isolamento
Cada tabela de tenant deve ter um índice composto ou simples em `tenant_id` para garantir buscas O(log N) em bancos com milhões de registros.
Exemplo: `CREATE INDEX idx_<tabela>_tenant_id ON <tabela>(tenant_id);`

## 3. Prevenção de Vazamento de Dados (Anti Data-Leakage)
- Nas APIs do servidor, sempre passe o `tenant_id` validado nas queries.
- Não retorne objetos brutos com dados sensíveis de usuários para clientes frontend de alunos ou visitantes.
