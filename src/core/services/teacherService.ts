import { createAdminClient } from "@/lib/supabase/server";
import { hashPassword, generateTempPassword } from "@/lib/authAdmin";
import { checkPlanQuota } from "./planQuotaService";

export interface CreateTeacherInput {
  tenantId: string;
  fullName: string;
  email: string;
  phone?: string;
  cpf?: string;
  biography?: string;
  federationRegistry?: string;
  signatureImageUrl?: string;
  password?: string;
}

export class TeacherService {
  /**
   * Lista todos os professores da academia.
   */
  static async listTeachers(tenantId: string) {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from("teachers")
      .select(`
        id,
        user_id,
        biography,
        federation_registry,
        photo_url,
        is_active,
        created_at,
        app_users!inner(id, full_name, email, phone, cpf, status, avatar_url),
        classes(id, name, age_group, modalities(name))
      `)
      .eq("tenant_id", tenantId)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    return data || [];
  }

  /**
   * Cadastra novo professor na academia com perfil de acesso docente limitado.
   */
  static async createTeacher(input: CreateTeacherInput) {
    const quota = await checkPlanQuota(input.tenantId, "teachers");
    if (!quota.allowed) {
      throw new Error(quota.message || "Limite de professores do plano atingido.");
    }

    const supabase = createAdminClient();

    const defaultPassword = generateTempPassword(12);
    const finalPassword = input.password && input.password.trim().length >= 6 ? input.password.trim() : defaultPassword;
    const passwordHash = hashPassword(finalPassword);

    // 1. Cria usuário com senha e obrigatoriedade de troca de senha no primeiro acesso
    const { data: user, error: userErr } = await supabase
      .from("app_users")
      .insert({
        tenant_id: input.tenantId,
        email: input.email.toLowerCase().trim(),
        full_name: input.fullName.trim(),
        phone: input.phone?.trim() || null,
        cpf: input.cpf?.replace(/\D/g, "") || null,
        password_hash: passwordHash,
        must_change_password: true,
        status: "active",
      })
      .select()
      .single();

    if (userErr || !user) {
      throw new Error(`Erro ao cadastrar usuário do professor: ${userErr?.message}`);
    }

    // 2. Atribui perfil 'teacher'
    await supabase.from("user_roles").insert({
      tenant_id: input.tenantId,
      user_id: user.id,
      role: "teacher",
    });

    // 3. Cria registro de professor
    const { data: teacher, error: teacherErr } = await supabase
      .from("teachers")
      .insert({
        tenant_id: input.tenantId,
        user_id: user.id,
        biography: input.biography || null,
        federation_registry: input.federationRegistry || null,
        signature_image_url: input.signatureImageUrl || null,
        is_active: true,
      })
      .select(`
        *,
        app_users (
          id,
          full_name,
          email,
          phone,
          cpf
        )
      `)
      .single();

    if (teacherErr || !teacher) {
      throw new Error(`Erro ao criar professor: ${teacherErr?.message}`);
    }

    return {
      ...teacher,
      temporaryPassword: finalPassword,
    };
  }

  /**
   * Atualiza dados de um professor (app_users + teachers).
   */
  static async updateTeacher(
    tenantId: string,
    teacherId: string,
    input: {
      fullName?: string;
      email?: string;
      phone?: string | null;
      cpf?: string | null;
      biography?: string | null;
      federationRegistry?: string | null;
      isActive?: boolean;
      password?: string;
    }
  ) {
    const supabase = createAdminClient();
    const { data: teacher } = await supabase
      .from("teachers")
      .select("id, user_id")
      .eq("id", teacherId)
      .eq("tenant_id", tenantId)
      .maybeSingle();

    if (!teacher) throw new Error("Professor não encontrado nesta academia.");

    const userUpdates: Record<string, any> = {};
    if (input.fullName !== undefined) {
      if (!input.fullName.trim()) throw new Error("Nome completo é obrigatório.");
      userUpdates.full_name = input.fullName.trim();
    }
    if (input.email !== undefined) {
      const cleanEmail = input.email.trim().toLowerCase();
      if (!cleanEmail.includes("@")) throw new Error("E-mail inválido.");
      const { data: dup } = await supabase
        .from("app_users")
        .select("id")
        .eq("tenant_id", tenantId)
        .ilike("email", cleanEmail)
        .neq("id", teacher.user_id)
        .maybeSingle();
      if (dup) throw new Error("Já existe outro usuário com este e-mail nesta academia.");
      userUpdates.email = cleanEmail;
    }
    if (input.phone !== undefined) userUpdates.phone = input.phone?.trim() || null;
    if (input.cpf !== undefined) userUpdates.cpf = input.cpf?.replace(/\D/g, "") || null;
    if (input.isActive !== undefined) userUpdates.status = input.isActive ? "active" : "inactive";
    if (input.password && input.password.trim().length >= 6) {
      userUpdates.password_hash = hashPassword(input.password.trim());
    }

    if (Object.keys(userUpdates).length > 0) {
      const { error: uErr } = await supabase
        .from("app_users")
        .update(userUpdates)
        .eq("id", teacher.user_id)
        .eq("tenant_id", tenantId);
      if (uErr) throw new Error(uErr.message);
    }

    const teacherUpdates: Record<string, any> = {};
    if (input.biography !== undefined) teacherUpdates.biography = input.biography?.trim() || null;
    if (input.federationRegistry !== undefined) {
      teacherUpdates.federation_registry = input.federationRegistry?.trim() || null;
    }
    if (input.isActive !== undefined) teacherUpdates.is_active = input.isActive;

    if (Object.keys(teacherUpdates).length > 0) {
      const { error: tErr } = await supabase
        .from("teachers")
        .update(teacherUpdates)
        .eq("id", teacherId)
        .eq("tenant_id", tenantId);
      if (tErr) throw new Error(tErr.message);
    }

    const { data: updated } = await supabase
      .from("teachers")
      .select(`
        id, user_id, biography, federation_registry, photo_url, is_active, created_at,
        app_users!inner(id, full_name, email, phone, cpf, status, avatar_url)
      `)
      .eq("id", teacherId)
      .eq("tenant_id", tenantId)
      .maybeSingle();

    return updated;
  }

  /**
   * Exclui professor de forma segura, preservando turmas históricas (desvincula teacher_id) ou inativando se solicitado.
   */
  static async deleteTeacher(tenantId: string, teacherId: string) {
    const supabase = createAdminClient();
    const { data: teacher } = await supabase
      .from("teachers")
      .select("id, user_id")
      .eq("id", teacherId)
      .eq("tenant_id", tenantId)
      .maybeSingle();

    if (!teacher) throw new Error("Professor não encontrado nesta academia.");

    // Desvincula turmas antes da remoção para não quebrar grades históricas
    await supabase.from("classes").update({ teacher_id: null }).eq("teacher_id", teacherId).eq("tenant_id", tenantId);

    const { error: delErr } = await supabase.from("teachers").delete().eq("id", teacherId).eq("tenant_id", tenantId);
    if (delErr) throw new Error(delErr.message);

    if (teacher.user_id) {
      await supabase
        .from("user_roles")
        .delete()
        .eq("tenant_id", tenantId)
        .eq("user_id", teacher.user_id)
        .eq("role", "teacher");

      const { data: remainingRoles } = await supabase
        .from("user_roles")
        .select("id")
        .eq("tenant_id", tenantId)
        .eq("user_id", teacher.user_id);

      if (!remainingRoles || remainingRoles.length === 0) {
        await supabase.from("app_users").delete().eq("id", teacher.user_id).eq("tenant_id", tenantId);
      }
    }

    return { deleted: true };
  }
}
