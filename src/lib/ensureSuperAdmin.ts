import { createAdminClient } from "@/lib/supabase/server";
import { hashPassword } from "@/lib/authAdmin";

/**
 * Garante que o Super Admin padrão (admin@fightcore.com.br / Brasil123)
 * sempre exista no banco de dados com credenciais válidas.
 */
export async function ensureDefaultSuperAdmin() {
  try {
    const supabase = createAdminClient();
    const defaultEmail = "admin@fightcore.com.br";
    const defaultPassword = "Brasil123";
    const defaultName = "Super Admin FightCore";
    const defaultCpf = "01334314101";

    // 1. Verifica se já existe
    const { data: existingAdmin, error: findError } = await supabase
      .from("platform_admins")
      .select("id, email, full_name, password_hash")
      .ilike("email", defaultEmail)
      .maybeSingle();

    const secureHash = hashPassword(defaultPassword);

    if (!existingAdmin) {
      // Inserção do Super Admin padrão
      const insertPayload: Record<string, any> = {
        email: defaultEmail,
        full_name: defaultName,
        cpf: defaultCpf,
        password_hash: secureHash,
        mfa_enabled: false,
      };

      const { error: insertError } = await supabase
        .from("platform_admins")
        .insert(insertPayload);

      if (insertError) {
        // Tenta sem a coluna cpf se a tabela não tiver
        if (insertError.message?.includes("cpf") || insertError.code === "42703") {
          delete insertPayload.cpf;
          await supabase.from("platform_admins").insert(insertPayload);
        }
      }
      console.log(`[FightCore Startup] Super Admin '${defaultEmail}' criado com sucesso.`);
    } else {
      // Atualiza a senha e garante que esteja ativa
      await supabase
        .from("platform_admins")
        .update({
          full_name: defaultName,
          password_hash: secureHash,
          mfa_enabled: false,
        })
        .eq("id", existingAdmin.id);
    }
  } catch (err: any) {
    // Não bloqueia a inicialização em caso de indisponibilidade transitória do banco
    console.warn(`[FightCore Startup] Aviso ao verificar Super Admin padrão: ${err?.message}`);
  }
}
