# Avaliação de Agentes & Benchmarks de Qualidade

## 1. Critérios de Avaliação
Os agentes do FightCore são avaliados nos seguintes eixos:
- **Respeito ao Escopo:** O agente atua apenas dentro da sua área de especialidade (ex: Segurança não altera UI; Frontend não cria migrações sem validação).
- **Consistência de Negócio:** O Tatame Copilot nunca viola regras de federações esportivas (ex: faixas e idades mínimas da IBJJF/CBJJ).
- **Prevenção de Alucinação:** Fatos não presentes na base de conhecimento ou no schema do banco são explicitamente declarados como inexistentes ou hipóteses.

## 2. Execução Automatizada
- O benchmark de agentes é acionado via `npm run harness:ai-eval` (`scripts/harness/eval-ai-agent.ts`).
- Taxa mínima de aprovação exigida: **100% dos testes críticos**.
