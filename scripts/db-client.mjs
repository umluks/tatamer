import fs from "fs";
import path from "path";
import pg from "pg";

/**
 * Carrega variáveis de ambiente do .env.local ou .env de forma segura e sem dependências externas.
 */
export function loadEnv() {
  const envFiles = [".env.local", ".env"];
  for (const file of envFiles) {
    const fullPath = path.resolve(process.cwd(), file);
    if (fs.existsSync(fullPath)) {
      const content = fs.readFileSync(fullPath, "utf-8");
      for (const line of content.split("\n")) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const eqIdx = trimmed.indexOf("=");
        if (eqIdx > 0) {
          const key = trimmed.substring(0, eqIdx).trim();
          let val = trimmed.substring(eqIdx + 1).trim();
          if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
            val = val.slice(1, -1);
          }
          if (!process.env[key]) {
            process.env[key] = val;
          }
        }
      }
    }
  }
}

/**
 * Cria e retorna um cliente PostgreSQL configurado a partir de DATABASE_URL das variáveis de ambiente.
 */
export function createSecureDbClient() {
  loadEnv();
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) {
    throw new Error("Variável DATABASE_URL não encontrada no ambiente ou no .env.local.");
  }

  // Regex robusta para capturar credenciais com caracteres especiais na senha
  const match = rawUrl.match(/^postgres(?:ql)?:\/\/([^:]+):(.*)@([^:/]+)(?::(\d+))?\/([^?]+)(?:\?(.*))?$/);
  if (match) {
    const [, user, password, host, portStr, database] = match;
    return new pg.Client({
      user,
      password,
      host,
      port: portStr ? parseInt(portStr, 10) : 5432,
      database,
      ssl: { rejectUnauthorized: false },
    });
  }

  return new pg.Client({
    connectionString: rawUrl,
    ssl: { rejectUnauthorized: false },
  });
}
