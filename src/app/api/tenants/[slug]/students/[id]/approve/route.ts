import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { StudentService } from "@/core/services/studentService";
import { checkTenantAccess } from "@/lib/rbac";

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
    const body = await req.json();
    const action = body.action || "approve";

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
