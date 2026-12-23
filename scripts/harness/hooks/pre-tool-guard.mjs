/**
 * ==============================================================================
 * TATAMER — ANTIGRAVITY HOOK: PRE-TOOL SAFETY GUARD
 * ==============================================================================
 * Protege segredos (.env*), evita comandos destrutivos e exige confirmação
 * humana explícita para operações críticas (git commit/push, deploy, DB push).
 */

import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const SECRET_FILE_PATTERN = /(^|[\\/])\.env(\.local|\.production)?$/i;

const HARD_DENY_PATTERNS = [
  {
    pattern: /(?:get-content|cat|type|more|less)\s+[^\n]*\.env(?:\.local|\.production)?(?:\s|$|;|")/i,
    reason: "Leitura direta de arquivos .env* bloqueada para proteger segredos e credenciais.",
  },
  {
    pattern: /\bdrop\s+(?:database|schema\s+public)\b/i,
    reason: "Comando SQL destrutivo (DROP DATABASE/SCHEMA) bloqueado pela política TATAMER.",
  },
  {
    pattern: /\brm\s+-rf\s+(?:\/|~|\.\.)\b/i,
    reason: "Remoção recursiva fora de escopo bloqueada pela política TATAMER.",
  },
];

const REQUIRE_CONFIRMATION_PATTERNS = [
  {
    pattern: /\bgit\s+(?:commit|push|reset\s+--hard|clean\s+-[a-z]*f|rebase|merge)\b/i,
    reason: "Operações de mutação Git exigem solicitação/confirmação explícita do usuário no TATAMER.",
  },
  {
    pattern: /\bsupabase\s+(?:db\s+push|db\s+reset|migration\s+repair)\b/i,
    reason: "Alteração direta no banco Supabase Cloud exige aprovação humana explícita.",
  },
  {
    pattern: /\bdocker\s+compose\s+up\b/i,
    reason: "Inicialização de containers em produção/local exige confirmação explícita.",
  },
];

/**
 * Avalia chamadas de ferramenta (`run_command`, `write_file`, `edit_file`) e
 * retorna a decisão compatível com o contrato `PreToolUse` do Antigravity.
 */
export function evaluatePreToolUse(payload) {
  const toolName = String(payload?.toolCall?.name || "").toLowerCase();
  const args = payload?.toolCall?.args || {};

  if (toolName === "write_file" || toolName === "edit_file") {
    const targetPath = String(args.Path || args.path || "").trim();
    if (SECRET_FILE_PATTERN.test(targetPath)) {
      return {
        decision: "deny",
        reason: "Edição direta de arquivos .env* pelo agente bloqueada por segurança.",
      };
    }
    return { decision: "allow" };
  }

  if (toolName === "run_command") {
    const cmd = String(args.CommandLine || args.command || "");

    for (const rule of HARD_DENY_PATTERNS) {
      if (rule.pattern.test(cmd)) {
        return { decision: "deny", reason: rule.reason };
      }
    }

    for (const rule of REQUIRE_CONFIRMATION_PATTERNS) {
      if (rule.pattern.test(cmd)) {
        return { decision: "ask", reason: rule.reason };
      }
    }
  }

  return { decision: "allow" };
}

function logGuardDecision(payload, outcome) {
  if (outcome.decision === "allow") return;
  try {
    const logPath = resolve(process.cwd(), ".agents/logs/harness-audit.jsonl");
    mkdirSync(dirname(logPath), { recursive: true });
    const entry = {
      timestamp: new Date().toISOString(),
      source: "pre-tool-guard",
      decision: outcome.decision,
      tool: String(payload?.toolCall?.name || ""),
      reason: outcome.reason || "",
    };
    appendFileSync(logPath, JSON.stringify(entry) + "\n", "utf-8");
  } catch {
    // Falha de log nunca deve interromper o contrato do hook
  }
}

function main() {
  let payload = {};
  try {
    const raw = readFileSync(0, "utf-8");
    if (raw.trim()) {
      payload = JSON.parse(raw);
    }
  } catch {
    // Em caso de stdin inválido, falha de modo aberto conforme contrato workspace
    process.stdout.write(JSON.stringify({ decision: "allow" }));
    return;
  }

  const outcome = evaluatePreToolUse(payload);
  logGuardDecision(payload, outcome);
  process.stdout.write(JSON.stringify(outcome));
}

const isMain =
  Boolean(process.argv[1]) && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  main();
}
