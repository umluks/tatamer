import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { checkStudentAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const ExternalTrainingSchema = z.object({
  studentId: z.string().uuid("studentId inválido").optional(),
  externalAcademyName: z.string().trim().min(2, "Nome da academia visitada é obrigatório."),
  externalInstructor: z.string().trim().max(150).optional().nullable(),
  externalLocation: z.string().trim().max(200).optional().nullable(),
  sessionDate: z.string().trim().min(8).optional(),
  notes: z.string().max(1000).optional().nullable(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const parsed = await parseRequestBody(req, ExternalTrainingSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;
    const {
      studentId,
      externalAcademyName,
      externalInstructor,
      externalLocation,
      sessionDate,
      notes,
    } = body;

    const access = checkStudentAccess(req, slug, studentId);
    if (!access.allowed) {
      return NextResponse.json({ error: access.error }, { status: 401 });
    }
    const effectiveStudentId = access.role === "student" && access.studentId ? access.studentId : studentId;

    if (!effectiveStudentId || !externalAcademyName) {
      return NextResponse.json(
        { error: "Aluno e Nome da academia visitada são obrigatórios." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ error: "Academia não encontrada." }, { status: 404 });

    const attendanceDate = sessionDate || new Date().toISOString().split("T")[0];

    // Registra o treino externo usando método 'manual' para total conformidade com o constraint do Postgres
    const { data: attendance, error } = await supabase
      .from("attendances")
      .insert({
        tenant_id: tenant.id,
        student_id: effectiveStudentId,
        session_date: attendanceDate,
        checked_in_at: new Date().toISOString(),
        checkin_method: "manual",
        is_external: true,
        external_academy_name: externalAcademyName,
        external_instructor: externalInstructor || null,
        external_location: externalLocation || null,
        teacher_notes: notes ? `[Aula Externa] ${notes}` : "Treino externo / Aula avulsa em outra academia",
      })
      .select()
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: `Erro ao registrar aula avulsa: ${error.message}` }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: "Treino externo em outra academia registrado com sucesso na sua jornada!",
      attendance,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
