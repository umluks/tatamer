import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AttendanceService } from "@/core/services/attendanceService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkTenantAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const RollCallSchema = z.object({
  classId: z.string().uuid("classId inválido"),
  sessionDate: z.string().min(8).optional(),
  rollCall: z
    .array(
      z.object({
        studentId: z.string().uuid("studentId inválido"),
        isPresent: z.boolean(),
        notes: z.string().optional(),
      })
    )
    .min(1, "Informe ao menos um aluno na chamada"),
});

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
    const parsed = await parseRequestBody(request, RollCallSchema);
    if (!parsed.success) return parsed.response;
    const { classId, rollCall, sessionDate } = parsed.data;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();

    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const result = await AttendanceService.submitClassRollCall(
      tenant.id,
      classId,
      rollCall,
      sessionDate
    );

    return NextResponse.json({ success: true, result });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
