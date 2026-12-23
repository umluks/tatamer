import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { RsvpService } from "@/core/services/rsvpService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkStudentAccess, checkTenantReadAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const RsvpSchema = z.object({
  studentId: z.string().uuid("studentId inválido."),
  status: z.enum(["going", "not_going", "maybe"]),
  notes: z.string().max(500).optional(),
});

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
    const parsed = await parseRequestBody(request, RsvpSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;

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
