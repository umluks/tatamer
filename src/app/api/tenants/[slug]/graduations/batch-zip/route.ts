import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { DiplomaService, DiplomaData } from "@/core/services/diplomaService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkTenantAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const BatchZipSchema = z.object({
  graduationIds: z.array(z.string().uuid("ID de graduação inválido.")).optional(),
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
    const parsed = await parseRequestBody(request, BatchZipSchema);
    if (!parsed.success) return parsed.response;
    const { graduationIds } = parsed.data;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("*").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    let query = supabase
      .from("student_graduations")
      .select(`
        id,
        stripes,
        graduation_date,
        modalities(name),
        ranks_config(rank_name),
        students(app_users(full_name)),
        teachers(app_users(full_name), federation_registry)
      `)
      .eq("tenant_id", tenant.id);

    if (graduationIds && graduationIds.length > 0) {
      query = query.in("id", graduationIds);
    }

    const { data: graduations, error } = await query;
    if (error) throw new Error(error.message);

    if (!graduations || graduations.length === 0) {
      return NextResponse.json({ success: false, error: "Nenhuma graduação encontrada para gerar o lote." }, { status: 400 });
    }

    const diplomasData: DiplomaData[] = graduations.map((g: any) => ({
      academyName: tenant.trade_name,
      studentName: g.students?.app_users?.full_name || "Atleta",
      modalityName: g.modalities?.name || "Arte Marcial",
      rankName: g.ranks_config?.rank_name || "Faixa",
      stripes: g.stripes,
      graduationDate: g.graduation_date,
      teacherName: g.teachers?.app_users?.full_name || "Professor Responsável",
      federationRegistry: g.teachers?.federation_registry || undefined,
    }));

    const zipBlob = await DiplomaService.generateBatchDiplomasZip(diplomasData);
    const arrayBuffer = await zipBlob.arrayBuffer();

    return new Response(arrayBuffer, {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="diplomas_${tenant.slug}.zip"`,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
