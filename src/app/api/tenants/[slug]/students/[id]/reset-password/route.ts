import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { hashPassword } from "@/lib/authAdmin";
import { checkTenantAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const ResetStudentPasswordSchema = z.object({
  newPassword: z.string().trim().min(6, "A nova senha deve ter no mínimo 6 caracteres.").optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await params;
    const access = checkTenantAccess(request, slug);
    if (!access.allowed || access.role === "teacher") {
      return NextResponse.json({ success: false, error: "Acesso restrito a administradores." }, { status: 403 });
    }
    const parsed = await parseRequestBody(request, ResetStudentPasswordSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;
    const supabase = createAdminClient();

    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const { data: student } = await supabase
      .from("students")
      .select("id, user_id, app_users(id, full_name, email, cpf)")
      .eq("tenant_id", tenant.id)
      .eq("id", id)
      .maybeSingle();

    if (!student || !student.user_id) {
      return NextResponse.json({ success: false, error: "Aluno não encontrado." }, { status: 404 });
    }

    // Se fornecida nova senha ou gera senha aleatória segura
    const newPassword = body.newPassword?.trim() || `Tatame@${Math.floor(1000 + Math.random() * 9000)}`;
    const passwordHash = hashPassword(newPassword);

    const { error } = await supabase
      .from("app_users")
      .update({
        password_hash: passwordHash,
        must_change_password: true,
      })
      .eq("id", student.user_id);

    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });

    const studentName = (student.app_users as any)?.full_name || "Aluno";

    return NextResponse.json({
      success: true,
      message: `Senha do aluno ${studentName} resetada com sucesso!`,
      tempPassword: newPassword,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
