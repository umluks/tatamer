import { NextRequest, NextResponse } from "next/server";
import { TechniqueService } from "@/core/services/techniqueService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkTenantReadAccess } from "@/lib/rbac";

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
    const modalityId = searchParams.get("modalityId");

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    let targetModalityId = modalityId;
    if (!targetModalityId) {
      const { data: mod } = await supabase.from("modalities").select("id").eq("tenant_id", tenant.id).eq("is_active", true).limit(1).maybeSingle();
      targetModalityId = mod?.id;
    }

    if (!targetModalityId) {
      return NextResponse.json({ success: true, tree: [] });
    }

    const tree = await TechniqueService.getCurriculumTree(tenant.id, targetModalityId);
    return NextResponse.json({ success: true, tree });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
