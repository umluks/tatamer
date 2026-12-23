import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { GraduationEventService } from "@/core/services/graduationEventService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkTenantAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const CreateGraduationEventSchema = z.object({
  title: z.string().trim().min(2, "Título do evento é obrigatório"),
  eventDate: z.string().min(8).optional(),
  modalityId: z.string().uuid().optional(),
  masterName: z.string().optional(),
  notes: z.string().optional(),
  candidates: z
    .array(
      z.object({
        studentId: z.string().uuid(),
        modalityId: z.string().uuid(),
        targetRankId: z.string().uuid(),
        targetStripes: z.coerce.number().int().min(0).max(10).default(0),
      })
    )
    .default([]),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const access = checkTenantAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 401 });
    }
    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const events = await GraduationEventService.listEvents(tenant.id);
    return NextResponse.json({ success: true, events });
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
    const parsed = await parseRequestBody(request, CreateGraduationEventSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const event = await GraduationEventService.createEvent({
      tenantId: tenant.id,
      title: body.title,
      eventDate: body.eventDate || new Date().toISOString().split("T")[0],
      modalityId: body.modalityId,
      masterName: body.masterName,
      notes: body.notes,
      candidates: body.candidates || [],
    });

    return NextResponse.json({ success: true, event });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
