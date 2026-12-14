import { NextRequest, NextResponse } from "next/server";
import { GraduationEventService } from "@/core/services/graduationEventService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkTenantAccess } from "@/lib/rbac";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await params;
    const access = checkTenantAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 403 });
    }
    const body = await request.json().catch(() => ({}));
    const { teacherId } = body;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const result = await GraduationEventService.executeBatchGraduation(tenant.id, id, teacherId);
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
