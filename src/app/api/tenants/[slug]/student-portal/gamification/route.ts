import { NextRequest, NextResponse } from "next/server";
import { GamificationService } from "@/core/services/gamificationService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkStudentAccess } from "@/lib/rbac";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get("studentId");

    const access = checkStudentAccess(request, slug, studentId);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 401 });
    }

    const effectiveStudentId = access.role === "student" && access.studentId ? access.studentId : studentId;
    if (!effectiveStudentId) {
      return NextResponse.json({ success: false, error: "studentId é obrigatório." }, { status: 400 });
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const gamification = await GamificationService.getStudentGamification(tenant.id, effectiveStudentId);
    return NextResponse.json({ success: true, ...gamification });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
