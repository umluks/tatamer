import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AttendanceService } from "@/core/services/attendanceService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkTenantAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const UpdateAttendanceSchema = z.object({
  sessionDate: z.string().trim().min(8).optional(),
  notes: z.string().max(1000).nullish().transform((v) => v ?? undefined),
  externalAcademyName: z.string().max(200).nullish().transform((v) => v ?? undefined),
  externalInstructor: z.string().max(200).nullish().transform((v) => v ?? undefined),
  externalLocation: z.string().max(200).nullish().transform((v) => v ?? undefined),
  classId: z.string().uuid("classId inválido").nullish().transform((v) => v ?? undefined),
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
    const parsed = await parseRequestBody(request, UpdateAttendanceSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const attendance = await AttendanceService.updateAttendance(tenant.id, id, {
      sessionDate: body.sessionDate,
      notes: body.notes,
      externalAcademyName: body.externalAcademyName,
      externalInstructor: body.externalInstructor,
      externalLocation: body.externalLocation,
      classId: body.classId,
    });

    return NextResponse.json({ success: true, attendance });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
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
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    await AttendanceService.deleteAttendance(tenant.id, id);
    return NextResponse.json({ success: true, message: "Registro de treino excluído com sucesso." });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
