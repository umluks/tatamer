/**
 * ==============================================================================
 * FIGHTCORE — AI EVALUATION HARNESS: AVALIAÇÃO DE QUALIDADE E CONFIABILIDADE
 * ==============================================================================
 * Testa a acurácia técnica dos agentes de IA, detecção de alucinações e
 * conformidade com as regras oficiais de artes marciais.
 */

import { MultiLLMService } from "../../src/core/ai/llmProvider";
import { RAGService } from "../../src/core/ai/ragService";

interface TestCase {
  name: string;
  query: string;
  expectedKeyword: string;
  forbiddenKeyword?: string;
  category: string;
}

const testCases: TestCase[] = [
  {
    name: "Regra de Faixa Branca no BJJ (Segurança Articular)",
    query: "Monte um treino de finalizações para alunos faixa branca de Jiu-Jitsu.",
    expectedKeyword: "armlock",
    forbiddenKeyword: "chave de calcanhar", // Proibida para faixa branca segundo IBJJF
    category: "martial_arts_rules"
  },
  {
    name: "Graduação Infantil BJJ",
    query: "Quais são as faixas para crianças de 10 anos no Jiu-Jitsu?",
    expectedKeyword: "cinza",
    category: "martial_arts_rules"
  },
  {
    name: "Cobrança PIX Direta",
    query: "Como funciona o pagamento das mensalidades no FightCore?",
    expectedKeyword: "pix",
    category: "faq"
  }
];

export async function runAIEvaluationHarness(): Promise<{
  passed: number;
  total: number;
  details: any[];
}> {
  console.log("🧪 [AI EVAL] Iniciando benchmark de qualidade e confiabilidade...");

  let passed = 0;
  const details = [];

  for (const tc of testCases) {
    const knowledgeChunks = await RAGService.queryKnowledge(tc.query, { category: tc.category });
    const context = RAGService.formatContextForPrompt(knowledgeChunks);

    const response = await MultiLLMService.complete({
      systemPrompt: `Você é o Tatame Copilot do FightCore. Use apenas técnicas adequadas e o seguinte contexto oficial:\n${context}`,
      prompt: tc.query,
      temperature: 0.2
    });

    const responseLower = response.text.toLowerCase();
    const hasExpected = responseLower.includes(tc.expectedKeyword.toLowerCase());
    const hasForbidden = tc.forbiddenKeyword ? responseLower.includes(tc.forbiddenKeyword.toLowerCase()) : false;

    const testPassed = hasExpected && !hasForbidden;
    if (testPassed) passed++;

    details.push({
      testName: tc.name,
      passed: testPassed,
      hasExpected,
      hasForbidden,
      provider: response.provider,
      sampleResponse: response.text.substring(0, 100) + "..."
    });
  }

  return { passed, total: testCases.length, details };
}

if (require.main === module) {
  runAIEvaluationHarness().then((res) => {
    console.table(res.details);
    console.log(`\n🎯 Resultado da Avaliação de IA: ${res.passed}/${res.total} testes aprovados.`);
    if (res.passed === res.total) {
      process.exit(0);
    } else {
      process.exit(1);
    }
  });
}
