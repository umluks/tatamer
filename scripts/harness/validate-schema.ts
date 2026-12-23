/**
 * ==============================================================================
 * TATAMER — HARNESS ENGINEERING: VALIDADOR DE INTEGRIDADE DO SCHEMA
 * ==============================================================================
 * Verifica a existência e acessibilidade das tabelas fundamentais no Supabase.
 */

import { pathToFileURL } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { hasRealSupabaseConfig, loadLocalEnv } from "./env-loader.mjs";

const CRITICAL_TABLES = [
  "platform_admins",
  "subscription_plans",
  "tenant_applications",
  "tenants",
  "app_users",
  "user_roles",
  "modalities",
  "ranks_config",
  "students",
  "guardians",
  "teachers",
  "classes",
  "attendances",
  "student_graduations",
  "invoices",
  "retention_logs",
  "knowledge_chunks",
  "ai_usage_logs",
];

export async function runSchemaIntegrityHarness(): Promise<boolean> {
  loadLocalEnv(".env.local");

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !key || !hasRealSupabaseConfig()) {
    throw new Error(
      "Credenciais reais do Supabase não configuradas (.env.local ou variáveis de ambiente)."
    );
  }

  const supabase = createClient(supabaseUrl, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log("🔍 [HARNESS] Validando integridade das tabelas da plataforma...");

  let allPassed = true;

  for (const table of CRITICAL_TABLES) {
    const { error } = await supabase.from(table).select("id").limit(1);
    if (error && error.code !== "PGRST116" && !error.message.toLowerCase().includes("row-level security")) {
      console.error(`❌ Tabela [${table}] com erro de integridade: ${error.message}`);
      allPassed = false;
    } else {
      console.log(`✅ Tabela [${table}] verificada e operacional.`);
    }
  }

  return allPassed;
}

const isMain =
  Boolean(process.argv[1]) && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  runSchemaIntegrityHarness()
    .then((success) => {
      if (success) {
        console.log("🚀 Schema validado com 100% de integridade.");
        process.exit(0);
      } else {
        console.error("⚠️ Existem inconsistências no schema do banco.");
        process.exit(1);
      }
    })
    .catch((err: unknown) => {
      console.error("❌ Erro na validação de schema:", err instanceof Error ? err.message : err);
      process.exit(1);
    });
}
