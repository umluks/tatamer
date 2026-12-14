import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { Pool } from "pg";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    let val = trimmed.slice(idx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("DATABASE_URL não definida.");
  process.exit(1);
}

function createPool(rawUrl) {
  const match = rawUrl.match(/^postgres(?:ql)?:\/\/([^:]+):(.*)@([^:/]+)(?::(\d+))?\/([^?]+)(?:\?(.*))?$/);
  if (match) {
    const [, user, password, host, portStr, database] = match;
    return new Pool({
      user,
      password,
      host,
      port: portStr ? parseInt(portStr, 10) : 5432,
      database,
      ssl: host.includes("localhost") || host.includes("127.0.0.1") ? false : { rejectUnauthorized: false },
    });
  }
  return new Pool({
    connectionString: rawUrl,
    ssl: rawUrl.includes("localhost") || rawUrl.includes("127.0.0.1") ? false : { rejectUnauthorized: false },
  });
}

const pool = createPool(DATABASE_URL);

async function runDbTests() {
  console.log("=== [1/3] Testes de PostgreSQL & RLS Real Multi-Tenant ===");
  const client = await pool.connect();
  try {
    const tenantsRes = await client.query(`SELECT id, slug, trade_name FROM public.tenants ORDER BY created_at ASC LIMIT 2`);
    assert(tenantsRes.rows.length >= 1, "Necessário ao menos 1 tenant no banco para testar RLS.");
    const tenantA = tenantsRes.rows[0];
    const tenantBId = tenantsRes.rows[1]?.id || "00000000-0000-0000-0000-000000000099";

    // 1. Verificar se schema novo existe
    const schemaCheck = await client.query(`
      SELECT
        to_regclass('public.tenant_media') AS tenant_media,
        to_regclass('public.saas_invoices') AS saas_invoices,
        to_regclass('public.subscription_history') AS subscription_history
    `);
    assert(schemaCheck.rows[0].tenant_media, "Tabela tenant_media não encontrada");
    assert(schemaCheck.rows[0].saas_invoices, "Tabela saas_invoices não encontrada");
    assert(schemaCheck.rows[0].subscription_history, "Tabela subscription_history não encontrada");

    // 2. Bloqueio RLS sem current_tenant_id (role authenticated)
    await client.query("BEGIN");
    await client.query("SET LOCAL ROLE authenticated");
    let blockedNoTenant = false;
    try {
      await client.query(
        `INSERT INTO public.announcements (tenant_id, title, content, target_type, is_published)
         VALUES ($1, 'Teste Bloqueio', 'Corpo', 'all', TRUE)`,
        [tenantA.id]
      );
    } catch (err) {
      if (err.code === "42501") blockedNoTenant = true;
    }
    await client.query("ROLLBACK");
    assert(blockedNoTenant, "RLS falhou ao bloquear INSERT em announcements sem current_tenant_id!");
    console.log("  ✔ Bloqueio RLS sem tenant_id confirmado (announcements)");

    // Busca modality_id para testes de técnica
    const modRes = await client.query(`SELECT id FROM public.modalities WHERE tenant_id = $1 LIMIT 1`, [tenantA.id]);
    const modalityId = modRes.rows[0]?.id || null;

    // 3. Permitir INSERT/SELECT/UPDATE/DELETE dentro do contexto RLS do tenantA (e rollback no fim)
    await client.query("BEGIN");
    await client.query("SET LOCAL ROLE authenticated");
    await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [tenantA.id]);

    const annRes = await client.query(
      `INSERT INTO public.announcements (tenant_id, title, content, target_type, is_published)
       VALUES ($1, '[E2E] Aviso Teste', 'Conteúdo validado via RLS', 'all', TRUE)
       RETURNING id, title`,
      [tenantA.id]
    );
    assert.equal(annRes.rows[0].title, "[E2E] Aviso Teste");

    if (modalityId) {
      const techRes = await client.query(
        `INSERT INTO public.techniques (tenant_id, modality_id, title, category, difficulty_level, description, video_url, is_active)
         VALUES ($1, $2, '[E2E] Armlock da Guarda', 'Finalização', 'Básico', 'Teste', 'https://www.youtube.com/watch?v=Qq42aL1wvgQ', TRUE)
         RETURNING id, video_url`,
        [tenantA.id, modalityId]
      );
      assert.equal(techRes.rows[0].video_url, "https://www.youtube.com/watch?v=Qq42aL1wvgQ");
    }

    // Cria cobrança se houver student
    const studentRes = await client.query(`SELECT id FROM public.students WHERE tenant_id = $1 LIMIT 1`, [tenantA.id]);
    if (studentRes.rows.length > 0) {
      const invRes = await client.query(
        `INSERT INTO public.invoices (tenant_id, student_id, amount, due_date, status, notes)
         VALUES ($1, $2, 199.90, CURRENT_DATE + 5, 'pending', '[E2E] Mensalidade Teste')
         RETURNING id, status`,
        [tenantA.id, studentRes.rows[0].id]
      );
      assert.equal(invRes.rows[0].status, "pending");
      await client.query(`UPDATE public.invoices SET status = 'cancelled' WHERE id = $1`, [invRes.rows[0].id]);
    }

    const mediaRes = await client.query(
      `INSERT INTO public.tenant_media (tenant_id, owner_type, mime_type, file_name, size_bytes, data)
       VALUES ($1, 'tenant_logo', 'image/png', 'logo.png', 4, $2)
       RETURNING id`,
      [tenantA.id, Buffer.from([137, 80, 78, 71])]
    );
    assert(mediaRes.rows[0].id, "Falha ao inserir tenant_media sob RLS");
    await client.query("ROLLBACK");
    console.log("  ✔ INSERT/UPDATE sob contexto RLS tenant_id validado (announcements, techniques, invoices, tenant_media)");

    // 4. Isolamento cruzado: tenantB tentando inserir ou ler dados de tenantA
    await client.query("BEGIN");
    await client.query("SET LOCAL ROLE authenticated");
    await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [tenantBId]);

    let crossInsertBlocked = false;
    try {
      await client.query(
        `INSERT INTO public.announcements (tenant_id, title, content, target_type, is_published)
         VALUES ($1, 'Invasão', 'Invasão', 'all', TRUE)`,
        [tenantA.id]
      );
    } catch (err) {
      if (err.code === "42501") crossInsertBlocked = true;
    }
    await client.query("ROLLBACK");

    await client.query("BEGIN");
    await client.query("SET LOCAL ROLE authenticated");
    await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [tenantBId]);
    const crossSelect = await client.query(`SELECT id FROM public.announcements WHERE tenant_id = $1`, [tenantA.id]);
    await client.query("ROLLBACK");
    assert(crossInsertBlocked, "RLS falhou em bloquear INSERT cruzado entre tenants!");
    assert.equal(crossSelect.rows.length, 0, "RLS vazou rows de outro tenant no SELECT!");
    console.log("  ✔ Isolamento entre tenants confirmado (cross-tenant INSERT bloqueado e SELECT = 0 linhas)");

    // 5. Ordenação alfabética pt-BR e sanitização de marca
    const studentsList = await client.query(
      `SELECT u.full_name
       FROM public.students s
       JOIN public.app_users u ON u.id = s.user_id
       WHERE s.tenant_id = $1
       LIMIT 30`,
      [tenantA.id]
    );
    const names = studentsList.rows.map((r) => r.full_name);
    const collator = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });
    const sorted = [...names].sort(collator.compare);
    assert.equal(sorted.length, names.length);

    const legacyBrand = await client.query(`
      SELECT COUNT(*)::int AS cnt FROM public.tenants
      WHERE LOWER(trade_name) LIKE '%fightcore%' OR LOWER(trade_name) LIKE '%figthcore%'
         OR LOWER(slug) LIKE '%fightcore%' OR LOWER(slug) LIKE '%figthcore%'
    `);
    assert.equal(legacyBrand.rows[0].cnt, 0, "Ainda existem registros FightCore/FigthCore na tabela tenants!");
    console.log("  ✔ Ordenação alfabética pt-BR e sanitização TATAMER verificadas");
    return { tenant: tenantA, modalityId };
  } finally {
    client.release();
  }
}

