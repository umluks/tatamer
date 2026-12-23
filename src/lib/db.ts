import { Pool, type PoolClient } from "pg";

declare global {
  var __tatamerPgPool: Pool | undefined;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function createPool(): Pool {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) {
    throw new Error("Variável DATABASE_URL não configurada no ambiente.");
  }

  const match = rawUrl.match(/^postgres(?:ql)?:\/\/([^:]+):(.*)@([^:/]+)(?::(\d+))?\/([^?]+)(?:\?(.*))?$/);
  if (match) {
    const [, user, password, host, portStr, database] = match;
    return new Pool({
      user,
      password,
      host,
      port: portStr ? parseInt(portStr, 10) : 5432,
      database,
      ssl: { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 30000,
    });
  }

  return new Pool({
    connectionString: rawUrl,
    ssl: { rejectUnauthorized: false },
    max: 10,
    idleTimeoutMillis: 30000,
  });
}

export function getDbPool(): Pool {
  if (!globalThis.__tatamerPgPool) {
    globalThis.__tatamerPgPool = createPool();
  }
  return globalThis.__tatamerPgPool;
}

/**
 * Executa operações no PostgreSQL com isolamento estrito por tenant (RLS ativo).
 * Define ROLE authenticated + app.current_tenant_id dentro da transação.
 */
export async function withTenantDb<T>(
  tenantId: string,
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  if (!tenantId || !UUID_REGEX.test(tenantId)) {
    throw new Error("tenantId inválido para contexto RLS.");
  }

  const pool = getDbPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await client.query("SET LOCAL ROLE authenticated");
    await client.query("SELECT set_config('app.current_tenant_id', $1, true)", [tenantId]);
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // ignore rollback error
    }
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Executa operações globais administrativas (após validação prévia de Super Admin / RBAC).
 */
export async function withPlatformDb<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const pool = getDbPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // ignore rollback error
    }
    throw err;
  } finally {
    client.release();
  }
}
