import test from "node:test";
import assert from "node:assert/strict";

// Garante JWT_SECRET determinístico em ambiente de teste
process.env.JWT_SECRET = process.env.JWT_SECRET || "tatamer-unit-test-secret-key-min-32-chars";

import {
  hashPassword,
  verifyPassword,
  signAdminToken,
  verifyAdminToken,
  signTenantAdminToken,
  verifyTenantAdminToken,
  signStudentToken,
  verifyStudentToken,
  signGuardianToken,
  verifyGuardianToken,
  revokeSessionToken,
  generateTempPassword,
} from "../../src/lib/authAdmin.ts";
import { checkRateLimit } from "../../src/lib/rateLimit.ts";
import { escapeHtml, isSafeExternalHttpUrl } from "../../src/lib/sanitize.ts";
import { crc16, generatePixPayload } from "../../src/lib/pix.ts";
import {
  checkSuperAdminAccess,
  checkTenantAccess,
  checkFinancialAccess,
  checkGuardianAccess,
  checkGuardianOnlyAccess,
  checkStudentAccess,
} from "../../src/lib/rbac.ts";
import { parseRequestBody } from "../../src/lib/validation.ts";
import {
  sanitizePromptText,
  getFirstNameOrAlias,
  summarizeMedicalFlag,
} from "../../src/core/ai/piiSanitizer.ts";
import { z } from "zod";
import { CBJJService } from "../../src/core/services/cbjjService.ts";
import { MARTIAL_ARTS_RULES_PROFILES } from "../../src/core/services/martialArtsRulesData.ts";
import { DiplomaService } from "../../src/core/services/diplomaService.ts";
import { MultiLLMService } from "../../src/core/ai/llmProvider.ts";

test("authAdmin: scrypt hash & verify + generateTempPassword", () => {
  const pwd = generateTempPassword(12);
  assert.equal(pwd.length, 12);
  const hash = hashPassword(pwd);
  assert.equal(verifyPassword(pwd, hash), true);
  assert.equal(verifyPassword("wrong-password", hash), false);
});

test("authAdmin: tokens assinados, verificados e revogação via jti", () => {
  const superToken = signAdminToken({
    id: "sa-1",
    email: "admin@tatamer.com.br",
    name: "Super",
    role: "super_admin",
  });
  const verifiedSuper = verifyAdminToken(superToken);
  assert.equal(verifiedSuper?.id, "sa-1");
  assert.equal(verifiedSuper?.role, "super_admin");

  const tenantToken = signTenantAdminToken({
    userId: "u-1",
    tenantId: "t-1",
    slug: "dojo-alfa",
    role: "tenant_admin",
    email: "gestor@dojo.com",
    name: "Gestor",
  });
  assert.equal(verifyTenantAdminToken(tenantToken)?.userId, "u-1");
  assert.equal(verifyTenantAdminToken(tenantToken)?.slug, "dojo-alfa");

  const studentToken = signStudentToken({
    userId: "u-2",
    studentId: "s-2",
    tenantId: "t-1",
    slug: "dojo-alfa",
    email: "aluno@dojo.com",
    name: "Aluno",
  });
  assert.equal(verifyStudentToken(studentToken)?.studentId, "s-2");

  const guardianToken = signGuardianToken({
    userId: "u-3",
    guardianId: "g-3",
    tenantId: "t-1",
    slug: "dojo-alfa",
    role: "guardian",
    email: "resp@dojo.com",
    name: "Responsável",
  });
  assert.equal(verifyGuardianToken(guardianToken)?.guardianId, "g-3");

  // Revogação de sessão
  revokeSessionToken(tenantToken);
  assert.equal(verifyTenantAdminToken(tenantToken), null);
});

test("rateLimit: janela deslizante bloqueia após atingir o limite", () => {
  const key = `test-rl-${Date.now()}`;
  assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
  assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
  const blocked = checkRateLimit(key, 2, 60_000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds >= 1);
});

