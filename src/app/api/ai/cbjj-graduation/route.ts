import { NextRequest, NextResponse } from "next/server";
import { CBJJService } from "@/core/services/cbjjService";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // 1. Consulta em linguagem natural (Regras, Uniformes, Vídeos, Graduações)
    if (body.query) {
      const result = await CBJJService.queryCBJJSystem(body.query, body.topicCategory);
      return NextResponse.json({
        success: true,
        data: result,
      });
    }

    // 2. Análise e parecer de Onboarding de Aluno (Kids ou Adulto) via LLM
    if (body.action === "student-llm-onboarding" && body.birthDate && body.fullName) {
      const result = await CBJJService.generateStudentLLMOnboarding({
        fullName: body.fullName,
        birthDate: body.birthDate,
        gender: body.gender,
        isMinor: body.isMinor,
        modalityName: body.modalityName,
        rankName: body.rankName,
        stripes: body.stripes,
        medicalNotes: body.medicalNotes,
      });
      return NextResponse.json({
        success: true,
        data: result,
      });
    }

    // 3. Validação em tempo real de Cadastro de Aluno (Kids vs Adulto / Divisão CBJJ)
    if (body.action === "validate-student" || (body.birthDate && !body.targetBelt && !body.uniformValidation)) {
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

    // 3. Validação estruturada de elegibilidade de Graduação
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
      { error: "Informe 'query' para consulta, 'uniformValidation' para vistoria de uniforme ou 'birthDate' e 'targetBelt' para elegibilidade de graduação." },
      { status: 400 }
    );
  } catch (error: any) {
    console.error("[API AI CBJJ Suite] Erro:", error);
    return NextResponse.json(
      { error: "Falha ao processar requisição da CBJJ/IBJJF", details: error.message },
      { status: 500 }
    );
  }
}
