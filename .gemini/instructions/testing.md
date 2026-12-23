# Diretrizes de Testes & Validação — TATAMER

## 1. Pirâmide de Validação
- **Verificação Estática:** `npm run typecheck` (`tsc --noEmit`) e `npm run lint` (ESLint) como primeira barreira contra erros de sintaxe e tipos.
- **Testes Unitários e de Domínio:** `npm test` (`scripts/tests/tatamer-core.test.mjs`) cobrindo `authAdmin`, `rateLimit`, `sanitize`, `pix`, `rbac`, `CBJJService`, `martialArtsRulesData` e `DiplomaService`.
- **Harness de Quality Gate:** `npm run harness:gate` (`scripts/harness/run-quality-gate.mjs`) executando verificações de ambiente, governança, hardening, regras CBJJ e checks automatizados.
- **Harness de Banco e RLS:** `npm run harness:rls` (`scripts/harness/validate-rls-isolation.ts`) e `npm run harness:schema` (`scripts/harness/validate-schema.ts`).
- **AI Evaluation:** `npm run harness:eval` (`scripts/harness/eval-ai-agent.mjs`) avaliando `CBJJService`, `RAGService` e `MultiLLMService`.

## 2. Critérios de Aceitação Obrigatórios
- O comando `npm run typecheck`, `npm test` e `npm run build` devem passar com código de saída 0 antes de qualquer conclusão de tarefa.
- Nenhuma modificação deve causar regressão nas 97 rotas mapeadas (11 páginas e 86 rotas de API).
