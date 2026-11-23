/**
 * ==============================================================================
 * FIGHTCORE — HARNESS ENGINEERING: VALIDADOR DE INTEGRIDADE DO SCHEMA
 * ==============================================================================
 * Verifica a existência e consistência das tabelas fundamentais no Supabase.
 */

import { supabase } from "../../src/lib/supabase";

export async function runSchemaIntegrityHarness(): Promise<boolean> {
  console.log("🔍 [HARNESS] Validando integridade das tabelas da plataforma...");

  const criticalTables = [
    "platform_admins",
    "subscription_plans",
    "tenant_applications",
    "tenants",
    "modalities",
    "students",
    "teachers",
    "classes",
    "invoices"
  ];

  let allPassed = true;

  for (const table of criticalTables) {
    const { error } = await supabase.from(table).select("id").limit(1);
    if (error && error.code !== "PGRST116" && !error.message.includes("row-level security")) {
      console.error(`❌ Tabela [${table}] com erro de integridade: ${error.message}`);
      allPassed = false;
    } else {
      console.log(`✅ Tabela [${table}] verificada e operacional.`);
    }
  }

  return allPassed;
}

if (require.main === module) {
  runSchemaIntegrityHarness().then((success) => {
    if (success) {
      console.log("🚀 Schema validado com 100% de integridade.");
      process.exit(0);
    } else {
      console.error("⚠️ Existem inconsistências no schema do banco.");
      process.exit(1);
    }
  });
}
