import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { CBJJService } from "@/core/services/cbjjService";
import { AIUsageService } from "@/core/ai/aiTelemetryService";
import { verifyAdminToken, verifyTenantAdminToken } from "@/lib/authAdmin";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { parseRequestBody } from "@/lib/validation";

export const dynamic = "force-dynamic";

const CBJJRequestSchema = z
  .object({
    action: z.string().optional(),
    query: z.string().trim().min(2).max(1500).optional(),
    topicCategory: z.enum(["graduation", "uniform", "rules", "all"]).optional(),
    fullName: z.string().optional(),
    birthDate: z.string().optional(),
    gender: z.string().optional(),
    isMinor: z.boolean().optional(),
    modalityName: z.string().optional(),
    rankName: z.string().optional(),
    stripes: z.coerce.number().int().min(0).max(10).optional(),
    medicalNotes: z.string().optional(),
    currentBelt: z.string().optional(),
    currentStripes: z.coerce.number().int().min(0).max(10).optional(),
    monthsInCurrentBelt: z.coerce.number().min(0).optional(),
    targetBelt: z.string().optional(),
    targetStripes: z.coerce.number().int().min(0).max(10).optional(),
    isWorldChampionAdult: z.boolean().optional(),
    uniformValidation: z
      .object({
        modality: z.enum(["gi", "nogi"]),
        jacketColor: z.string().optional(),
        pantsColor: z.string().optional(),
        beltColor: z.string().optional(),
        rashguardPrimaryColor: z.string().optional(),
        shortsColor: z.string().optional(),
        hasPocketsOrZippers: z.boolean().optional(),
      })
      .optional(),
  })
  .passthrough();

function resolveAuthorizedStaff(req: NextRequest): { authorized: boolean; tenantId?: string } {
  const superToken = req.cookies.get("fc_superadmin_token")?.value;
  if (superToken && verifyAdminToken(superToken)) {
    return { authorized: true };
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
  const staff = resolveAuthorizedStaff(req);
  if (!staff.authorized) {
    return NextResponse.json(
      { error: "Autenticação necessária para consultar o consultor CBJJ." },
      { status: 401 }
    );
  }
  const rl = checkRateLimit(`ai_cbjj:${getClientIp(req)}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Limite de consultas atingido. Aguarde um minuto." },
      { status: 429 }
    );
  }

  const parsed = await parseRequestBody(req, CBJJRequestSchema);
  if (!parsed.success) return parsed.response;
  const body = parsed.data;

  try {
    // 1. Consulta em linguagem natural (Regras, Uniformes, Vídeos, Graduações)
    if (body.query) {
      const quota = await AIUsageService.checkMonthlyQuota(staff.tenantId);
      if (!quota.allowed) {
        return NextResponse.json({ error: quota.message }, { status: 429 });
      }
      const result = await CBJJService.queryCBJJSystem(
        body.query,
        body.topicCategory,
        staff.tenantId
      );
      return NextResponse.json({
        success: true,
        data: result,
      });
    }

    // 2. Análise e parecer de Onboarding de Aluno (Kids ou Adulto) via LLM (com proteção LGPD)
    if (body.action === "student-llm-onboarding" && body.birthDate && body.fullName) {
      const quota = await AIUsageService.checkMonthlyQuota(staff.tenantId);
      if (!quota.allowed) {
        return NextResponse.json({ error: quota.message }, { status: 429 });
      }
      const result = await CBJJService.generateStudentLLMOnboarding({
        fullName: body.fullName,
        birthDate: body.birthDate,
        gender: body.gender,
        isMinor: body.isMinor,
        modalityName: body.modalityName,
        rankName: body.rankName,
        stripes: body.stripes,
        medicalNotes: body.medicalNotes,
        tenantId: staff.tenantId,
      });
      return NextResponse.json({
        success: true,
        data: result,
      });
    }

    // 3. Validação em tempo real de Cadastro de Aluno (Kids vs Adulto / Divisão CBJJ)
    if (body.action === "validate-student" || (body.birthDate && !body.targetBelt && !body.uniformValidation)) {
      if (!body.birthDate) {
        return NextResponse.json({ error: "birthDate é obrigatório." }, { status: 400 });
      }
      const divisionInfo = CBJJService.getCBJJAgeDivision(body.birthDate);
      const validation = CBJJService.validateStudentRegistration({
        birthDate: body.birthDate,
        fullName: body.fullName,
        isMinor: body.isMinor,
        gender: body.gender,
        modalityName: body.modalityName,
        rankName: body.rankName,
        stripes: body.stripes,
      });

      return NextResponse.json({
        success: true,
        division: divisionInfo,
        validation,
      });
    }

    // 4. Validação de conformidade de Uniforme (Kimono / No-Gi)
    if (body.uniformValidation) {
      const result = CBJJService.validateUniform(body.uniformValidation);
      return NextResponse.json({
        success: true,
        data: result,
      });
    }

    // 5. Validação estruturada de elegibilidade de Graduação
    if (body.birthDate && body.targetBelt) {
      const validation = CBJJService.validateGraduation({
        birthDate: body.birthDate,
        currentBelt: body.currentBelt || "Branca",
        currentStripes: body.currentStripes || 0,
        monthsInCurrentBelt: body.monthsInCurrentBelt || 0,
        targetBelt: body.targetBelt,
        targetStripes: body.targetStripes || 0,
        isWorldChampionAdult: !!body.isWorldChampionAdult,
      });

      return NextResponse.json({
        success: true,
        data: validation,
      });
    }

    return NextResponse.json(
      {
        error:
          "Informe 'query' para consulta, 'uniformValidation' para vistoria de uniforme ou 'birthDate' e 'targetBelt' para elegibilidade de graduação.",
      },
      { status: 400 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    console.error("[API AI CBJJ Suite] Erro:", error);
    return NextResponse.json(
      { error: "Falha ao processar requisição da CBJJ/IBJJF", details: message },
      { status: 500 }
    );
  }
}
