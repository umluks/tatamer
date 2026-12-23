import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { GraduationReadinessService } from "@/core/services/graduationReadinessService";
import { DiplomaService } from "@/core/services/diplomaService";
import { PushService } from "@/core/services/pushService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkTenantAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const PromoteReadySchema = z.object({
  studentId: z.string().uuid("studentId inválido."),
  teacherId: z.string().uuid("teacherId inválido.").optional(),
  generatePdf: z.boolean().optional().default(false),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const access = checkTenantAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 401 });
    }
    const { searchParams } = new URL(request.url);
    const modalityId = searchParams.get("modalityId") || undefined;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const readiness = await GraduationReadinessService.evaluateTenantReadiness(tenant.id, modalityId);
    return NextResponse.json({ success: true, ...readiness });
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
    const parsed = await parseRequestBody(request, PromoteReadySchema);
    if (!parsed.success) return parsed.response;
    const { studentId, teacherId, generatePdf } = parsed.data;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("*").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const result = await GraduationReadinessService.promoteReadyStudent(tenant.id, studentId, teacherId);

    let pdfBase64: string | undefined = undefined;
    if (generatePdf && result.graduation) {
      const grad = result.graduation as any;
      const doc = DiplomaService.generateDiplomaPdf({
        academyName: tenant.trade_name,
        studentName: grad.students?.app_users?.full_name || "Atleta",
        modalityName: grad.modalities?.name || "Arte Marcial",
        rankName: grad.ranks_config?.rank_name || "Faixa",
        stripes: grad.stripes,
        graduationDate: grad.graduation_date,
        teacherName: "Mestre / Professor Responsável",
      });
      pdfBase64 = doc.output("datauristring");
    }

    // Notificação push opcional
    try {
      const { data: studentRecord } = await supabase
        .from("students")
        .select("user_id")
        .eq("id", studentId)
        .maybeSingle();

      if (studentRecord?.user_id) {
        await PushService.sendToUser(studentRecord.user_id, {
          title: "🥋 Parabéns pela Graduação!",
          body: `Você foi promovido para ${result.promotedTo}. O seu esforço e dedicação no tatame foram reconhecidos!`,
          url: `/academia/${slug}/aluno`,
          tag: `graduation-${studentId}`,
        }, tenant.id);
      }
    } catch (pushErr) {
      console.warn("[GraduationReadiness] Falha não-bloqueante no envio de push:", pushErr);
    }

    return NextResponse.json({ ...result, pdfBase64 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
