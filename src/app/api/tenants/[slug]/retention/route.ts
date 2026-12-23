import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { RetentionService } from "@/core/services/retentionService";
import { AIUsageService } from "@/core/ai/aiTelemetryService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkTenantAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const RetentionPostSchema = z.object({
  action: z.enum(["generate_ai_draft", "send_single", "batch"]).optional(),
  studentId: z.string().uuid("studentId inválido").optional(),
  studentName: z.string().optional(),
  isMinor: z.boolean().optional(),
  rankName: z.string().optional(),
  customMessage: z.string().max(2000).optional(),
  daysAbsent: z.coerce.number().int().min(1).max(3650).optional(),
  daysThreshold: z.coerce.number().int().min(1).max(3650).optional(),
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
    const { searchParams } = new URL(request.url);
    const daysThreshold = parseInt(searchParams.get("days") || "30", 10);

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();

    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const absentStudents = await RetentionService.getAbsentStudents(tenant.id, daysThreshold);
    return NextResponse.json({ success: true, count: absentStudents.length, absentStudents });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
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

    const parsed = await parseRequestBody(request, RetentionPostSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase
      .from("tenants")
      .select("id, trade_name")
      .eq("slug", slug)
      .maybeSingle();

    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    // 0. Geração assistida por IA de rascunho empático (sem vazar PII)
    if (body.action === "generate_ai_draft") {
      const quota = await AIUsageService.checkMonthlyQuota(tenant.id);
      if (!quota.allowed) {
        return NextResponse.json({ success: false, error: quota.message }, { status: 429 });
      }
      const draftResult = await RetentionService.generateAIRetentionDraft({
        tenantId: tenant.id,
        academyName: tenant.trade_name || slug,
        studentName: body.studentName || "Atleta",
        daysAbsent: body.daysAbsent || 30,
        isMinor: body.isMinor,
        rankName: body.rankName,
      });
      return NextResponse.json({ success: true, ...draftResult });
    }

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
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
