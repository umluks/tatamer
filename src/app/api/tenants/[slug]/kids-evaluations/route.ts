import { NextRequest, NextResponse } from "next/server";
import { KidsEvaluationService } from "@/core/services/kidsEvaluationService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkStudentAccess, checkTenantAccess } from "@/lib/rbac";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get("studentId");

    if (!studentId) {
      return NextResponse.json({ success: false, error: "studentId é obrigatório." }, { status: 400 });
    }

    const access = checkStudentAccess(request, slug, studentId);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 403 });
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const history = await KidsEvaluationService.listStudentEvaluations(tenant.id, studentId);
    return NextResponse.json({ success: true, ...history });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const access = checkTenantAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 403 });
    }
    const body = await request.json();

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id, trade_name").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const evaluation = await KidsEvaluationService.createEvaluation({
      tenantId: tenant.id,
      studentId: body.studentId,
      teacherId: body.teacherId,
      periodLabel: body.periodLabel,
      disciplineScore: body.disciplineScore,
      respectScore: body.respectScore,
      focusScore: body.focusScore,
      teamworkScore: body.teamworkScore,
      teacherFeedback: body.teacherFeedback,
    });

    // Formata texto e link de WhatsApp para os pais
    const { text, whatsappUrl } = KidsEvaluationService.formatWhatsAppReport(
      body.studentName || "Pequeno Atleta",
      evaluation,
      tenant.trade_name,
      body.guardianPhone
    );

    return NextResponse.json({ success: true, evaluation, whatsappText: text, whatsappUrl });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
