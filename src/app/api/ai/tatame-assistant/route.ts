import { NextRequest, NextResponse } from "next/server";
import { RAGService } from "@/core/ai/ragService";
import { MultiLLMService } from "@/core/ai/llmProvider";
import { verifyAdminToken, verifyTenantAdminToken } from "@/lib/authAdmin";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

function isAuthorizedStaff(req: NextRequest): boolean {
  const superToken = req.cookies.get("fc_superadmin_token")?.value;
  if (superToken && verifyAdminToken(superToken)) return true;

  for (const cookie of req.cookies.getAll()) {
    if (cookie.name.startsWith("fc_tenant_admin_") && verifyTenantAdminToken(cookie.value)) {
      return true;
    }
  }
  return false;
}

export async function POST(req: NextRequest) {
  if (!isAuthorizedStaff(req)) {
    return NextResponse.json({ error: "Autenticação necessária para utilizar o Tatame Copilot." }, { status: 401 });
  }
  const rl = checkRateLimit(`ai_assistant:${getClientIp(req)}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Limite de consultas atingido. Aguarde um minuto." }, { status: 429 });
  }
  try {
    const body = await req.json();
    const { modality = "Jiu-Jitsu", ageGroup = "Adulto", skillLevel = "Iniciante", topic = "Fundamentos" } = body;

    // 1. Busca contexto e regras relevantes no RAG
    const knowledgeChunks = await RAGService.queryKnowledge(`${modality} ${topic}`, {
      category: "martial_arts_rules"
    });
    const ragContext = RAGService.formatContextForPrompt(knowledgeChunks);

    // 2. Prompt com guardrails e diretrizes especializadas do Tatame Copilot
    const systemPrompt = `Você é o Tatame Copilot da plataforma TATAMER, especialista sênior em metodologia de artes marciais.
Sua missão é gerar um plano de aula dinâmico, seguro e pedagogicamente estruturado para o professor aplicar no tatame.
Siga rigidamente as normas oficiais da modalidade e nunca sugira técnicas proibidas para a faixa etária ou nível dos alunos.

${ragContext}`;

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

    const llmResponse = await MultiLLMService.complete({
      systemPrompt,
      prompt,
      temperature: 0.4
    });

    return NextResponse.json({
      success: true,
      data: {
        plan: llmResponse.text,
        provider: llmResponse.provider,
        model: llmResponse.model,
        contextUsed: knowledgeChunks.length
      }
    });
  } catch (error: any) {
    console.error("[API AI Tatame Assistant] Erro:", error);
    return NextResponse.json(
      { error: "Falha ao gerar assistência pedagógica com IA", details: error.message },
      { status: 500 }
    );
  }
}
