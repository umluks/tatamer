# Quality Gates & Critérios de Conclusão de Tarefas

## Critérios Obrigatórios para Conclusão
Nenhuma tarefa ou implementação poderá ser considerada concluída por qualquer agente sem que atenda aos 5 Quality Gates abaixo:

1. **Gate 1 — Integridade de Tipagem (TypeScript):**
   - Não conter erros de tipos no compilador.
2. **Gate 2 — Sucesso de Build de Produção:**
   - O comando `npm run build` deve compilar com código de saída 0.
3. **Gate 3 — Isolamento Multi-Tenant Inviolável:**
   - Toda alteração que toca dados deve garantir que `tenant_id` seja respeitado via RLS ou query validada.
4. **Gate 4 — Sincronização de Documentação:**
   - Alterações de endpoints, tabelas ou regras de negócio devem ser refletidas nos documentos em `docs/architecture/` e `README.md`.
5. **Gate 5 — Evidências Verificáveis:**
   - O relatório do Orquestrador deve conter comandos e logs reais, nunca presumidos.
