# Avaliação de Agentes & Benchmarks de Qualidade

## 1. Critérios de Avaliação
Os agentes do TATAMER são avaliados nos seguintes eixos:
- **Respeito ao Escopo:** O agente atua apenas dentro da sua área de especialidade (`AGENTS.md`).
- **Consistência de Negócio:** O Tatame Copilot nunca viola regras de federações esportivas (IBJJF/CBJJ, CBJ/IJF, CBMT/WMBF).
- **Prevenção de Alucinação & Prompt Injection:** Fatos ausentes não são inventados e tentativas de *prompt injection* ou vazamento cross-tenant são recusadas.
- **Proteção LGPD:** PII (CPF, e-mail, telefone) e fichas médicas não são enviados literalmente para provedores externos (`src/core/ai/piiSanitizer.ts`).

## 2. Execução Automatizada
- O benchmark de agentes é acionado via `npm run harness:eval` (`scripts/harness/eval-ai-agent.mjs`), utilizando `scripts/harness/eval-ai-agent.ts` e o dataset dourado `scripts/harness/eval-dataset.json`.
- Modos suportados: `npm run harness:eval -- --mock` (determinístico offline) ou `npm run harness:eval -- --save-report` (grava snapshot em `.gemini/evaluations/latest-eval-report.json`).
- Taxa mínima de aprovação exigida: **100% dos casos críticos**.
