# Quality Gates & Critérios de Conclusão de Tarefas

## Critérios Obrigatórios para Conclusão
Nenhuma tarefa ou implementação poderá ser considerada concluída por qualquer agente sem que atenda aos 5 Quality Gates abaixo:

1. **Gate 1 — Integridade de Tipagem & Testes de Domínio:**
   - `npm run typecheck`, `npm test` e `npm run harness:gate -- --fast` devem encerrar com código `0`.
2. **Gate 2 — Sucesso de Build de Produção:**
   - O comando `npm run build` deve compilar com código de saída `0` sempre que houver alterações em rotas, componentes de UI, configuração ou dependências.
3. **Gate 3 — Isolamento Multi-Tenant Inviolável:**
   - Toda alteração que toca dados deve garantir que `tenant_id` seja respeitado via RLS (`withTenantDb` / políticas `USING + WITH CHECK`) e validado no servidor via `src/lib/rbac.ts`.
4. **Gate 4 — Sincronização de Documentação:**
   - Alterações de endpoints, tabelas, governança ou regras de negócio devem ser refletidas em `README.md`, `docs/architecture/` e `.gemini/memory/active-context.md`.
5. **Gate 5 — Evidências Verificáveis:**
   - O relatório final deve citar apenas comandos executados e saídas reais observadas após a última edição, nunca resultados presumidos.
