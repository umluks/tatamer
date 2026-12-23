import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { TechniqueService } from "@/core/services/techniqueService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkTenantAccess, checkTenantReadAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const CreateTechniqueSchema = z.object({
  modalityId: z.string().uuid().optional().nullable(),
  title: z.string().trim().min(2, "O título da técnica é obrigatório"),
  category: z.string().trim().optional().default("Fundamentos"),
  curriculumFamily: z.string().trim().optional(),
  difficultyLevel: z.string().trim().optional().default("Iniciante"),
  description: z.string().optional(),
  videoUrl: z.string().optional(),
  recommendedRankId: z.string().uuid().optional().nullable(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const access = checkTenantReadAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category") || undefined;
    const modalityId = searchParams.get("modalityId") || undefined;
    const curriculumFamily = searchParams.get("curriculumFamily") || undefined;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const techniques = await TechniqueService.listTechniques(tenant.id, modalityId, category, curriculumFamily);
    return NextResponse.json({ success: true, techniques });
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

    const parsed = await parseRequestBody(request, CreateTechniqueSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    // Caso modalityId não seja informado, tenta selecionar a primeira modalidade ativa da academia
    let modalityId = body.modalityId || undefined;
    if (!modalityId) {
      const { data: firstMod } = await supabase
        .from("modalities")
        .select("id")
        .eq("tenant_id", tenant.id)
        .eq("is_active", true)
        .limit(1)
        .maybeSingle();
      modalityId = firstMod?.id;
    }

    const technique = await TechniqueService.createTechnique({
      tenantId: tenant.id,
      modalityId: modalityId || "",
      title: body.title,
      category: body.category,
      curriculumFamily: body.curriculumFamily || body.category,
      difficultyLevel: body.difficultyLevel,
      description: body.description,
      videoUrl: body.videoUrl,
      recommendedRankId: body.recommendedRankId || null,
    });

    return NextResponse.json({ success: true, technique });
  } catch (error: any) {
    const status = error.message?.includes("obrigatório") || error.message?.includes("inválida") || error.message?.includes("Selecione") ? 400 : 500;
    return NextResponse.json({ success: false, error: error.message }, { status });
  }
}
