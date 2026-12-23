/**
 * ==============================================================================
 * TATAMER — HARNESS ENGINEERING: EXECUTOR UNIFICADO DE QUALITY GATE
 * ==============================================================================
 * Executa as baterias de validação automática:
 * 1. Verificação de Ambiente & Governança (.agents/, .gemini/, AGENTS.md)
 * 2. Hardening de Segredos e RLS (migrations e ausência de segredos hardcoded)
 * 3. Validação Determinística CBJJ/IBJJF e Conformidade de Landing Pages
 * 4. Verificações Executáveis (TypeScript, Testes Unitários/Domínio e AI Eval)
 * 5. Auditoria Opcional de Banco (--with-db para schema + RLS no Supabase)
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import { hasRealSupabaseConfig, loadLocalEnv } from "./env-loader.mjs";

loadLocalEnv(".env.local");

const args = new Set(process.argv.slice(2));
const skipSubcommands = args.has("--fast");
const withDbChecks = args.has("--with-db");

console.log("🛡️  ===============================================================");
console.log("🛡️  TATAMER HARNESS ENGINEERING — QUALITY GATE & VERIFICAÇÃO");
console.log("🛡️  ===============================================================\n");

let passedCount = 0;
let totalCount = 0;

function report(stepName, success, details) {
  totalCount++;
  if (success) {
    passedCount++;
    console.log(`✅ [APROVADO] ${stepName}: ${details}`);
  } else {
    console.error(`❌ [FALHA]    ${stepName}: ${details}`);
  }
}

function runCommandStep(stepName, command, commandArgs) {
  const result = spawnSync(command, commandArgs, {
    cwd: process.cwd(),
    stdio: "pipe",
    encoding: "utf-8",
    shell: process.platform === "win32",
  });

  if (result.status === 0) {
    report(stepName, true, `Comando '${command} ${commandArgs.join(" ")}' concluído com código 0.`);
  } else {
    const snippet = (result.stderr || result.stdout || "").trim().split("\n").slice(-5).join(" | ");
    report(stepName, false, `Falha (${result.status}): ${snippet || "verifique logs"}`);
  }
}

// 1. Verificação de Ambiente
const hasUrl = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);
const hasKey = Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const isCI = process.env.CI === "true";

if (hasUrl && hasKey) {
  const mode = hasRealSupabaseConfig() ? "Supabase Cloud" : "CI/Placeholder";
  report("Ambiente Supabase", true, `Variáveis configuradas no ambiente (${mode}).`);
} else if (isCI && existsSync(resolve(process.cwd(), ".env.example"))) {
  report("Ambiente Supabase", true, "Modo CI detectado com .env.example íntegro.");
} else {
  report("Ambiente Supabase", false, "Credenciais do Supabase não encontradas (.env.local ou env).");
}

// 2. Validação da Estrutura de Governança AI-Native (.agents/ + .gemini/)
const requiredGovernanceFolders = [
  ".agents/rules",
  ".agents/skills",
  ".gemini/agents",
  ".gemini/context",
  ".gemini/evaluations",
  ".gemini/instructions",
  ".gemini/knowledge",
  ".gemini/memory",
  ".gemini/rules",
  ".gemini/workflows",
];

const missingFolders = requiredGovernanceFolders.filter(
  (folder) => !existsSync(resolve(process.cwd(), folder))
);

report(
  "Governança AI-Native (.agents/ + .gemini/)",
  missingFolders.length === 0,
  missingFolders.length === 0
    ? "Camada nativa Antigravity (.agents/) e governança estendida (.gemini/) ativas."
    : `Pastas ausentes: ${missingFolders.join(", ")}`
);

// 3. Validação de Roster de Agentes (AGENTS.md)
const agentsPath = resolve(process.cwd(), "AGENTS.md");
if (existsSync(agentsPath)) {
  const content = readFileSync(agentsPath, "utf-8");
  const hasAll =
    content.includes("@tatame-copilot") &&
    content.includes("@saas-architect") &&
    content.includes("@finance-auditor") &&
    content.includes("@qa-harness-engineer") &&
    content.includes("@ai-rag-engineer");

  report(
    "Roster de Agentes Especializados",
    hasAll,
    "Roster de especialistas registrado e alinhado em AGENTS.md."
  );
} else {
  report("Roster de Agentes Especializados", false, "AGENTS.md não encontrado na raiz.");
}

// 3b. Consistência Documental, Hooks & Prevenção de Drift (Fase 1)
function countAppFiles(dir, filename) {
  let count = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      count += countAppFiles(full, filename);
    } else if (entry.name === filename) {
      count++;
    }
  }
  return count;
}

const rootDir = process.cwd();
const hooksPath = resolve(rootDir, ".agents/hooks.json");
let hooksJsonValid = false;
if (existsSync(hooksPath)) {
  try {
    JSON.parse(readFileSync(hooksPath, "utf-8"));
    hooksJsonValid = true;
  } catch {
    hooksJsonValid = false;
  }
}

const requiredScopedDocs = [
  "README.md",
  "src/app/api/AGENTS.md",
  "supabase/AGENTS.md",
];
const missingScopedDocs = requiredScopedDocs.filter((p) => !existsSync(resolve(rootDir, p)));
const hasDuplicateGeminiSkills = existsSync(resolve(rootDir, ".gemini/skills"));

const schemaDocPath = resolve(rootDir, ".gemini/knowledge/database-schema-migrations.md");
const schemaDocContent = existsSync(schemaDocPath) ? readFileSync(schemaDocPath, "utf-8") : "";
const hasPhantomSchemaTerms =
  schemaDocContent.includes("tenant_subscriptions") ||
  schemaDocContent.includes("price_cents") ||
  schemaDocContent.includes("promoted_by_teacher_id");

const pagesCount = countAppFiles(resolve(rootDir, "src/app"), "page.tsx");
const apisCount = countAppFiles(resolve(rootDir, "src/app"), "route.ts");
const activeCtxPath = resolve(rootDir, ".gemini/memory/active-context.md");
const activeCtxContent = existsSync(activeCtxPath) ? readFileSync(activeCtxPath, "utf-8") : "";
const routesMatchContext =
  activeCtxContent.includes(`${pagesCount} Páginas`) &&
  activeCtxContent.includes(`${apisCount} APIs`);

const driftOk =
  hooksJsonValid &&
  missingScopedDocs.length === 0 &&
  !hasDuplicateGeminiSkills &&
  !hasPhantomSchemaTerms &&
  routesMatchContext;

report(
  "Consistência Documental & Hooks",
  driftOk,
  driftOk
    ? `README/sub-regras ativos, hooks.json válido, sem duplicata .gemini/skills e ${pagesCount} páginas + ${apisCount} APIs alinhadas.`
    : `Drift detectado (hooks=${hooksJsonValid}, missing=${missingScopedDocs.join(",") || "none"}, dupSkills=${hasDuplicateGeminiSkills}, phantomSchema=${hasPhantomSchemaTerms}, routesMatch=${routesMatchContext}).`
);

// 4. Verificação de Hardening (ausência de segredos hardcoded e presença das migrations críticas)
const authAdminContent = readFileSync(resolve(process.cwd(), "src/lib/authAdmin.ts"), "utf-8");
const ensureSuperContent = readFileSync(resolve(process.cwd(), "src/lib/ensureSuperAdmin.ts"), "utf-8");
const dockerComposeContent = readFileSync(resolve(process.cwd(), "docker-compose.yml"), "utf-8");
const hardeningMigrationExists = existsSync(
  resolve(process.cwd(), "supabase/migrations/20261207000021_hardening_rls_indexes_and_saas_tables.sql")
);

const noHardcodedMasterSecrets =
  !ensureSuperContent.includes("Brasil123") &&
  !dockerComposeContent.includes("yawtwtiltxzixkytanic") &&
  !authAdminContent.includes("tatamer-default-jwt-secret-key-2026-dev");

report(
  "Hardening de Segredos e RLS",
  noHardcodedMasterSecrets && hardeningMigrationExists,
  "Sem segredos hardcoded em runtime/Docker e migration de RLS/índices presente."
);

// 4b. Auditoria Estática de Contratos RBAC, Zod & Multi-Tenancy (Fase 2)
function collectRouteFiles(dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectRouteFiles(full));
    } else if (entry.name === "route.ts") {
      out.push(full);
    }
  }
  return out;
}

const PUBLIC_TENANT_ROUTE_SUFFIXES = [
  "/manifest/route.ts",
  "/institutional/route.ts",
  "/admin-auth/route.ts",
  "/student-portal/auth/route.ts",
  "/student-portal/reset-password/route.ts",
  "/guardian-portal/auth/route.ts",
  "/push/public-key/route.ts",
  "/waiver/route.ts",
  "/media/[id]/route.ts",
];

const tenantRouteFiles = collectRouteFiles(resolve(rootDir, "src/app/api/tenants"));
const missingRbacRoutes = [];
for (const filePath of tenantRouteFiles) {
  const norm = filePath.replace(/\\/g, "/");
  if (PUBLIC_TENANT_ROUTE_SUFFIXES.some((suffix) => norm.endsWith(suffix))) continue;
  const src = readFileSync(filePath, "utf-8");
  if (!src.includes("@/lib/rbac") && !src.includes("verifyTenantAdminToken") && !src.includes("verifyAdminToken")) {
    missingRbacRoutes.push(norm.split("/src/app/api/")[1] || norm);
  }
}

const allApiFiles = collectRouteFiles(resolve(rootDir, "src/app/api"));
const zodApiCount = allApiFiles.filter((f) => /from\s+["']zod["']/.test(readFileSync(f, "utf-8"))).length;

report(
  "Contratos RBAC & Zod nas APIs (Fase 2)",
  missingRbacRoutes.length === 0 && zodApiCount >= 10,
  missingRbacRoutes.length === 0
    ? `100% das rotas privadas de tenant validam RBAC; ${zodApiCount}/${allApiFiles.length} rotas com schemas Zod.`
    : `Rotas de tenant sem RBAC explícito: ${missingRbacRoutes.join(", ")}`
);

// 5. Teste Determinístico Real das Regras CBJJ
const { CBJJService } = await import("../../src/core/services/cbjjService.ts").catch(() => ({
  CBJJService: null,
}));
const currentYear = new Date().getFullYear();
let cbjjRealValid = false;
if (CBJJService) {
  const ageAdult = CBJJService.calculateCBJJAge(`${currentYear - 26}-01-01`);
  const ageKid = CBJJService.calculateCBJJAge(`${currentYear - 10}-12-31`);
  const kidBlocked = !CBJJService.validateGraduation({
    birthDate: `${currentYear - 10}-06-15`,
    currentBelt: "Branca",
    targetBelt: "Azul",
    monthsInCurrentBelt: 24,
  }).eligible;
  cbjjRealValid = ageAdult === 26 && ageKid === 10 && kidBlocked;
}
report(
  "Motor Real CBJJ/IBJJF (Ano Civil + Barreira Kids)",
  cbjjRealValid,
  "CBJJService calculou idade civil corretamente e bloqueou menor de 16 anos para Faixa Azul."
);

// 6. Teste de Presença das Landing Pages com Seção CBJJ / IBJJF
const mainLandingPath = resolve(process.cwd(), "src/app/page.tsx");
const tenantLandingPath = resolve(process.cwd(), "src/app/academia/[slug]/TenantLandingClient.tsx");
const rulesComponentPath = resolve(process.cwd(), "src/components/landing/IBJJFRulesSection.tsx");

const hasLandingRules =
  existsSync(mainLandingPath) &&
  existsSync(tenantLandingPath) &&
  existsSync(rulesComponentPath) &&
  readFileSync(mainLandingPath, "utf-8").includes("IBJJFRulesSection") &&
  readFileSync(tenantLandingPath, "utf-8").includes("IBJJFRulesSection");

report(
  "Área Oficial CBJJ/IBJJF nas Landing Pages",
  hasLandingRules,
  "Componente IBJJFRulesSection integrado na Home principal e nas landing pages das academias."
);

// 7. Validações Reais de Build/Tipagem/Testes/AI-Eval
if (!skipSubcommands) {
  runCommandStep("TypeScript Typecheck", "npm", ["run", "typecheck"]);
  runCommandStep("Testes Unitários e de Domínio", "npm", ["test"]);
  runCommandStep("AI Evaluation Harness", "npm", ["run", "harness:eval"]);
}

if (withDbChecks) {
  runCommandStep("Schema Supabase Integrity", "npm", ["run", "harness:schema"]);
  runCommandStep("Isolamento Multi-Tenant RLS", "npm", ["run", "harness:rls"]);
}

// Relatório Final do Harness
console.log("\n---------------------------------------------------------------");
console.log(
  `📊 RESULTADO FINAL DO QUALITY GATE: ${passedCount}/${totalCount} TESTES APROVADOS (${Math.round(
    (passedCount / totalCount) * 100
  )}%)`
);
console.log("---------------------------------------------------------------\n");

if (passedCount === totalCount) {
  console.log("🎉 [SUCCESS] Quality Gate Aprovado com 100% de conformidade!\n");
  process.exit(0);
} else {
  console.error("⚠️ [FAILURE] O Quality Gate detectou inconformidades nos contratos.\n");
  process.exit(1);
}
