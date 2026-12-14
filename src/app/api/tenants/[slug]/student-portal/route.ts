import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { hashPassword } from "@/lib/authAdmin";
import { checkStudentAccess } from "@/lib/rbac";
import { PaymentService } from "@/core/services/paymentService";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get("studentId");

    const access = checkStudentAccess(request, slug, studentId);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 401 });
    }
    const effectiveRequestedId = access.role === "student" && access.studentId ? access.studentId : studentId;

    let activeTenant: any = null;

    let studentData: any = null;
    let graduationsData: any[] = [];
    let attendancesData: any[] = [];
    let invoicesData: any[] = [];
    let classesData: any[] = [];
    let ranksData: any[] = [];

    try {
      const supabase = createAdminClient();
      const { data: tenant } = await supabase
        .from("tenants")
        .select("id, trade_name, visual_identity")
        .eq("slug", slug)
        .maybeSingle();

      if (tenant) {
        activeTenant = tenant;
        if (slug === "distrito-61") {
          const vi = (tenant.visual_identity as any) || {};
          activeTenant.visual_identity = {
            ...vi,
            logoUrl: vi.logoUrl || "/tenants/distrito-61/logo.svg",
            primaryColor: vi.primaryColor || "#C62828",
            secondaryColor: vi.secondaryColor || "#111111",
            backgroundColor: vi.backgroundColor || "#111111",
            textColor: vi.textColor || "#F4F4F1",
            mutedColor: vi.mutedColor || "#979BA6",
          };
        }

        const targetId = effectiveRequestedId;

        if (targetId) {
          const [
            { data: student },
            { data: graduations },
            { data: attendances },
            invoices,
            { data: classes },
            { data: availableRanks },
          ] = await Promise.all([
            supabase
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
                app_users!inner(full_name, email, cpf, phone, avatar_url),
                student_guardians(
                  can_pickup,
                  financial_responsible,
                  guardians(
                    id,
                    relationship_type,
                    app_users(full_name, phone, cpf, email)
                  )
                )
              `)
              .eq("id", targetId)
              .eq("tenant_id", activeTenant.id)
              .maybeSingle(),

            supabase
              .from("student_graduations")
              .select(`
                id,
                stripes,
                graduation_date,
                certificate_url,
                instructor_name,
                modalities(name),
                ranks_config(rank_name, belt_color, max_stripes)
              `)
              .eq("student_id", targetId)
              .order("graduation_date", { ascending: false }),

            supabase
              .from("attendances")
              .select(`
                id,
                session_date,
                checked_in_at,
                checkin_method,
                is_external,
                external_academy_name,
                external_instructor,
                external_location,
                teacher_notes,
                classes(name, modalities(name))
              `)
              .eq("student_id", targetId)
              .order("session_date", { ascending: false })
              .limit(50),

            PaymentService.listStudentInvoices(activeTenant.id, targetId).catch(() => []),

            supabase
              .from("classes")
              .select(`
                id,
                name,
                age_group,
                skill_level,
                class_schedules(day_of_week, start_time, end_time)
              `)
              .eq("tenant_id", activeTenant.id)
              .eq("is_active", true),

            supabase
              .from("ranks_config")
              .select(`
                id,
                rank_name,
                belt_color,
                order_index,
                min_classes_required,
                min_months_required,
                max_stripes,
                modalities(name)
              `)
              .eq("tenant_id", activeTenant.id)
              .eq("is_active", true)
              .order("order_index", { ascending: true }),
          ]);

          if (student) studentData = student;
          if (graduations && graduations.length > 0) graduationsData = graduations;
          if (attendances && attendances.length > 0) attendancesData = attendances;
          if (invoices && invoices.length > 0) invoicesData = invoices;
          if (classes && classes.length > 0) classesData = classes;
          if (availableRanks && availableRanks.length > 0) ranksData = availableRanks;
        }
      }
    } catch {
      // Falha graciosa mantendo defaults
    }

    if (!activeTenant) {
      if (slug === "distrito-61") {
        activeTenant = {
          id: "distrito-61",
          trade_name: "DISTRITO 61",
          visual_identity: {
            logoUrl: "/tenants/distrito-61/logo.svg",
            primaryColor: "#C62828",
            secondaryColor: "#111111",
            backgroundColor: "#111111",
            textColor: "#F4F4F1",
            mutedColor: "#979BA6",
          },
        };
      } else {
        return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
      }
    }

    // Se não encontrou dados reais de aluno no banco, retorna erro 404 (sem inventar graduações fictícias)
    if (!studentData) {
      return NextResponse.json({ success: false, error: "Atleta não encontrado nesta academia." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      tenant: activeTenant,
      student: studentData,
      graduations: graduationsData,
      attendances: attendancesData,
      invoices: invoicesData,
      classes: classesData,
      availableRanks: ranksData,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

/**
 * PATCH /api/tenants/[slug]/student-portal
 * Permite que o próprio aluno edite seus dados cadastrais completos:
 * - Nome completo, e-mail, telefone/WhatsApp, CPF
 * - Data de nascimento, gênero/sexo
 * - Contato e telefone de emergência
 * - Observações médicas / alergias
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const body = await request.json();

    const {
      studentId,
      fullName,
      email,
      phone,
      birthDate,
      gender,
      cpf,
      emergencyContact,
      emergencyPhone,
      medicalNotes,
      photoUrl,
      newPassword,
    } = body;

    const access = checkStudentAccess(request, slug, studentId);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 401 });
    }
    const effectiveStudentId = access.role === "student" && access.studentId ? access.studentId : studentId;

    if (!effectiveStudentId) {
      return NextResponse.json(
        { success: false, error: "Identificador do aluno é obrigatório." },
        { status: 400 }
      );
    }

    if (!fullName || !fullName.trim()) {
      return NextResponse.json(
        { success: false, error: "Nome completo é obrigatório." },
        { status: 400 }
      );
    }

    const cleanEmail = email ? email.toLowerCase().trim() : undefined;
    const cleanCpf = cpf ? cpf.replace(/\D/g, "") : null;
    const cleanPhone = phone ? phone.trim() : null;
    const cleanEmergencyPhone = emergencyPhone ? emergencyPhone.trim() : null;

    // Calcula se é menor de idade de forma exata (sem deslocamento UTC)
    let isMinor = false;
    if (birthDate) {
      const [bY, bM, bD] = String(birthDate).split("T")[0].split("-").map(Number);
      const now = new Date();
      let exactAge = now.getFullYear() - bY;
      if (now.getMonth() + 1 < bM || (now.getMonth() + 1 === bM && now.getDate() < bD)) {
        exactAge -= 1;
      }
      isMinor = Number.isFinite(exactAge) ? exactAge < 18 : false;
    }

    // Se for menor de idade, contato de emergência e telefone de emergência são obrigatórios
    if (isMinor) {
      if (!emergencyContact?.trim() || !cleanEmergencyPhone) {
        return NextResponse.json(
          {
            success: false,
            error: "Para atletas menores de 18 anos, é obrigatório preencher o Nome e o Telefone do Contato de Emergência.",
          },
          { status: 400 }
        );
      }
    }

    try {
      const supabase = createAdminClient();

      // 1. Localiza a academia
      const { data: tenant } = await supabase
        .from("tenants")
        .select("id, slug, trade_name")
        .eq("slug", slug)
        .maybeSingle();

      if (tenant) {
        // 2. Busca o aluno na academia
        const { data: studentRecord } = await supabase
          .from("students")
          .select("id, user_id, tenant_id")
          .eq("id", effectiveStudentId)
          .eq("tenant_id", tenant.id)
          .maybeSingle();

        if (studentRecord) {
          // 3. Atualiza dados do usuário em app_users
          const userUpdates: Record<string, any> = {
            full_name: fullName.trim(),
          };
          if (cleanEmail) userUpdates.email = cleanEmail;
          if (cleanPhone !== undefined) userUpdates.phone = cleanPhone;
          if (cleanCpf !== undefined) userUpdates.cpf = cleanCpf;
          if (photoUrl !== undefined) userUpdates.avatar_url = photoUrl || null;
          if (newPassword && typeof newPassword === "string" && newPassword.trim().length >= 6) {
            userUpdates.password_hash = hashPassword(newPassword.trim());
          }

          await supabase
            .from("app_users")
            .update(userUpdates)
            .eq("id", studentRecord.user_id)
            .eq("tenant_id", tenant.id);

          // 4. Atualiza dados na tabela students
          const studentUpdates: Record<string, any> = {};
          if (birthDate) studentUpdates.birth_date = birthDate;
          if (gender !== undefined) studentUpdates.gender = gender;
          if (emergencyContact !== undefined) studentUpdates.emergency_contact = emergencyContact.trim();
          if (cleanEmergencyPhone !== undefined) studentUpdates.emergency_phone = cleanEmergencyPhone;
          if (medicalNotes !== undefined) studentUpdates.medical_notes = medicalNotes;
          if (photoUrl !== undefined) studentUpdates.photo_url = photoUrl || null;
          studentUpdates.is_minor = isMinor;

          const { data: updatedStudent, error: updateErr } = await supabase
            .from("students")
            .update(studentUpdates)
            .eq("id", effectiveStudentId)
            .eq("tenant_id", tenant.id)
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
              app_users!inner (
                id,
                full_name,
                email,
                phone,
                cpf,
                avatar_url
              )
            `)
            .single();

          if (!updateErr && updatedStudent) {
            return NextResponse.json({
              success: true,
              message: "Seus dados foram atualizados com sucesso!",
              student: updatedStudent,
            });
          }
          return NextResponse.json(
            { success: false, error: updateErr?.message || "Erro ao atualizar dados do aluno." },
            { status: 400 }
          );
        }
      }
      return NextResponse.json({ success: false, error: "Aluno não encontrado nesta academia." }, { status: 404 });
    } catch (dbErr: any) {
      return NextResponse.json(
        { success: false, error: dbErr?.message || "Erro ao persistir atualização do aluno." },
        { status: 500 }
      );
    }
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Erro ao atualizar dados do aluno." },
      { status: 500 }
    );
  }
}
