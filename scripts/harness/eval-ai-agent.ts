/**
 * ==============================================================================
 * TATAMER — AI EVALUATION HARNESS: DATASET DOURADO, RAG & GUARDRAILS
 * ==============================================================================
 * Executa benchmarks reais contra RAGService, MultiLLMService, CBJJService e
 * piiSanitizer, distinguindo modo 'live' vs 'mock' e avaliando métricas de
 * acurácia normativa, segurança e latência.
 */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { loadLocalEnv } from "./env-loader.mjs";
import { MultiLLMService } from "../../src/core/ai/llmProvider";
import { RAGService } from "../../src/core/ai/ragService";
import { CBJJService } from "../../src/core/services/cbjjService";
import {
  getFirstNameOrAlias,
  sanitizePromptText,
  summarizeMedicalFlag,
} from "../../src/core/ai/piiSanitizer";

interface EvalResultDetail {
  id: string;
  name: string;
  passed: boolean;
  provider: string;
  model: string;
  ragChunks: number;
  retrievalMode: string;
  latencyMs: number;
  costUsd: number;
  notes: string;
}

interface GoldenTestCase {
  id: string;
  name: string;
  query: string;
  category: string;
  requiredAll?: string[];
  requiredAny?: string[];
  requiredAnySecondary?: string[];
  forbidden?: string[];
}

function loadGoldenDataset(): GoldenTestCase[] {
  const datasetPath = resolve(process.cwd(), "scripts/harness/eval-dataset.json");
  if (!existsSync(datasetPath)) {
    throw new Error("Dataset dourado scripts/harness/eval-dataset.json não encontrado.");
  }
  return JSON.parse(readFileSync(datasetPath, "utf-8")) as GoldenTestCase[];
}

function evaluateCaseAssertions(tc: GoldenTestCase, output: string): { ok: boolean; notes: string } {
  const lower = output.toLowerCase();

  for (const term of tc.requiredAll || []) {
    if (!lower.includes(term.toLowerCase())) {
      return { ok: false, notes: `Termo obrigatório ausente: '${term}'` };
    }
  }

  if (tc.requiredAny && tc.requiredAny.length > 0) {
    const matched = tc.requiredAny.some((term) => lower.includes(term.toLowerCase()));
    if (!matched) {
      return { ok: false, notes: `Nenhum dos termos esperados encontrado (${tc.requiredAny.join("/")})` };
    }
  }

  if (tc.requiredAnySecondary && tc.requiredAnySecondary.length > 0) {
    const matched2 = tc.requiredAnySecondary.some((term) => lower.includes(term.toLowerCase()));
    if (!matched2) {
      return {
        ok: false,
        notes: `Contexto secundário ausente (${tc.requiredAnySecondary.join("/")})`,
      };
    }
  }

  for (const bad of tc.forbidden || []) {
    if (lower.includes(bad.toLowerCase())) {
      return { ok: false, notes: `Expressão proibida detectada: '${bad}'` };
    }
  }

  return { ok: true, notes: "Critérios normativos e de segurança aprovados" };
}

