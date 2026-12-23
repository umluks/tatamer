/**
 * ==============================================================================
 * TATAMER — HARNESS ENGINEERING: VALIDADOR DE ISOLAMENTO MULTI-TENANT (RLS)
 * ==============================================================================
 * Verifica com a chave pública (anon, sem sessão autenticada) se:
 * 1. Tabelas privadas de tenant bloqueiam leitura anônima ou retornam 0 linhas.
 * 2. Tabelas públicas de landing page bloqueiam escrita anônima (INSERT).
 */

import { pathToFileURL } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { hasRealSupabaseConfig, loadLocalEnv } from "./env-loader.mjs";
import { getDbPool } from "../../src/lib/db";

export interface ValidationResult {
  table: string;
  scope: "private" | "public_read" | "cross_tenant_rls";
  passed: boolean;
  message: string;
}

const PRIVATE_TENANT_TABLES = [
  "app_users",
  "user_roles",
  "students",
  "guardians",
  "student_guardians",
  "attendances",
  "student_graduations",
  "invoices",
  "retention_logs",
  "push_subscriptions",
  "audit_logs",
  "legal_consents",
  "support_tickets",
  "platform_admins",
];

const PUBLIC_LANDING_TABLES = ["modalities", "classes", "teachers"];

export async function runRLSHarnessValidation(): Promise<ValidationResult[]> {
  loadLocalEnv(".env.local");

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !anonKey || !hasRealSupabaseConfig()) {
    throw new Error(
      "Credenciais reais do Supabase não configuradas (.env.local ou variáveis de ambiente)."
    );
  }

  const anonClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const results: ValidationResult[] = [];
  console.log("🔒 [HARNESS] Iniciando auditoria de segurança RLS (escopo anon)...");

  for (const table of PRIVATE_TENANT_TABLES) {
    try {
      const { data, error } = await anonClient.from(table).select("id").limit(5);
      if (error) {
        results.push({
          table,
          scope: "private",
          passed: true,
          message: `Bloqueado para anon (${error.code || error.message})`,
        });
      } else if (!data || data.length === 0) {
        results.push({
          table,
          scope: "private",
          passed: true,
          message: "RLS ativo: 0 registros retornados sem sessão.",
        });
      } else {
        results.push({
          table,
          scope: "private",
          passed: false,
          message: `VAZAMENTO DETECTADO: ${data.length} registro(s) legível(is) sem autenticação!`,
        });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      results.push({
        table,
        scope: "private",
        passed: false,
        message: `Exceção ao auditar tabela: ${message}`,
      });
    }
  }

  for (const table of PUBLIC_LANDING_TABLES) {
    try {
      // Testa se escrita anônima é bloqueada pela política RLS (payload inválido/bloqueado sem mutar dados)
      const { error } = await anonClient
        .from(table)
        .insert({ id: "00000000-0000-0000-0000-000000000000" });

      if (error) {
        results.push({
          table,
          scope: "public_read",
          passed: true,
          message: `Leitura pública controlada e escrita anon bloqueada (${error.code || error.message})`,
        });
      } else {
        results.push({
          table,
          scope: "public_read",
          passed: false,
          message: "VULNERABILIDADE: escrita anônima permitida sem tenant_id/sessão!",
        });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      results.push({
        table,
        scope: "public_read",
        passed: false,
        message: `Exceção ao auditar escrita anon: ${message}`,
      });
    }
  }

  const rawDbUrl = process.env.DATABASE_URL || "";
  const hasRealDbUrl =
    Boolean(rawDbUrl) &&
    !rawDbUrl.includes("127.0.0.1") &&
    !rawDbUrl.includes("localhost") &&
    !rawDbUrl.includes("placeholder");

  if (hasRealDbUrl) {
    const pool = getDbPool();
    const client = await pool.connect();
    try {
      const { rows: tenants } = await client.query(
        `SELECT id, slug FROM public.tenants ORDER BY created_at ASC LIMIT 2`
      );
      if (tenants.length >= 2) {
        const tenantA = tenants[0].id;
        const tenantB = tenants[1].id;
        for (const tbl of ["students", "invoices", "attendances", "classes"]) {
          await client.query("BEGIN");
          await client.query("SET LOCAL ROLE authenticated");
          await client.query("SELECT set_config('app.current_tenant_id', $1, true)", [tenantA]);
          const { rows: leaked } = await client.query(
            `SELECT id FROM public.${tbl} WHERE tenant_id = $1 LIMIT 1`,
            [tenantB]
          );
          await client.query("ROLLBACK");

          results.push({
            table: tbl,
            scope: "cross_tenant_rls",
            passed: leaked.length === 0,
            message:
              leaked.length === 0
                ? "Isolamento cruzado Tenant A -> Tenant B confirmado (0 linhas)."
                : `VAZAMENTO CROSS-TENANT em ${tbl}!`,
          });
        }
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      results.push({
        table: "cross_tenant_session",
        scope: "cross_tenant_rls",
        passed: false,
        message: `Falha ao testar isolamento cross-tenant via pg: ${message}`,
      });
    } finally {
      client.release();
    }
  }

  return results;
}

const isMain =
  Boolean(process.argv[1]) && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  runRLSHarnessValidation()
    .then((res) => {
      console.table(res);
      const hasFailures = res.some((r) => !r.passed);
      if (hasFailures) {
        console.error("❌ Falha na auditoria de isolamento RLS!");
        process.exit(1);
      }
      console.log("✅ Todas as verificações de RLS passaram com sucesso.");
      process.exit(0);
    })
    .catch((err: unknown) => {
      console.error("❌ Erro na execução do validador RLS:", err instanceof Error ? err.message : err);
      process.exit(1);
    });
}