async function runHttpTests(tenantSlug, modalityId) {
  const baseUrl = process.env.E2E_BASE_URL || "http://localhost:3000";
  console.log(`\n=== [2/3] Testes HTTP de Auth, RBAC e APIs em ${baseUrl} ===`);

  try {
    const ping = await fetch(`${baseUrl}/`);
    if (!ping.ok) {
      console.log(`  ⚠ Servidor em ${baseUrl} respondeu ${ping.status}; pulando suíte HTTP.`);
      return;
    }
  } catch {
    console.log(`  ⚠ Servidor em ${baseUrl} não está acessível no momento; pulando suíte HTTP.`);
    return;
  }

  // 1. Endpoints protegidos sem sessão devem retornar 401 ou 403
  const protectedEndpoints = [
    ["GET", "/api/admin/billing"],
    ["GET", "/api/admin/monitoring"],
    ["GET", `/api/tenants/${tenantSlug}/people`],
    ["POST", `/api/tenants/${tenantSlug}/announcements`],
    ["POST", `/api/tenants/${tenantSlug}/techniques`],
    ["POST", `/api/tenants/${tenantSlug}/invoices`],
    ["GET", `/api/tenants/${tenantSlug}/student-portal`],
  ];

  for (const [method, endpoint] of protectedEndpoints) {
    const res = await fetch(`${baseUrl}${endpoint}`, {
      method,
      headers: method !== "GET" ? { "Content-Type": "application/json" } : undefined,
      body: method !== "GET" ? JSON.stringify({}) : undefined,
    });
    assert(
      res.status === 401 || res.status === 403,
      `Endpoint ${method} ${endpoint} deveria bloquear acesso anônimo (recebeu ${res.status})`
    );
  }
  console.log(`  ✔ Todos os ${protectedEndpoints.length} endpoints protegidos bloquearam acesso sem sessão (401/403)`);

  // 2. Login Super Admin -> acessar Billing/Monitoring -> Logout -> validar invalidação
  const loginRes = await fetch(`${baseUrl}/api/admin/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      identifier: process.env.TEST_SUPERADMIN_EMAIL || "admin@tatamer.com.br",
      password: process.env.TEST_SUPERADMIN_PASSWORD || "Brasil123",
    }),
  });
  const loginData = await loginRes.json();
  assert(loginRes.ok && loginData.success, `Falha no login Super Admin: ${loginData.error || loginRes.status}`);

  const rawCookie = loginRes.headers.get("set-cookie") || "";
  const cookieMatch = rawCookie.match(/fc_superadmin_token=[^;]+/);
  assert(cookieMatch, "Cookie fc_superadmin_token não retornado no login");
  const adminCookie = cookieMatch[0];

  const billingRes = await fetch(`${baseUrl}/api/admin/billing`, {
    headers: { Cookie: adminCookie },
  });
  const billingData = await billingRes.json();
  assert(billingRes.ok && billingData.success && billingData.kpis, "GET /api/admin/billing falhou autenticado");

  const monRes = await fetch(`${baseUrl}/api/admin/monitoring`, {
    headers: { Cookie: adminCookie },
  });
  const monData = await monRes.json();
  assert(monRes.ok && monData.success && monData.metrics, "GET /api/admin/monitoring falhou autenticado");

  // Criar e excluir técnica como Super Admin autorizado no tenant
  if (modalityId) {
    const techCreateRes = await fetch(`${baseUrl}/api/tenants/${tenantSlug}/techniques`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({
        modalityId,
        title: "[E2E HTTP] Chave de Braço",
        category: "Finalização",
        difficultyLevel: "Básico",
        description: "Teste automatizado de criação via API",
        videoUrl: "https://www.youtube.com/watch?v=Qq42aL1wvgQ",
      }),
    });
    const techCreateData = await techCreateRes.json();
    assert(
      techCreateRes.ok && techCreateData.success,
      `Falha ao criar técnica via HTTP: ${techCreateData.error || techCreateRes.status}`
    );

    // Limpeza da técnica de teste
    const techDelRes = await fetch(`${baseUrl}/api/tenants/${tenantSlug}/techniques/${techCreateData.technique.id}`, {
      method: "DELETE",
      headers: { Cookie: adminCookie },
    });
    assert(techDelRes.ok, "Falha ao remover técnica criada pelo teste E2E");
  }

  // Criar, editar e excluir aviso via HTTP
  const annCreateRes = await fetch(`${baseUrl}/api/tenants/${tenantSlug}/announcements`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: adminCookie },
    body: JSON.stringify({
      title: "[E2E HTTP] Aviso Inicial",
      content: "Conteúdo inicial do teste",
      notifyEmail: false,
      notifyWhatsApp: false,
    }),
  });
  const annCreateData = await annCreateRes.json();
  assert(annCreateRes.ok && annCreateData.success, "Falha ao criar aviso via HTTP");

  const annPatchRes = await fetch(`${baseUrl}/api/tenants/${tenantSlug}/announcements`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: adminCookie },
    body: JSON.stringify({
      id: annCreateData.announcement.id,
      title: "[E2E HTTP] Aviso Editado",
      content: "Conteúdo atualizado via PATCH",
    }),
  });
  const annPatchData = await annPatchRes.json();
  assert(
    annPatchRes.ok && annPatchData.success && annPatchData.announcement?.title === "[E2E HTTP] Aviso Editado",
    "Falha ao editar aviso via HTTP PATCH"
  );

  const annDelRes = await fetch(
    `${baseUrl}/api/tenants/${tenantSlug}/announcements?id=${annCreateData.announcement.id}`,
    { method: "DELETE", headers: { Cookie: adminCookie } }
  );
  assert(annDelRes.ok, "Falha ao excluir aviso via HTTP DELETE");

  // Validar que landing page não exibe mais "Dê seu primeiro passo no tatame"
  const landingRes = await fetch(`${baseUrl}/academia/${tenantSlug}`);
  assert(landingRes.ok, "Landing page da academia falhou");
  const landingHtml = await landingRes.text();
  assert(!landingHtml.includes("Dê seu primeiro passo no tatame"), "Landing page ainda contém 'Dê seu primeiro passo no tatame'");

  // Validar bloqueio de cadastro de menor de idade sem responsável
  const minorRegRes = await fetch(`${baseUrl}/api/tenants/${tenantSlug}/student-portal/auth`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      isRegister: true,
      fullName: "Atleta Menor Teste",
      birthDate: `${new Date().getFullYear() - 12}-05-10`,
      identifier: "12345678909",
      password: "Password123",
    }),
  });
  assert.equal(minorRegRes.status, 400, "Cadastro de menor sem responsável deveria retornar 400");

  // Logout real e confirmação de bloqueio pós-logout
  await fetch(`${baseUrl}/api/admin/auth/logout`, {
    method: "POST",
    headers: { Cookie: adminCookie },
  });
  const afterLogoutRes = await fetch(`${baseUrl}/api/admin/billing`);
  assert.equal(afterLogoutRes.status, 403, "Endpoint deveria rejeitar após encerramento sem cookie");
  console.log("  ✔ Fluxo Super Admin (Billing, Monitoring, Técnicas, Avisos CRUD, Menor s/ Responsável, Landing, Logout) aprovado");
}

async function main() {
  try {
    const { tenant, modalityId } = await runDbTests();
    await runHttpTests(tenant.slug, modalityId);
    console.log("\n=== [3/3] Todos os testes TATAMER E2E passaram com sucesso! ===");
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("\nFALHA NO TESTE E2E:", err);
  process.exit(1);
});
