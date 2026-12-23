/**
 * ==============================================================================
 * TATAMER — AI EVALUATION HARNESS (ENTRYPOINT MJS)
 * ==============================================================================
 * Delega para `scripts/harness/eval-ai-agent.ts` para manter uma única fonte
 * de verdade na avaliação real de RAGService, MultiLLMService e CBJJService.
 */

import { printEvaluationReport, runAIEvaluationHarness } from "./eval-ai-agent.ts";

const res = await runAIEvaluationHarness();
printEvaluationReport(res);

if (res.passed === res.total) {
  console.log("🎉 [SUCCESS] Todos os benchmarks reais de IA, RAG e CBJJ foram aprovados!");
  process.exit(0);
} else {
  console.error("⚠️ [FAILURE] O benchmark detectou inconformidades nos testes de IA.");
  process.exit(1);
}
