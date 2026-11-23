import { createAdminClient } from "@/lib/supabase/server";
import { hashPassword } from "@/lib/authAdmin";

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
        biography,
        federation_registry,
        is_active,
        created_at,
        app_users!inner(id, full_name, email, phone, cpf),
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
    const supabase = createAdminClient();

    const defaultPassword = "Tatame@123";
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
}
