import { NextRequest, NextResponse } from "next/server";
import { RetentionService } from "@/core/services/retentionService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkTenantAccess } from "@/lib/rbac";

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
    const { searchParams } = new URL(request.url);
    const daysThreshold = parseInt(searchParams.get("days") || "30", 10);

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();

    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const absentStudents = await RetentionService.getAbsentStudents(tenant.id, daysThreshold);
    return NextResponse.json({ success: true, count: absentStudents.length, absentStudents });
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
    const body = await request.json();

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();

    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    // 1. Disparo para um aluno específico
    if (body.studentId) {
      const result = await RetentionService.sendRetentionMessage({
        tenantId: tenant.id,
        studentId: body.studentId,
        customMessage: body.customMessage,
        daysAbsent: body.daysAbsent || 30,
      });
      return NextResponse.json({ success: true, result });
    }

    // 2. Disparo broadcast em massa para todos os alunos com mais de X dias de ausência
    const daysThreshold = body.daysThreshold || 30;
    const result = await RetentionService.triggerBatchRetention(tenant.id, daysThreshold);

    return NextResponse.json({ success: true, result });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
