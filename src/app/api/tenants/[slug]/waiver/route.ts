import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { WaiverService } from "@/core/services/waiverService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkStudentAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const SignWaiverSchema = z.object({
  studentId: z.string().uuid("studentId inválido"),
  signatureBase64: z.string().min(10, "Assinatura obrigatória"),
  medicalNotes: z.string().max(2000).optional(),
  emergencyContact: z.string().max(150).optional(),
  emergencyPhone: z.string().max(30).optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get("studentId");

    if (!studentId) {
      return NextResponse.json({ success: false, error: "studentId é obrigatório." }, { status: 400 });
    }

    const access = checkStudentAccess(request, slug, studentId);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 403 });
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const waiver = await WaiverService.getWaiverStatus(tenant.id, studentId);
    return NextResponse.json({ success: true, ...waiver });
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
    const parsed = await parseRequestBody(request, SignWaiverSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;

    const access = checkStudentAccess(request, slug, body.studentId);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 403 });
    }
    const effectiveStudentId = access.role === "student" && access.studentId ? access.studentId : body.studentId;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const result = await WaiverService.signWaiver({
      tenantId: tenant.id,
      studentId: effectiveStudentId,
      signatureBase64: body.signatureBase64,
      medicalNotes: body.medicalNotes,
      emergencyContact: body.emergencyContact,
      emergencyPhone: body.emergencyPhone,
    });

    return NextResponse.json({ success: true, student: result });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
