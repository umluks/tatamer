# ⚠️ TATAMER — TECHNICAL DEBT & RISK INVENTORY
**Mapeamento de Dívidas Técnicas, Riscos e Ações Mitigadoras**
<!-- Revisado em 2026-12-21 -->

---

## 1. Inventário de Débitos Técnicos Identificados

| ID | Área | Descrição do Débito | Impacto | Ação Mitigadora Proposta |
|---|---|---|---|---|
| **TD-01** | Testes & Validação | Suíte unitária/domínio já ativa via `node:test` (`scripts/tests/tatamer-core.test.mjs`, 9 testes), porém sem testes de integração/E2E automatizados (ex.: Playwright) e sem validação cruzada Tenant A vs. Tenant B no `harness:rls`. | Médio | Expandir `validate-rls-isolation.ts` para isolamento cruzado entre tenants e adicionar testes de integração para fluxos críticos. |
| **TD-02** | Tipagem & Contratos | Chamadas ao Supabase ainda sem tipos gerados (`Database` type) e apenas `1/86` rotas de API usa validação `zod` explícita. | Médio | Adotar schemas `zod` nas rotas de mutação (`POST`/`PUT`/`PATCH`) e gerar tipos `Database` via Supabase CLI. |
| **TD-03** | Isolamento RLS em Runtime | Uso predominante de `createAdminClient()` (256 referências em `src/`) frente a `withTenantDb()` (54 referências), exigindo disciplina manual em filtros `.eq("tenant_id", ...)`. | Alto | Migrar gradualmente os serviços de tenant para `withTenantDb()` e auditar usos restantes de `service_role`. |
| **TD-04** | Notificações & Storage | Push Notifications/e-mails operam com fallbacks locais quando chaves externas não estão configuradas; parte do legado usa Data URLs além de `tenant_media`. | Baixo | Consolidar uploads em `tenant_media`/Supabase Storage e monitorar entrega de notificações em produção. |
| **TD-05** | Ambiente Git / Drive | O repositório local sob `G:\Meu Drive\...` apresenta objetos de árvore ausentes (`.git` afetado por sincronização em nuvem) e lentidão extrema no `eslint`. | Alto | Manter o clone de trabalho ativo em diretório NTFS local sem sincronização do Google Drive sobre `.git` e `node_modules`. |

---

## 2. Riscos Arquiteturais Monitorados
1. **Conexões com PostgreSQL:** O Next.js Serverless pode abrir muitas conexões simultâneas se queries via `pg` forem executadas sem controle. O pool global em `src/lib/db.ts` (`max: 10`) e o uso de PostgREST atenuam esse risco.
2. **Privacidade LGPD em IA:** Garantir sanitização de PII (nomes completos, CPF e notas médicas sensíveis) antes de enviar prompts a provedores externos em `MultiLLMService`.
3. **Observabilidade de Custos de IA:** Implementar persistência de consumo de tokens/custo por `tenant_id` antes de ampliar funcionalidades de IA no produto.
