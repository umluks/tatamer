import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { CBJJService } from "@/core/services/cbjjService";
import { checkTenantAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const PatchStudentSchema = z.object({
  fullName: z.string().trim().min(2).optional(),
  email: z.string().trim().email("E-mail inválido").optional().or(z.literal("")),
  cpf: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  birthDate: z.string().min(4).optional(),
  gender: z.string().optional().nullable(),
  emergencyContact: z.string().optional().nullable(),
  emergencyPhone: z.string().optional().nullable(),
  medicalNotes: z.string().optional().nullable(),
  photoUrl: z.string().optional().nullable(),
  status: z.enum(["active", "inactive", "suspended", "pending", "rejected"]).optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await params;
    const access = checkTenantAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 401 });
    }
    const supabase = createAdminClient();

    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const { data: student, error } = await supabase
      .from("students")
      .select(`
        id,
        birth_date,
        gender,
        is_minor,
        emergency_contact,
        emergency_phone,
        medical_notes,
        photo_url,
        status,
        created_at,
        app_users!inner(id, full_name, email, cpf, phone, avatar_url),
        student_graduations(
          id,
          stripes,
          graduation_date,
          certificate_url,
          modalities(name),
          ranks_config(rank_name, belt_color)
        ),
        student_guardians(
          id,
          relationship_type,
          guardians(
            id,
            relationship_type,
            app_users(id, full_name, email, phone, cpf)
          )
        )
      `)
      .eq("tenant_id", tenant.id)
      .eq("id", id)
      .maybeSingle();

    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    if (!student) return NextResponse.json({ success: false, error: "Aluno não encontrado." }, { status: 404 });

    return NextResponse.json({ success: true, student });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await params;
    const access = checkTenantAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 401 });
    }
    const parsed = await parseRequestBody(request, PatchStudentSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;
    const supabase = createAdminClient();

    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const { data: student } = await supabase
      .from("students")
      .select("id, user_id, birth_date, is_minor, emergency_contact, emergency_phone, status")
      .eq("tenant_id", tenant.id)
      .eq("id", id)
      .maybeSingle();

    if (!student) return NextResponse.json({ success: false, error: "Aluno não encontrado." }, { status: 404 });

    // Determina se a requisição é apenas uma alteração de status (ex: inativar ou reativar)
    const isOnlyStatusUpdate = Object.keys(body).length === 1 && body.status !== undefined;

    // Determina idade e menoridade
    const targetBirthDate = body.birthDate || student.birth_date;
    const age = targetBirthDate ? CBJJService.calculateCBJJAge(targetBirthDate) : 20;
    const isMinor = age < 18;

    // Se estiver atualizando dados cadastrais de menor de idade (não apenas o status), exige contato de emergência
    if (!isOnlyStatusUpdate && isMinor && (body.birthDate !== undefined || body.emergencyContact !== undefined || body.emergencyPhone !== undefined)) {
      const emergencyContact = (body.emergencyContact !== undefined ? body.emergencyContact : student.emergency_contact)?.trim();
      const emergencyPhone = (body.emergencyPhone !== undefined ? body.emergencyPhone : student.emergency_phone)?.trim();

      if (!emergencyContact || !emergencyPhone) {
        return NextResponse.json(
          {
            success: false,
            error: "Para atletas menores de 18 anos, é obrigatório preencher o nome e telefone do contato de emergência.",
          },
          { status: 400 }
        );
      }
    }

    // Se e-mail foi fornecido, valida se já existe outro usuário com o mesmo e-mail nesta academia
    if (body.email) {
      const cleanEmail = body.email.trim().toLowerCase();
      const { data: existingEmailUser } = await supabase
        .from("app_users")
        .select("id, full_name")
        .eq("tenant_id", tenant.id)
        .eq("email", cleanEmail)
        .neq("id", student.user_id)
        .maybeSingle();

      if (existingEmailUser) {
        return NextResponse.json(
          {
            success: false,
            error: `O e-mail "${cleanEmail}" já está cadastrado para outro usuário (${existingEmailUser.full_name}) nesta academia.`,
          },
          { status: 400 }
        );
      }
    }

    // Se CPF foi fornecido, valida se já existe outro usuário com o mesmo CPF
    if (body.cpf) {
      const cleanCpf = body.cpf.replace(/\D/g, "");
      if (cleanCpf) {
        const { data: existingUser } = await supabase
          .from("app_users")
          .select("id, full_name")
          .eq("tenant_id", tenant.id)
          .eq("cpf", cleanCpf)
          .neq("id", student.user_id)
          .maybeSingle();

        if (existingUser) {
          return NextResponse.json(
            {
              success: false,
              error: `Já existe outro atleta cadastrado com este CPF (${existingUser.full_name}) nesta academia.`,
            },
            { status: 400 }
          );
        }
      }
    }

    // Atualiza app_users
    const userUpdates: any = {};
    if (body.fullName !== undefined) userUpdates.full_name = body.fullName.trim();
    if (body.email !== undefined) userUpdates.email = body.email.trim().toLowerCase();
    if (body.cpf !== undefined) userUpdates.cpf = (body.cpf || "").replace(/\D/g, "") || null;
    if (body.phone !== undefined) userUpdates.phone = body.phone || null;
    if (body.status !== undefined) userUpdates.status = body.status;

    if (Object.keys(userUpdates).length > 0) {
      const { error: userUpdateErr } = await supabase
        .from("app_users")
        .update(userUpdates)
        .eq("id", student.user_id);

      if (userUpdateErr) {
        if (userUpdateErr.code === "23505" || userUpdateErr.message?.includes("unique constraint") || userUpdateErr.message?.includes("duplicate key")) {
          return NextResponse.json(
            { success: false, error: "O e-mail informado já está em uso por outro usuário nesta academia." },
            { status: 400 }
          );
        }
        return NextResponse.json({ success: false, error: `Erro ao atualizar usuário do aluno: ${userUpdateErr.message}` }, { status: 500 });
      }
    }

    // Atualiza students
    const studentUpdates: any = {
      is_minor: isMinor,
    };
    if (body.birthDate !== undefined) studentUpdates.birth_date = body.birthDate;
    if (body.gender !== undefined) studentUpdates.gender = body.gender;
    if (body.emergencyContact !== undefined) studentUpdates.emergency_contact = body.emergencyContact || null;
    if (body.emergencyPhone !== undefined) studentUpdates.emergency_phone = body.emergencyPhone || null;
    if (body.medicalNotes !== undefined) studentUpdates.medical_notes = body.medicalNotes || null;
    if (body.photoUrl !== undefined) studentUpdates.photo_url = body.photoUrl || null;
    if (body.status !== undefined) studentUpdates.status = body.status;

    const { data: updatedStudent, error: updateErr } = await supabase
      .from("students")
      .update(studentUpdates)
      .eq("id", id)
      .select(`
        id,
        birth_date,
        gender,
        is_minor,
        emergency_contact,
        emergency_phone,
        medical_notes,
        photo_url,
        status,
        app_users!inner(id, full_name, email, cpf, phone)
      `)
      .maybeSingle();

    if (updateErr) return NextResponse.json({ success: false, error: updateErr.message }, { status: 500 });

    return NextResponse.json({
      success: true,
      message: "Dados do aluno atualizados com sucesso!",
      student: updatedStudent,
    });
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
    if (!access.allowed || access.role === "teacher") {
      return NextResponse.json({ success: false, error: "Apenas administradores podem excluir alunos." }, { status: 403 });
    }
    const supabase = createAdminClient();

    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const { data: student } = await supabase
      .from("students")
      .select("id, user_id")
      .eq("tenant_id", tenant.id)
      .eq("id", id)
      .maybeSingle();

    if (!student) return NextResponse.json({ success: false, error: "Aluno não encontrado." }, { status: 404 });

    // Remove o aluno (deleta registros de vínculo ou o aluno em cascata)
    await supabase.from("students").delete().eq("id", id);
    if (student.user_id) {
      await supabase.from("user_roles").delete().eq("user_id", student.user_id).eq("role", "student");
      await supabase.from("app_users").delete().eq("id", student.user_id);
    }

    return NextResponse.json({ success: true, message: "Aluno excluído com sucesso do sistema." });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
