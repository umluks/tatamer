import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { StudentService } from "@/core/services/studentService";
import { DiplomaService } from "@/core/services/diplomaService";
import { PushService } from "@/core/services/pushService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkTenantAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const GraduationPostSchema = z.object({
  studentId: z.string().uuid("studentId inválido"),
  modalityId: z.string().uuid("modalityId inválido"),
  rankId: z.string().uuid("rankId inválido"),
  stripes: z.coerce.number().int().min(0).max(10).default(0),
  teacherId: z.string().uuid().optional().nullable(),
  generatePdf: z.boolean().optional().default(false),
});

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
    const parsed = await parseRequestBody(request, GraduationPostSchema);
    if (!parsed.success) return parsed.response;
    const { studentId, modalityId, rankId, stripes, teacherId, generatePdf } = parsed.data;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("*").eq("slug", slug).single();

    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const graduation = await StudentService.graduateStudent(
      tenant.id,
      studentId,
      modalityId,
      rankId,
      stripes || 0,
      teacherId || undefined
    );

    let pdfBase64: string | undefined = undefined;

    if (generatePdf) {
      // Busca dados complementares para o certificado
      const { data: teacher } = teacherId 
        ? await supabase.from("teachers").select("federation_registry, app_users(full_name)").eq("id", teacherId).maybeSingle()
        : { data: null };

      const doc = DiplomaService.generateDiplomaPdf({
        academyName: tenant.trade_name,
        studentName: (graduation as any).students?.app_users?.full_name || "Atleta",
        modalityName: (graduation as any).modalities?.name || "Arte Marcial",
        rankName: (graduation as any).ranks_config?.rank_name || "Faixa",
        stripes: graduation.stripes,
        graduationDate: graduation.graduation_date,
        teacherName: (teacher as any)?.app_users?.full_name || "Mestre / Professor",
        federationRegistry: (teacher as any)?.federation_registry || undefined,
      });

      pdfBase64 = doc.output("datauristring");
    }

    // Disparo assíncrono de Notificação Push para o PWA do aluno graduado
    try {
      const { data: studentRecord } = await supabase
        .from("students")
        .select("user_id")
        .eq("id", studentId)
        .maybeSingle();

      if (studentRecord?.user_id) {
        const rankLabel = (graduation as any)?.ranks_config?.rank_name || "sua nova faixa";
        await PushService.sendToUser(studentRecord.user_id, {
          title: "🏅 Nova Graduação Conquistada!",
          body: `Parabéns! Você acaba de ser graduado para ${rankLabel}. Acesse seu aplicativo para conferir seu progresso no tatame!`,
          url: `/academia/${slug}/aluno`,
          tag: `graduation-${(graduation as any).id || studentId}`,
        }, tenant.id);
      }
    } catch (pushErr) {
      console.warn("[Graduations] Falha não-bloqueante no envio de notificação push:", pushErr);
    }

    return NextResponse.json({ success: true, graduation, pdfBase64 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
