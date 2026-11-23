# Regras de Multi-Tenancy & Segurança do FightCore

1. Toda nova tabela relacional associada a uma academia deve conter `tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE`.
2. A política RLS deve ser ativada imediatamente após a criação da tabela.
3. Requisições na API devem resolver o `tenant_id` no servidor, nunca confiando em parâmetros injetados pelo cliente sem autenticação.
