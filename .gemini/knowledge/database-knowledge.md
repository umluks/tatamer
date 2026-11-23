# Base de Conhecimento: Modelo de Banco de Dados

## Regras de Integridade
- Todas as chaves primárias são do tipo `UUID` com geração automática via `uuid_generate_v4()`.
- O isolamento multi-tenant reside na coluna `tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE`.
- As tabelas globais da plataforma (`subscription_plans`, `platform_admins`, `tenant_applications`, `tenants`) não possuem RLS ativado ou possuem políticas públicas controladas.
- As buscas semânticas de IA utilizam a extensão `vector` na tabela `knowledge_chunks` com índice HNSW de cosseno (`<=>`).
