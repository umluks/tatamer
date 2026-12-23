import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { StudentService } from "@/core/services/studentService";
import { checkTenantAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const ApproveStudentSchema = z.object({
  action: z.enum(["approve", "reject"]).default("approve"),
  initialModalityId: z.string().uuid("initialModalityId inválido").nullish().transform((v) => v ?? undefined),
  initialRankId: z.string().uuid("initialRankId inválido").nullish().transform((v) => v ?? undefined),
  initialStripes: z.coerce.number().int().min(0).max(10).optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await params;
    const access = checkTenantAccess(req, slug);
    if (!access.allowed || access.role === "teacher") {
      return NextResponse.json({ success: false, error: "Acesso restrito a administradores." }, { status: 403 });
    }
    const parsed = await parseRequestBody(req, ApproveStudentSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;
    const action = body.action;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase
      .from("tenants")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    if (!tenant) {
      return NextResponse.json(
        { success: false, error: "Academia não encontrada." },
        { status: 404 }
      );
    }

    if (action === "approve") {
      const result = await StudentService.approveStudent(
        tenant.id,
        id,
        body.initialModalityId,
        body.initialRankId,
        body.initialStripes
      );
      return NextResponse.json({
        success: true,
        message: "Cadastro do aluno aprovado com sucesso! O atleta já pode acessar o tatame.",
        result,
      });
    } else if (action === "reject") {
      const result = await StudentService.rejectStudent(tenant.id, id);
      return NextResponse.json({
        success: true,
        message: "Solicitação de cadastro recusada.",
        result,
      });
    } else {
      return NextResponse.json(
        { success: false, error: "Ação inválida. Use 'approve' ou 'reject'." },
        { status: 400 }
      );
    }
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Erro ao processar aprovação do aluno." },
      { status: 500 }
    );
  }
}
