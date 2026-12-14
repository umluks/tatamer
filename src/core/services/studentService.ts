import { createAdminClient } from "@/lib/supabase/server";
import { CBJJService } from "./cbjjService";
import { hashPassword, generateTempPassword } from "@/lib/authAdmin";
import { EmailService } from "./emailService";
import { PushService } from "./pushService";
import { checkPlanQuota } from "./planQuotaService";
import {
  sanitizeString,
  sanitizeEmail,
  sanitizeCpf,
  sanitizePhone,
  stripSensitiveFields,
} from "@/lib/sanitize";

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

export type StudentSortOption = "name_asc" | "name_desc" | "newest" | "oldest" | "status";

const ptBrCollator = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });

export class StudentService {
  /**
   * Lista alunos de um tenant com filtros de busca, status e ordenação alfabética em português.
   */
  static async listStudents(
    tenantId: string,
    search?: string,
    status?: string,
    sortBy: StudentSortOption = "name_asc"
  ) {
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
          can_pickup,
          financial_responsible,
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
      const digits = search.replace(/\D/g, "");
      result = result.filter((st: any) =>
        st.app_users?.full_name?.toLowerCase().includes(term) ||
        st.app_users?.email?.toLowerCase().includes(term) ||
        (digits && st.app_users?.cpf?.includes(digits))
      );
    }

    // Ordenação alfabética pt-BR por nome completo (padrão) ou critérios selecionados
    result.sort((a: any, b: any) => {
      const nameA = (a.app_users?.full_name || "").trim();
      const nameB = (b.app_users?.full_name || "").trim();
      switch (sortBy) {
        case "name_desc":
          return ptBrCollator.compare(nameB, nameA);
        case "newest":
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        case "oldest":
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        case "status":
          return ptBrCollator.compare(a.status || "", b.status || "") || ptBrCollator.compare(nameA, nameB);
        case "name_asc":
        default:
          return ptBrCollator.compare(nameA, nameB);
      }
    });

