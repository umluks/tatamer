import { createClientServer, createAdminClient } from "@/lib/supabase/server";
import { CBJJService } from "./cbjjService";
import { hashPassword } from "@/lib/authAdmin";
import { EmailService } from "./emailService";
import { PushService } from "./pushService";

export interface CreateStudentInput {
  tenantId: string;
  fullName: string;
  email: string;
  cpf?: string;
  phone?: string;
  birthDate: string;
  gender?: string;
  isMinor: boolean;
  emergencyContact?: string;
  emergencyPhone?: string;
  medicalNotes?: string;
  photoUrl?: string;
  initialModalityId?: string;
  initialRankId?: string;
  initialStripes?: number;
  // Se for menor de idade
  guardian?: {
    fullName: string;
    email: string;
    cpf: string;
    phone: string;
    relationshipType: string;
    financialResponsible: boolean;
  };
}

export class StudentService {
  /**
   * Lista alunos de um tenant com filtros de busca, modalidade e status.
   */
  static async listStudents(tenantId: string, search?: string, status?: string) {
    const supabase = createAdminClient();

    let query = supabase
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
        app_users!inner(id, full_name, email, cpf, phone),
        student_graduations(
          id,
          stripes,
          graduation_date,
          modalities(name),
          ranks_config(rank_name, belt_color)
        ),
        student_guardians(
          relationship_type,
          guardians(
            id,
            relationship_type,
            app_users(full_name, phone, email)
          )
        )
      `)
      .eq("tenant_id", tenantId)
      .order("created_at", { ascending: false });

    if (status) {
      query = query.eq("status", status);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    let result = data || [];

    if (search) {
      const term = search.toLowerCase();
      result = result.filter((st: any) => 
        st.app_users?.full_name?.toLowerCase().includes(term) ||
        st.app_users?.email?.toLowerCase().includes(term) ||
        st.app_users?.cpf?.includes(term)
      );
    }

    return result;
  }

  /**
   * Cadastra novo atleta/aluno (Kids ou Adulto) com suporte a responsável legal e validação normativa CBJJ/IBJJF.
   */
  static async createStudent(input: CreateStudentInput) {
    const supabase = createAdminClient();

    // 0. Validação Normativa CBJJ / IBJJF (Idade Civil e Faixas Elegíveis)
    const cbjjAge = CBJJService.calculateCBJJAge(input.birthDate);
    const isActuallyMinor = input.isMinor || cbjjAge < 18;

    if (isActuallyMinor && !input.guardian?.fullName) {
      throw new Error(`Atleta menor de idade (${cbjjAge} anos no ano civil). O cadastro do Responsável Legal é obrigatório segundo as normas da federação.`);
    }

    // Se informou faixa inicial, valida conformidade com a idade CBJJ
    if (input.initialRankId) {
      const { data: rankData } = await supabase
        .from("ranks_config")
        .select("rank_name, modalities(name)")
        .eq("id", input.initialRankId)
        .maybeSingle();

      if (rankData) {
        const modalityName = (rankData as any).modalities?.name || "Jiu-Jitsu";
        const validation = CBJJService.validateStudentRegistration({
          birthDate: input.birthDate,
          fullName: input.fullName,
          isMinor: isActuallyMinor,
          gender: input.gender,
          modalityName,
          rankName: rankData.rank_name,
          stripes: input.initialStripes,
        });

        if (!validation.valid && validation.errors.length > 0) {
          throw new Error(validation.errors.join(" | "));
        }
      }
    }

    // 1. Cria usuário base do aluno com senha padrão fácil e flag de primeiro acesso
    const defaultInitialPassword = "Tatame@123";
    const initialPasswordHash = hashPassword(defaultInitialPassword);

    const { data: user, error: userErr } = await supabase
      .from("app_users")
      .insert({
        tenant_id: input.tenantId,
        email: input.email.toLowerCase().trim(),
        full_name: input.fullName,
        cpf: input.cpf?.replace(/\D/g, "") || null,
        phone: input.phone || null,
        avatar_url: input.photoUrl || null,
        status: "active",
        password_hash: initialPasswordHash,
        must_change_password: true,
      })
      .select()
      .single();

    if (userErr || !user) {
      throw new Error(`Erro ao cadastrar usuário do aluno: ${userErr?.message}`);
    }

    // 2. Atribui perfil 'student'
    await supabase.from("user_roles").insert({
      tenant_id: input.tenantId,
      user_id: user.id,
      role: "student",
    });

    // 3. Cria registro específico na tabela students
    const { data: student, error: studentErr } = await supabase
      .from("students")
      .insert({
        tenant_id: input.tenantId,
        user_id: user.id,
        birth_date: input.birthDate,
        gender: input.gender || null,
        is_minor: isActuallyMinor,
        emergency_contact: input.emergencyContact || null,
        emergency_phone: input.emergencyPhone || null,
        medical_notes: input.medicalNotes || null,
        photo_url: input.photoUrl || null,
        status: "active",
      })
      .select()
      .single();

    if (studentErr || !student) {
      throw new Error(`Erro ao criar perfil de atleta: ${studentErr?.message}`);
    }

    // 4. Se for menor de idade e tiver dados de responsável, cria o vínculo
    if (isActuallyMinor && input.guardian) {
      // Cria ou busca o usuário do responsável
      let guardianUserId: string;

      const { data: existingUser } = await supabase
        .from("app_users")
        .select("id")
        .eq("tenant_id", input.tenantId)
        .eq("email", input.guardian.email.toLowerCase().trim())
        .maybeSingle();

      if (existingUser) {
        guardianUserId = existingUser.id;
      } else {
        const { data: newGuardianUser, error: gUserErr } = await supabase
          .from("app_users")
          .insert({
            tenant_id: input.tenantId,
            email: input.guardian.email.toLowerCase().trim(),
            full_name: input.guardian.fullName,
            cpf: input.guardian.cpf.replace(/\D/g, ""),
            phone: input.guardian.phone,
            status: "active",
          })
          .select()
          .single();

        if (gUserErr || !newGuardianUser) {
          throw new Error(`Erro ao cadastrar responsável: ${gUserErr?.message}`);
        }
        guardianUserId = newGuardianUser.id;

        // Atribui perfil 'guardian'
        await supabase.from("user_roles").insert({
          tenant_id: input.tenantId,
          user_id: guardianUserId,
          role: "guardian",
        });
      }

      // Cria registro na tabela guardians
      const { data: guardianRecord, error: gRecErr } = await supabase
        .from("guardians")
        .insert({
          tenant_id: input.tenantId,
          user_id: guardianUserId,
          relationship_type: input.guardian.relationshipType,
        })
        .select()
        .single();

      if (!gRecErr && guardianRecord) {
        // Vincula aluno ao responsável
        await supabase.from("student_guardians").insert({
          tenant_id: input.tenantId,
          student_id: student.id,
          guardian_id: guardianRecord.id,
          can_pickup: true,
          financial_responsible: input.guardian.financialResponsible,
        });
      }
    }

    // 5. Se foi fornecida graduação inicial (faixa/grau), registra
    if (input.initialModalityId && input.initialRankId) {
      await supabase.from("student_graduations").insert({
        tenant_id: input.tenantId,
        student_id: student.id,
        modality_id: input.initialModalityId,
        rank_id: input.initialRankId,
        stripes: input.initialStripes || 0,
        graduation_date: new Date().toISOString().split("T")[0],
      });
    }

    // 6. Disparo assíncrono de e-mail ao novo atleta com credenciais padrão e aviso de primeiro acesso
    try {
      const { data: tenant } = await supabase
        .from("tenants")
        .select("slug, trade_name, name")
        .eq("id", input.tenantId)
        .maybeSingle();

      if (tenant && input.email) {
        await EmailService.sendStudentWelcomeCredentialsEmail({
          studentName: input.fullName,
          studentEmail: input.email.toLowerCase().trim(),
          studentCpf: input.cpf?.replace(/\D/g, "") || null,
          academyName: tenant.trade_name || tenant.name || "Academia",
          slug: tenant.slug,
          defaultPassword: defaultInitialPassword,
          tenantId: input.tenantId,
        });
      }
    } catch (emailErr) {
      console.warn("Falha não-bloqueante ao despachar e-mail com credenciais do aluno:", emailErr);
    }

    return student;
  }

  /**
   * Promove o aluno de faixa ou adiciona graus.
   */
  static async graduateStudent(
    tenantId: string,
    studentId: string,
    modalityId: string,
    rankId: string,
    stripes: number,
    teacherId?: string
  ) {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from("student_graduations")
      .insert({
        tenant_id: tenantId,
        student_id: studentId,
        modality_id: modalityId,
        rank_id: rankId,
        stripes,
        graduation_date: new Date().toISOString().split("T")[0],
        teacher_id: teacherId || null,
      })
      .select(`
        *,
        modalities(name),
        ranks_config(rank_name, belt_color),
        students(
          app_users(full_name)
        )
      `)
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  /**
   * Aprova o cadastro pendente de um aluno que se auto-cadastrou pelo portal.
   */
  static async approveStudent(
    tenantId: string,
    studentId: string,
    initialModalityId?: string,
    initialRankId?: string,
    initialStripes?: number
  ) {
    const supabase = createAdminClient();

    const { data: student, error: findErr } = await supabase
      .from("students")
      .select("id, user_id, tenant_id")
      .eq("id", studentId)
      .eq("tenant_id", tenantId)
      .maybeSingle();

    if (findErr || !student) {
      throw new Error("Aluno não encontrado nesta academia.");
    }

    // 1. Atualiza status do aluno para 'active'
    const { error: studentUpdateErr } = await supabase
      .from("students")
      .update({ status: "active" })
      .eq("id", studentId)
      .eq("tenant_id", tenantId);

    if (studentUpdateErr) throw new Error(`Erro ao ativar aluno: ${studentUpdateErr.message}`);

    // 2. Atualiza status do app_user para 'active'
    const { error: userUpdateErr } = await supabase
      .from("app_users")
      .update({ status: "active" })
      .eq("id", student.user_id)
      .eq("tenant_id", tenantId);

    if (userUpdateErr) throw new Error(`Erro ao ativar usuário: ${userUpdateErr.message}`);

    // 3. Se fornecido modalidade e faixa inicial na aprovação, registra a graduação
    if (initialModalityId && initialRankId) {
      await supabase.from("student_graduations").insert({
        tenant_id: tenantId,
        student_id: studentId,
        modality_id: initialModalityId,
        rank_id: initialRankId,
        stripes: initialStripes || 0,
        graduation_date: new Date().toISOString().split("T")[0],
      });
    }

    // 4. Notifica o aluno aprovado por e-mail com as credenciais e o aviso de liberação
    try {
      const { data: tenant } = await supabase
        .from("tenants")
        .select("slug, trade_name, name")
        .eq("id", tenantId)
        .maybeSingle();

      const { data: userData } = await supabase
        .from("app_users")
        .select("email, full_name, cpf, password_hash, must_change_password")
        .eq("id", student.user_id)
        .maybeSingle();

      if (tenant && userData && userData.email) {
        let rankName: string | undefined;
        if (initialRankId) {
          const { data: rankData } = await supabase
            .from("modality_ranks")
            .select("name")
            .eq("id", initialRankId)
            .maybeSingle();
          if (rankData?.name) rankName = rankData.name;
        }

        const defaultInitialPassword = "Tatame@123";
        let hasOwnPassword = Boolean(userData.password_hash && !userData.must_change_password);

        // Se ainda não tiver senha definida, aplica a senha padrão e força redefinição no primeiro acesso
        if (!userData.password_hash) {
          await supabase
            .from("app_users")
            .update({
              password_hash: hashPassword(defaultInitialPassword),
              must_change_password: true,
            })
            .eq("id", student.user_id);
          hasOwnPassword = false;
        }

        await EmailService.sendStudentApprovedNotificationEmail({
          studentName: userData.full_name,
          studentEmail: userData.email,
          studentCpf: userData.cpf,
          academyName: tenant.trade_name || tenant.name || "Academia",
          slug: tenant.slug,
          rankName,
          stripes: initialStripes ?? undefined,
          hasOwnPassword,
          defaultPassword: defaultInitialPassword,
          tenantId,
        });

        // Disparo assíncrono de Notificação Push nativa para o PWA do aluno
        try {
          await PushService.sendToUser(student.user_id, {
            title: `🥋 Matrícula Aprovada! Bem-vindo ao tatame`,
            body: `Sua matrícula na ${tenant.trade_name || tenant.name || "Academia"} foi aprovada. Acesse seu portal e veja seus horários!`,
            url: `/academia/${tenant.slug}/aluno`,
            tag: `student-approved-${studentId}`,
          }, tenantId);
        } catch (pushErr) {
          console.warn("Falha não-bloqueante ao despachar notificação push de aprovação de aluno:", pushErr);
        }
      }
    } catch (approveEmailErr) {
      console.warn("Falha não-bloqueante ao despachar e-mail de aprovação de aluno:", approveEmailErr);
    }

    return { success: true, message: "Cadastro do aluno aprovado com sucesso!" };
  }

  /**
   * Recusa/Rejeita a solicitação de cadastro de um aluno.
   */
  static async rejectStudent(tenantId: string, studentId: string) {
    const supabase = createAdminClient();

    const { data: student, error: findErr } = await supabase
      .from("students")
      .select("id, user_id, tenant_id")
      .eq("id", studentId)
      .eq("tenant_id", tenantId)
      .maybeSingle();

    if (findErr || !student) {
      throw new Error("Aluno não encontrado nesta academia.");
    }

    // Atualiza status do aluno para 'rejected'
    await supabase
      .from("students")
      .update({ status: "rejected" })
      .eq("id", studentId)
      .eq("tenant_id", tenantId);

    // Atualiza status do app_user para 'rejected'
    await supabase
      .from("app_users")
      .update({ status: "rejected" })
      .eq("id", student.user_id)
      .eq("tenant_id", tenantId);

    return { success: true, message: "Solicitação de cadastro recusada." };
  }
}
