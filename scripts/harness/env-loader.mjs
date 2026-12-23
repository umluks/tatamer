import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Carrega variáveis de ambiente de um arquivo `.env` local sem sobrescrever
 * valores já definidos no ambiente do processo (ex.: CI/Docker).
 */
export function loadLocalEnv(filename = ".env.local") {
  const envPath = resolve(process.cwd(), filename);
  if (!existsSync(envPath)) {
    return { loaded: false, path: envPath, keys: [] };
  }

  const content = readFileSync(envPath, "utf-8");
  const keys = [];

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
    keys.push(key);
  }

  return { loaded: true, path: envPath, keys };
}

/**
 * Indica se as variáveis do Supabase apontam para um ambiente real (não placeholder).
 */
export function hasRealSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  return (
    Boolean(url && anon) &&
    !url.includes("placeholder.supabase.co") &&
    !url.includes("127.0.0.1") &&
    !anon.includes("placeholder") &&
    !anon.includes("unconfigured")
  );
}
