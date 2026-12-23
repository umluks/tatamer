import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { RAGService } from "@/core/ai/ragService";
import { MultiLLMService } from "@/core/ai/llmProvider";
import { AIUsageService } from "@/core/ai/aiTelemetryService";
import { TechniqueService } from "@/core/services/techniqueService";
import { verifyAdminToken, verifyTenantAdminToken } from "@/lib/authAdmin";
import { checkTenantAccess } from "@/lib/rbac";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { parseRequestBody } from "@/lib/validation";

export const dynamic = "force-dynamic";

const TatameAssistantSchema = z.object({
  modality: z.string().trim().min(2).max(80).default("Jiu-Jitsu"),
  ageGroup: z.string().trim().min(2).max(80).default("Adulto"),
  skillLevel: z.string().trim().min(2).max(80).default("Iniciante"),
  topic: z.string().trim().min(2).max(200).default("Fundamentos"),
  slug: z.string().trim().min(2).max(100).optional(),
});

function resolveStaffContext(
  req: NextRequest,
  requestedSlug?: string
): { authorized: boolean; tenantId?: string } {
  const superToken = req.cookies.get("fc_superadmin_token")?.value;
  if (superToken && verifyAdminToken(superToken)) {
    return { authorized: true };
  }

  if (requestedSlug) {
    const access = checkTenantAccess(req, requestedSlug);
    if (!access.allowed) return { authorized: false };
    const cookieVal = req.cookies.get(`fc_tenant_admin_${requestedSlug}`)?.value;
    const session = cookieVal ? verifyTenantAdminToken(cookieVal) : null;
    return { authorized: true, tenantId: session?.tenantId };
  }

  for (const cookie of req.cookies.getAll()) {
    if (cookie.name.startsWith("fc_tenant_admin_")) {
      const session = verifyTenantAdminToken(cookie.value);
      if (session) {
        return { authorized: true, tenantId: session.tenantId };
      }
    }
  }
  return { authorized: false };
}

export async function POST(req: NextRequest) {
  const parsed = await parseRequestBody(req, TatameAssistantSchema);
  if (!parsed.success) return parsed.response;

  const { modality, ageGroup, skillLevel, topic, slug } = parsed.data;
  const staff = resolveStaffContext(req, slug);
  if (!staff.authorized) {
    return NextResponse.json(
      { error: "Autenticação necessária para utilizar o Tatame Copilot." },
      { status: 401 }
    );
  }

  const rl = checkRateLimit(`ai_assistant:${getClientIp(req)}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Limite de consultas atingido. Aguarde um minuto." },
      { status: 429 }
    );
  }

  try {
    const quota = await AIUsageService.checkMonthlyQuota(staff.tenantId);
    if (!quota.allowed) {
      return NextResponse.json({ error: quota.message }, { status: 429 });
    }

    // 1. Busca contexto normativo no RAG híbrido (global + tenant)
    const knowledgeChunks = await RAGService.queryKnowledge(`${modality} ${topic}`, {
      category: "martial_arts_rules",
      tenantId: staff.tenantId,
      limit: 4,
    });
    const ragContext = RAGService.formatContextForPrompt(knowledgeChunks);
    const retrievalMode = knowledgeChunks[0]?.retrievalMode || "none";

    // 2. Enriquece com técnicas reais cadastradas na própria academia (isoladas por RLS)
    let academyTechniquesSummary = "";
    if (staff.tenantId) {
      try {
        const techs = await TechniqueService.listTechniques(staff.tenantId);
        const filtered = techs
          .filter(
            (t) =>
              !modality ||
              !t.modalities?.name ||
              t.modalities.name.toLowerCase().includes(modality.toLowerCase())
          )
          .slice(0, 6);
        if (filtered.length > 0) {
          academyTechniquesSummary =
            "\n--- CURRÍCULO INTERNO DA ACADEMIA (PRIORIZAR QUANDO PERTINENTE) ---\n" +
            filtered
              .map(
                (t) =>
                  `- ${t.title} [${t.category} | ${t.difficulty_level || "Geral"}]`
              )
              .join("\n") +
            "\n";
        }
      } catch {
        // Não-bloqueante caso a academia ainda não possua currículo cadastrado
      }
    }

    // 3. Prompt com guardrails e diretrizes especializadas do Tatame Copilot
    const systemPrompt = `Você é o Tatame Copilot da plataforma TATAMER, especialista sênior em metodologia de artes marciais.
Sua missão é gerar um plano de aula dinâmico, seguro e pedagogicamente estruturado para o professor aplicar no tatame.
Siga rigidamente as normas oficiais da modalidade e nunca sugira técnicas proibidas para a faixa etária ou nível dos alunos.

${ragContext}${academyTechniquesSummary}`;

    const prompt = `Monte um plano de treino completo para:
- Modalidade: ${modality}
- Categoria / Idade: ${ageGroup}
- Nível dos Alunos: ${skillLevel}
- Foco da Aula: ${topic}

Estruture a resposta com:
1. Aquecimento específico e drills preparatórios (15 min)
2. Técnica principal com detalhes de pegada, postura e alavanca (25 min)
3. Exercício situacional / repetição orientada (15 min)
4. Rola / Sparring progressivo com regras de segurança (20 min)
5. Feedback pedagógico para o professor reforçar ao final do treino (5 min)`;

    const isKidsOrAdvanced =
      ageGroup.toLowerCase().includes("kid") ||
      ageGroup.toLowerCase().includes("infantil") ||
      skillLevel.toLowerCase().includes("avanç");

    const llmResponse = await MultiLLMService.complete({
      systemPrompt,
      prompt,
      tier: isKidsOrAdvanced ? "balanced" : "fast",
      temperature: 0.4,
      tenantId: staff.tenantId,
      feature: "tatame_assistant",
      ragChunksCount: knowledgeChunks.length,
      retrievalMode,
    });

    return NextResponse.json({
      success: true,
      data: {
        plan: llmResponse.text,
        provider: llmResponse.provider,
        model: llmResponse.model,
        tier: llmResponse.tier,
        latencyMs: llmResponse.latencyMs,
        estimatedCostUsd: llmResponse.estimatedCostUsd,
        contextUsed: knowledgeChunks.length,
        retrievalMode,
        tenantCurriculumUsed: Boolean(academyTechniquesSummary),
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    console.error("[API AI Tatame Assistant] Erro:", error);
    return NextResponse.json(
      { error: "Falha ao gerar assistência pedagógica com IA", details: message },
      { status: 500 }
    );
  }
}
