import { NextRequest, NextResponse } from "next/server";
import { TechniqueService } from "@/core/services/techniqueService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkTenantAccess } from "@/lib/rbac";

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

    const body = await request.json();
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
