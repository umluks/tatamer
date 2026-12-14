import { createAdminClient } from "@/lib/supabase/server";
import { hashPassword } from "@/lib/authAdmin";

/**
 * Provisiona um Super Admin inicial apenas se NÃO existir nenhum registro em `platform_admins`
 * e a variável `INITIAL_SUPERADMIN_PASSWORD` estiver explicitamente configurada no ambiente.
 * Nunca sobrescreve credenciais ou configurações de MFA de administradores existentes.
 */
export async function ensureDefaultSuperAdmin() {
  try {
    const initialEmail = process.env.INITIAL_SUPERADMIN_EMAIL?.trim().toLowerCase();
    const initialPassword = process.env.INITIAL_SUPERADMIN_PASSWORD?.trim();
    if (!initialEmail || !initialPassword || initialPassword.length < 8) {
      return;
    }

    const supabase = createAdminClient();
    const { count, error: countError } = await supabase
      .from("platform_admins")
      .select("id", { count: "exact", head: true });

    if (countError || (count ?? 0) > 0) {
      return;
    }

    const secureHash = hashPassword(initialPassword);
    const { error: insertError } = await supabase.from("platform_admins").insert({
      email: initialEmail,
      full_name: process.env.INITIAL_SUPERADMIN_NAME?.trim() || "Super Admin TATAMER",
      password_hash: secureHash,
      mfa_enabled: false,
    });

    if (!insertError) {
      console.log(`[TATAMER Startup] Super Admin inicial '${initialEmail}' provisionado.`);
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`[TATAMER Startup] Aviso ao verificar Super Admin inicial: ${message}`);
  }
}