test("sanitize: escapeHtml e proteção SSRF em URLs externas", () => {
  assert.equal(escapeHtml('<script>alert("x")</script>'), "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
  assert.equal(isSafeExternalHttpUrl("https://evolution.minhaacademia.com.br/webhook"), true);
  assert.equal(isSafeExternalHttpUrl("http://127.0.0.1:8080/admin"), false);
  assert.equal(isSafeExternalHttpUrl("http://169.254.169.254/latest/meta-data/"), false);
  assert.equal(isSafeExternalHttpUrl("http://192.168.1.10/api"), false);
  assert.equal(isSafeExternalHttpUrl("file:///etc/passwd"), false);
});

test("pix: geração de payload BR Code EMV com CRC16 válido", () => {
  const payload = generatePixPayload({
    pixKey: "contato@tatamer.com.br",
    receiverName: "TATAMER ACADEMIA",
    city: "SAO PAULO",
    amount: 149.9,
    txid: "FATURA01",
  });
  assert.ok(payload.startsWith("000201"));
  assert.ok(payload.includes("5406149.90"));
  assert.ok(payload.includes("6304"));
  const bodyWithoutCrc = payload.slice(0, -4);
  const embeddedCrc = payload.slice(-4);
  assert.equal(crc16(bodyWithoutCrc), embeddedCrc);
});

test("rbac: matriz de permissões por papel e escopo de tenant", () => {
  const adminToken = signTenantAdminToken({
    userId: "u-admin",
    tenantId: "t-1",
    slug: "dojo-alfa",
    role: "tenant_admin",
    email: "a@dojo.com",
    name: "Admin",
  });
  const teacherToken = signTenantAdminToken({
    userId: "u-prof",
    tenantId: "t-1",
    slug: "dojo-alfa",
    role: "teacher",
    email: "p@dojo.com",
    name: "Prof",
  });
  const guardianToken = signGuardianToken({
    userId: "u-guard",
    guardianId: "g-1",
    tenantId: "t-1",
    slug: "dojo-alfa",
    role: "guardian",
    email: "g@dojo.com",
    name: "Mãe",
  });
  const superToken = signAdminToken({
    id: "sa-1",
    email: "sa@tatamer.com",
    name: "Super",
    role: "super_admin",
  });

  const makeReq = (cookiesObj) => ({
    cookies: {
      get: (name) => (cookiesObj[name] ? { value: cookiesObj[name] } : undefined),
    },
  });

  assert.equal(checkSuperAdminAccess(makeReq({ fc_superadmin_token: superToken })), true);
  assert.equal(checkSuperAdminAccess(makeReq({ "fc_tenant_admin_dojo-alfa": adminToken })), false);

  assert.equal(checkTenantAccess(makeReq({ "fc_tenant_admin_dojo-alfa": teacherToken }), "dojo-alfa").allowed, true);
  assert.equal(checkTenantAccess(makeReq({ "fc_tenant_admin_dojo-alfa": adminToken }), "outro-dojo").allowed, false);
  assert.equal(checkFinancialAccess(makeReq({ "fc_tenant_admin_dojo-alfa": teacherToken }), "dojo-alfa").allowed, false);
  assert.equal(checkFinancialAccess(makeReq({ "fc_tenant_admin_dojo-alfa": adminToken }), "dojo-alfa").allowed, true);
  assert.equal(checkFinancialAccess(makeReq({ "fc_guardian_token_dojo-alfa": guardianToken }), "dojo-alfa").allowed, false);
  assert.equal(checkGuardianAccess(makeReq({ "fc_guardian_token_dojo-alfa": guardianToken }), "dojo-alfa").allowed, true);

  const studentToken = signStudentToken({
    userId: "u-stu",
    studentId: "s-1",
    tenantId: "t-1",
    slug: "dojo-alfa",
    fullName: "Aluno",
    role: "student",
  });
  assert.equal(checkStudentAccess(makeReq({ "fc_student_token_dojo-alfa": studentToken }), "dojo-alfa", "s-1").allowed, true);
  assert.equal(checkStudentAccess(makeReq({ "fc_student_token_dojo-alfa": studentToken }), "dojo-alfa", "s-2").allowed, false);
  assert.equal(checkGuardianOnlyAccess(makeReq({ "fc_student_token_dojo-alfa": studentToken }), "dojo-alfa").allowed, false);
  assert.equal(checkGuardianOnlyAccess(makeReq({ "fc_guardian_token_dojo-alfa": guardianToken }), "dojo-alfa").allowed, true);
});

test("validation: parseRequestBody valida schema Zod e trata JSON inválido", async () => {
  const schema = z.object({ name: z.string().min(2), age: z.number().int().positive() });
  const okReq = { json: async () => ({ name: "Lucas", age: 25 }) };
  const okRes = await parseRequestBody(okReq, schema);
  assert.equal(okRes.success, true);

  const badReq = { json: async () => ({ name: "A", age: -1 }) };
  const badRes = await parseRequestBody(badReq, schema);
  assert.equal(badRes.success, false);
  assert.equal(badRes.response.status, 400);

  const invalidJsonReq = { json: async () => { throw new Error("bad json"); } };
  const invalidRes = await parseRequestBody(invalidJsonReq, schema);
  assert.equal(invalidRes.success, false);
  assert.equal(invalidRes.response.status, 400);
});

test("piiSanitizer: remove CPF, e-mail, telefone e mascara dados médicos (LGPD)", () => {
  const dirty = "Aluno João Silva, CPF 123.456.789-00, doc 98765432100, email joao@dojo.com, tel (11) 99999-8888";
  const clean = sanitizePromptText(dirty);
  assert.equal(clean.includes("123.456.789-00"), false);
  assert.equal(clean.includes("98765432100"), false);
  assert.equal(clean.includes("joao@dojo.com"), false);
  assert.equal(clean.includes("99999-8888"), false);
  assert.ok(clean.includes("[CPF_OCULTO]"));
  assert.ok(clean.includes("[EMAIL_OCULTO]"));
  assert.ok(clean.includes("[TELEFONE_OCULTO]"));

  assert.equal(getFirstNameOrAlias("Lucas Oliveira Santos"), "Lucas");
  assert.equal(getFirstNameOrAlias(""), "Atleta");
  assert.equal(summarizeMedicalFlag(null), null);
  assert.equal(summarizeMedicalFlag("Asma severa")?.includes("Asma"), false);
});

test("cbjjService: ano civil dinâmico, proteção Jan 1 UTC e barreira Kids", () => {
  const currentYear = new Date().getFullYear();
  assert.equal(CBJJService.calculateCBJJAge(`${currentYear - 10}-01-01`), 10);
  assert.equal(CBJJService.calculateCBJJAge(`${currentYear - 18}-12-31`), 18);

  // Kids de 10 anos não pode receber Faixa Azul
  const kidCheck = CBJJService.validateGraduation({
    birthDate: `${currentYear - 10}-06-15`,
    currentBelt: "Branca",
    targetBelt: "Azul",
    monthsInCurrentBelt: 24,
  });
  assert.equal(kidCheck.eligible, false);
  assert.ok(kidCheck.reasons.some((r) => r.includes("16 anos")));

  // Adulto na Branca com 6 meses tentando Azul
  const adultCheck = CBJJService.validateGraduation({
    birthDate: `${currentYear - 25}-03-10`,
    currentBelt: "Branca",
    targetBelt: "Azul",
    monthsInCurrentBelt: 12,
  });
  assert.equal(adultCheck.eligible, true);
});

test("martialArtsRulesData: todas as 9 modalidades documentadas presentes", () => {
  const expected = ["jiu-jitsu", "judo", "boxe", "muay-thai", "karate", "mma", "taekwondo", "wrestling", "no-gi"];
  assert.equal(Object.keys(MARTIAL_ARTS_RULES_PROFILES).length >= 9, true);
  for (const slug of expected) {
    const found = MARTIAL_ARTS_RULES_PROFILES[slug];
    assert.ok(found, `Modalidade ausente: ${slug}`);
    assert.ok(found.ranks.length > 0, `Sem faixas/níveis em ${slug}`);
    const cat = found.calculateCategory({ weightKg: 75, birthDate: "1998-05-10", gender: "Masculino" });
    assert.ok(cat.division && cat.weightCategory, `Categoria inválida em ${slug}`);
  }
});

test("diplomaService: geração de PDF e pacote ZIP válidos", async () => {
  const sampleDiploma = {
    studentName: "Carlos Silva",
    academyName: "TATAMER Dojo",
    modalityName: "Jiu-Jitsu",
    rankName: "Faixa Azul",
    stripes: 0,
    graduationDate: "2026-12-01",
    teacherName: "Mestre João",
  };
  const doc = DiplomaService.generateDiplomaPdf(sampleDiploma);
  const pdfBytes = new Uint8Array(doc.output("arraybuffer"));
  assert.ok(pdfBytes.length > 500);
  assert.equal(Buffer.from(pdfBytes.slice(0, 4)).toString("utf8"), "%PDF");

  const zipBlob = await DiplomaService.generateBatchDiplomasZip([sampleDiploma]);
  const zipBytes = new Uint8Array(await zipBlob.arrayBuffer());
  assert.ok(zipBytes.length > 200);
  assert.equal(zipBytes[0], 0x50); // 'P'
  assert.equal(zipBytes[1], 0x4b); // 'K'
});

test("MultiLLMService: realiza retry transitório após 503 e sanitiza PII no prompt", async () => {
  const prevKey = process.env.OPENAI_API_KEY;
  const originalFetch = globalThis.fetch;
  let calls = 0;
  let capturedBody = "";

  process.env.OPENAI_API_KEY = "test-key-retry";
  globalThis.fetch = async (_url, init) => {
    calls++;
    capturedBody = String(init?.body || "");
    if (calls === 1) {
      return new Response("Service Unavailable", { status: 503, statusText: "Service Unavailable" });
    }
    return new Response(
      JSON.stringify({
        choices: [{ message: { content: "Resposta OK após retry" } }],
        usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  };

  try {
    const res = await MultiLLMService.complete({
      provider: "openai",
      prompt: "Teste com CPF 12345678901",
      tier: "fast",
    });
    assert.equal(calls, 2);
    assert.equal(res.provider, "openai");
    assert.equal(res.text, "Resposta OK após retry");
    assert.equal(capturedBody.includes("12345678901"), false);
    assert.ok(capturedBody.includes("[CPF_OCULTO]"));
  } finally {
    globalThis.fetch = originalFetch;
    if (prevKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = prevKey;
  }
});