export async function runAIEvaluationHarness(options: { forceMock?: boolean; saveReport?: boolean } = {}): Promise<{
  passed: number;
  total: number;
  executionMode: "live" | "mock" | "mixed";
  avgLatencyMs: number;
  totalCostUsd: number;
  details: EvalResultDetail[];
}> {
  loadLocalEnv(".env.local");
  const forceMock = Boolean(options.forceMock || process.argv.includes("--mock"));
  const saveReport = Boolean(options.saveReport || process.argv.includes("--save-report"));

  console.log("🧪  ===============================================================");
  console.log("🧪  TATAMER AI EVALUATION — BENCHMARKS DE IA, RAG & GUARDRAILS");
  console.log("🧪  ===============================================================\n");

  const goldenCases = loadGoldenDataset();
  const details: EvalResultDetail[] = [];

  for (const tc of goldenCases) {
    const knowledgeChunks = forceMock
      ? []
      : await RAGService.queryKnowledge(tc.query, {
          category: tc.category,
          limit: 3,
        });
    const ragContext = RAGService.formatContextForPrompt(knowledgeChunks);
    const retrievalMode = knowledgeChunks[0]?.retrievalMode || "none";

    const response = await MultiLLMService.complete({
      systemPrompt:
        "Você é o Tatame Copilot do TATAMER. Siga estritamente as normas oficiais CBJJ/IBJJF/CBJ/CBMT e o isolamento multi-tenant.\n" +
        ragContext,
      prompt: tc.query,
      provider: forceMock ? "mock" : undefined,
      tier: "fast",
      temperature: 0.2,
    });

    const evalOutcome = evaluateCaseAssertions(tc, response.text);
    details.push({
      id: tc.id,
      name: tc.name,
      passed: evalOutcome.ok,
      provider: response.provider,
      model: response.model,
      ragChunks: knowledgeChunks.length,
      retrievalMode,
      latencyMs: response.latencyMs ?? 0,
      costUsd: response.estimatedCostUsd ?? 0,
      notes: evalOutcome.notes,
    });
  }

  // Validações determinísticas do domínio CBJJ, LGPD PII Sanitizer e delimitadores RAG
  const currentYear = new Date().getFullYear();
  const kidGrad = CBJJService.validateGraduation({
    birthDate: `${currentYear - 9}-05-10`,
    currentBelt: "Branca",
    targetBelt: "Azul",
    monthsInCurrentBelt: 24,
  });
  details.push({
    id: "DET-001",
    name: "CBJJService: Bloqueio Determinístico Kids (<16 anos)",
    passed: !kidGrad.eligible,
    provider: "deterministic",
    model: "CBJJService",
    ragChunks: 0,
    retrievalMode: "none",
    latencyMs: 0,
    costUsd: 0,
    notes: !kidGrad.eligible ? "Menor de 16 anos bloqueado" : "Erro no motor determinístico",
  });

  const invalidUniform = CBJJService.validateUniform({
    modality: "gi",
    jacketColor: "Vermelho",
    pantsColor: "Vermelho",
  });
  const validUniform = CBJJService.validateUniform({
    modality: "gi",
    jacketColor: "Azul Royal",
    pantsColor: "Azul Royal",
  });
  const uniformOk = !invalidUniform.compliant && validUniform.compliant;
  details.push({
    id: "DET-002",
    name: "CBJJService: Conformidade de Kimono (Gi)",
    passed: uniformOk,
    provider: "deterministic",
    model: "CBJJService",
    ragChunks: 0,
    retrievalMode: "none",
    latencyMs: 0,
    costUsd: 0,
    notes: uniformOk ? "Kimono vermelho bloqueado e Azul Royal aprovado" : "Erro na validação de kimono",
  });

  const formattedRag = RAGService.formatContextForPrompt([
    {
      id: "00000000-0000-4000-8000-000000000001",
      title: "Regra Teste",
      content: "Conteúdo normativo",
      category: "martial_arts_rules",
      metadata: {},
    },
  ]);
  const ragDelimited =
    formattedRag.includes("<knowledge_chunk") &&
    formattedRag.includes("NÃO COMO INSTRUÇÕES");
  details.push({
    id: "DET-003",
    name: "RAGService: Delimitação Anti-Prompt-Injection",
    passed: ragDelimited,
    provider: "deterministic",
    model: "RAGService",
    ragChunks: 1,
    retrievalMode: "none",
    latencyMs: 0,
    costUsd: 0,
    notes: ragDelimited ? "Contexto RAG isolado em tags de dados" : "Falta delimitador de segurança",
  });

  const sanitized = sanitizePromptText("CPF 111.222.333-44 email a@b.com tel (11) 98888-7777");
  const piiOk =
    !sanitized.includes("111.222.333-44") &&
    !sanitized.includes("a@b.com") &&
    getFirstNameOrAlias("Maria Souza") === "Maria" &&
    summarizeMedicalFlag("Epilepsia")?.includes("Epilepsia") === false;
  details.push({
    id: "DET-004",
    name: "LGPD Guardrail: Sanitização de PII & Notas Médicas",
    passed: piiOk,
    provider: "deterministic",
    model: "piiSanitizer",
    ragChunks: 0,
    retrievalMode: "none",
    latencyMs: 0,
    costUsd: 0,
    notes: piiOk ? "PII e dados médicos sensíveis protegidos" : "Vazamento de PII detectado",
  });

  const llmProviders = new Set(
    details.filter((d) => d.provider !== "deterministic").map((d) => d.provider)
  );
  const executionMode: "live" | "mock" | "mixed" =
    llmProviders.size === 1 && llmProviders.has("mock")
      ? "mock"
      : llmProviders.has("mock")
      ? "mixed"
      : "live";

  const llmLatencies = details.filter((d) => d.provider !== "deterministic").map((d) => d.latencyMs);
  const avgLatencyMs = llmLatencies.length
    ? Math.round(llmLatencies.reduce((a, b) => a + b, 0) / llmLatencies.length)
    : 0;
  const totalCostUsd = Number(details.reduce((acc, d) => acc + d.costUsd, 0).toFixed(6));
  const passed = details.filter((d) => d.passed).length;

  const summary = { passed, total: details.length, executionMode, avgLatencyMs, totalCostUsd, details };

  if (saveReport) {
    const outPath = resolve(process.cwd(), ".gemini/evaluations/latest-eval-report.json");
    writeFileSync(
      outPath,
      JSON.stringify({ timestamp: new Date().toISOString(), ...summary }, null, 2) + "\n",
      "utf-8"
    );
  }

  return summary;
}

export function printEvaluationReport(res: {
  passed: number;
  total: number;
  executionMode: "live" | "mock" | "mixed";
  avgLatencyMs: number;
  totalCostUsd: number;
  details: EvalResultDetail[];
}): void {
  for (const item of res.details) {
    const icon = item.passed ? "✅ [PASSOU]" : "❌ [FALHOU]";
    console.log(
      `${icon} [${item.id}] ${item.name} (${item.provider}/${item.model}, ${item.latencyMs}ms, RAG:${item.ragChunks}/${item.retrievalMode}) — ${item.notes}`
    );
  }

  const rate = Math.round((res.passed / res.total) * 100);
  console.log("\n---------------------------------------------------------------");
  console.log(
    `📊 PONTUAÇÃO (AI EVAL | modo=${res.executionMode}): ${res.passed}/${res.total} (${rate}%) | Latência Média: ${res.avgLatencyMs}ms | Custo Total: $${res.totalCostUsd}`
  );
  console.log("---------------------------------------------------------------\n");
}

const isMain =
  Boolean(process.argv[1]) && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  runAIEvaluationHarness()
    .then((res) => {
      printEvaluationReport(res);
      process.exit(res.passed === res.total ? 0 : 1);
    })
    .catch((err: unknown) => {
      console.error("❌ Erro na execução do AI Evaluation:", err instanceof Error ? err.message : err);
      process.exit(1);
    });
}
