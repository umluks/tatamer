import { NextRequest, NextResponse } from "next/server";
import { RsvpService } from "@/core/services/rsvpService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkStudentAccess, checkTenantReadAccess } from "@/lib/rbac";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id: announcementId } = await params;
    const access = checkTenantReadAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 401 });
    }
    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();

    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const rsvpData = await RsvpService.getAnnouncementRsvps(tenant.id, announcementId);
    return NextResponse.json({ success: true, ...rsvpData });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id: announcementId } = await params;
    const body = await request.json();

    if (!body.studentId || !body.status) {
      return NextResponse.json({ success: false, error: "studentId e status são obrigatórios." }, { status: 400 });
    }

    const access = checkStudentAccess(request, slug, body.studentId);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 403 });
    }
    const effectiveStudentId = access.role === "student" && access.studentId ? access.studentId : body.studentId;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();

    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const rsvp = await RsvpService.submitRsvp({
      tenantId: tenant.id,
      announcementId,
      studentId: effectiveStudentId,
      status: body.status,
      notes: body.notes,
    });

    return NextResponse.json({ success: true, rsvp });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