    return stripSensitiveFields(result);
  }

  /**
   * Cadastra novo atleta/aluno (Kids ou Adulto) com suporte a responsável legal e validação normativa CBJJ/IBJJF.
   */
  static async createStudent(input: CreateStudentInput) {
    const quota = await checkPlanQuota(input.tenantId, "students");
    if (!quota.allowed) {
      throw new Error(quota.message || "Limite de alunos do plano atingido.");
    }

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

    // 1. Sanitização de entradas e recuperação/criação de usuário
    const defaultInitialPassword = generateTempPassword(12);
    const fullName = sanitizeString(input.fullName);
    const normalizedEmail = sanitizeEmail(input.email);
    const cleanCpf = sanitizeCpf(input.cpf);
    const phone = sanitizePhone(input.phone);
    const emergencyContact = sanitizeString(input.emergencyContact) || null;
    const emergencyPhone = sanitizePhone(input.emergencyPhone);
    const medicalNotes = sanitizeString(input.medicalNotes) || null;

    if (!normalizedEmail) {
      throw new Error("E-mail inválido ou não fornecido.");
    }
    if (!fullName) {
      throw new Error("Nome completo é obrigatório.");
    }

    // Verifica se já existe um app_user com este e-mail nesta academia
    const { data: existingAppUser } = await supabase
      .from("app_users")
      .select("id, full_name, email, status")
      .eq("tenant_id", input.tenantId)
      .eq("email", normalizedEmail)
      .maybeSingle();

    let studentRecord: any = null;
    let studentUserId: string;

    if (existingAppUser) {
      // Verifica se o usuário já possui perfil de atleta na tabela students
      const { data: existingStudent } = await supabase
        .from("students")
        .select("id, user_id, status, is_minor")
        .eq("tenant_id", input.tenantId)
        .eq("user_id", existingAppUser.id)
        .maybeSingle();

      if (existingStudent) {
        // Se o atleta já estiver com status ativo nesta academia, bloqueia com mensagem clara em português
        if (existingStudent.status === "active") {
          throw new Error(
            `Já existe um aluno ativo cadastrado com o e-mail "${normalizedEmail}" (${existingAppUser.full_name}). Para atualizar os dados deste atleta, utilize o botão "Editar Dados" na listagem de alunos.`
          );
        }

        // Se o atleta existia mas estava inativo, trancado, recusado ou pendente: reativa e atualiza os dados
        studentUserId = existingAppUser.id;

        // Atualiza status e dados do app_user
        await supabase
          .from("app_users")
          .update({
            full_name: fullName,
            cpf: cleanCpf || undefined,
            phone: phone || undefined,
            avatar_url: input.photoUrl || undefined,
            status: "active",
          })
          .eq("id", existingAppUser.id);

        // Atualiza e reativa o registro em students
        const { data: updatedStudent, error: reactivateErr } = await supabase
          .from("students")
          .update({
            birth_date: input.birthDate,
            gender: input.gender || null,
            is_minor: isActuallyMinor,
            emergency_contact: emergencyContact,
            emergency_phone: emergencyPhone,
            medical_notes: medicalNotes,
            photo_url: input.photoUrl || null,
            status: "active",
          })
          .eq("id", existingStudent.id)
          .select()
          .single();

        if (reactivateErr || !updatedStudent) {
          throw new Error(`Erro ao reativar cadastro do atleta: ${reactivateErr?.message}`);
        }

        studentRecord = updatedStudent;
      } else {
        // O app_user existe (ex: cadastrado anteriormente como responsável ou recepcionista), mas não possui perfil de atleta
        studentUserId = existingAppUser.id;

        await supabase
          .from("app_users")
          .update({
            full_name: fullName,
            cpf: cleanCpf || undefined,
            phone: phone || undefined,
            avatar_url: input.photoUrl || undefined,
            status: "active",
          })
          .eq("id", existingAppUser.id);
      }
    } else {
      // Usuário inédito: cria registro em app_users
      const initialPasswordHash = hashPassword(defaultInitialPassword);

      const { data: newUser, error: userErr } = await supabase
        .from("app_users")
        .insert({
          tenant_id: input.tenantId,
          email: normalizedEmail,
          full_name: fullName,
          cpf: cleanCpf,
          phone: phone,
          avatar_url: input.photoUrl || null,
          status: "active",
          password_hash: initialPasswordHash,
          must_change_password: true,
        })
        .select()
        .single();

      if (userErr || !newUser) {
        if (userErr?.code === "23505" || userErr?.message?.includes("unique constraint") || userErr?.message?.includes("duplicate key")) {
          throw new Error(`Já existe um usuário cadastrado com o e-mail "${normalizedEmail}" nesta academia.`);
        }
        throw new Error(`Erro ao cadastrar usuário do aluno: ${userErr?.message}`);
      }

      studentUserId = newUser.id;
    }

    // 2. Garante atribuição do perfil 'student' com upsert para não violar restrição única
    await supabase.from("user_roles").upsert(
      {
        tenant_id: input.tenantId,
        user_id: studentUserId,
        role: "student",
      },
      { onConflict: "tenant_id,user_id,role" }
    );

    // 3. Se for novo atleta, cria registro específico na tabela students
    if (!studentRecord) {
      const { data: newStudent, error: studentErr } = await supabase
        .from("students")
        .insert({
          tenant_id: input.tenantId,
          user_id: studentUserId,
          birth_date: input.birthDate,
          gender: input.gender || null,
          is_minor: isActuallyMinor,
          emergency_contact: emergencyContact,
          emergency_phone: emergencyPhone,
          medical_notes: medicalNotes,
          photo_url: input.photoUrl || null,
          status: "active",
        })
        .select()
        .single();

      if (studentErr || !newStudent) {
        throw new Error(`Erro ao criar perfil de atleta: ${studentErr?.message}`);
      }

      studentRecord = newStudent;
    }

    const student = studentRecord;

    // 4. Se for menor de idade e tiver dados de responsável, cria o vínculo
    if (isActuallyMinor && input.guardian) {
      const guardianFullName = sanitizeString(input.guardian.fullName);
      const guardianEmail = sanitizeEmail(input.guardian.email);
      const guardianCpf = sanitizeCpf(input.guardian.cpf) || "";
      const guardianPhone = sanitizePhone(input.guardian.phone) || "";

      // Cria ou busca o usuário do responsável
      let guardianUserId: string;

      const { data: existingUser } = await supabase
        .from("app_users")
        .select("id")
        .eq("tenant_id", input.tenantId)
        .eq("email", guardianEmail)
        .maybeSingle();

      if (existingUser) {
        guardianUserId = existingUser.id;
      } else {
        const { data: newGuardianUser, error: gUserErr } = await supabase
          .from("app_users")
          .insert({
            tenant_id: input.tenantId,
            email: guardianEmail,
            full_name: guardianFullName,
            cpf: guardianCpf,
            phone: guardianPhone,
            status: "active",
          })
          .select()
          .single();

        if (gUserErr || !newGuardianUser) {
          throw new Error(`Erro ao cadastrar responsável: ${gUserErr?.message}`);
        }
        guardianUserId = newGuardianUser.id;

        // Atribui perfil 'guardian' com upsert
        await supabase.from("user_roles").upsert(
          {
            tenant_id: input.tenantId,
            user_id: guardianUserId,
            role: "guardian",
          },
          { onConflict: "tenant_id,user_id,role" }
        );
      }

      // Cria ou recupera registro na tabela guardians
      let guardianRecordId: string;
      const { data: existingGuardianRecord } = await supabase
        .from("guardians")
        .select("id")
        .eq("tenant_id", input.tenantId)
        .eq("user_id", guardianUserId)
        .maybeSingle();

      if (existingGuardianRecord) {
        guardianRecordId = existingGuardianRecord.id;
      } else {
        const { data: newGuardianRecord, error: gRecErr } = await supabase
          .from("guardians")
          .insert({
            tenant_id: input.tenantId,
            user_id: guardianUserId,
            relationship_type: input.guardian.relationshipType,
          })
          .select()
          .single();

        if (gRecErr || !newGuardianRecord) {
          throw new Error(`Erro ao registrar vínculo de responsável: ${gRecErr?.message}`);
        }
        guardianRecordId = newGuardianRecord.id;
      }

      // Vincula aluno ao responsável (upsert para evitar duplicata)
      await supabase.from("student_guardians").upsert(
        {
          tenant_id: input.tenantId,
          student_id: student.id,
          guardian_id: guardianRecordId,
          can_pickup: true,
          financial_responsible: input.guardian.financialResponsible,
        },
        { onConflict: "student_id,guardian_id" }
      );
    }

    // 5. Se foi fornecida graduação inicial (faixa/grau), registra caso ainda não exista
    if (input.initialModalityId && input.initialRankId) {
      const { data: existingGrad } = await supabase
        .from("student_graduations")
        .select("id")
        .eq("tenant_id", input.tenantId)
        .eq("student_id", student.id)
        .eq("modality_id", input.initialModalityId)
        .eq("rank_id", input.initialRankId)
        .maybeSingle();

      if (!existingGrad) {
        await supabase.from("student_graduations").insert({
          tenant_id: input.tenantId,
          student_id: student.id,
          modality_id: input.initialModalityId,
          rank_id: input.initialRankId,
          stripes: input.initialStripes || 0,
          graduation_date: new Date().toISOString().split("T")[0],
        });
      }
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

    return stripSensitiveFields(student);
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
            .from("ranks_config")
            .select("rank_name")
            .eq("id", initialRankId)
            .maybeSingle();
          if (rankData?.rank_name) rankName = rankData.rank_name;
        }

        const defaultInitialPassword = generateTempPassword(12);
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
