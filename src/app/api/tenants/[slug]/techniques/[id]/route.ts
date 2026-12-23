import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { TechniqueService } from "@/core/services/techniqueService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkTenantAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const UpdateTechniqueSchema = z.object({
  modalityId: z.string().uuid("modalityId inválido").nullish().transform((v) => v ?? undefined),
  title: z.string().trim().min(2).nullish().transform((v) => v ?? undefined),
  category: z.string().trim().nullish().transform((v) => v ?? undefined),
  curriculumFamily: z.string().trim().nullish().transform((v) => v ?? undefined),
  difficultyLevel: z.string().trim().nullish().transform((v) => v ?? undefined),
  description: z.string().max(2000).nullish().transform((v) => v ?? undefined),
  videoUrl: z.string().max(500).nullish().transform((v) => v ?? undefined),
  recommendedRankId: z.string().uuid().nullish().transform((v) => v ?? undefined),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await params;
    const access = checkTenantAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 403 });
    }

    const parsed = await parseRequestBody(request, UpdateTechniqueSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;
    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const technique = await TechniqueService.updateTechnique(tenant.id, id, {
      modalityId: body.modalityId,
      title: body.title,
      category: body.category,
      curriculumFamily: body.curriculumFamily,
      difficultyLevel: body.difficultyLevel,
      description: body.description,
      videoUrl: body.videoUrl,
      recommendedRankId: body.recommendedRankId,
      isActive: body.isActive,
    });

    return NextResponse.json({ success: true, technique });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await params;
    const access = checkTenantAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 403 });
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    await TechniqueService.deleteTechnique(tenant.id, id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
