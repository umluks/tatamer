import { createSecureDbClient } from "./db-client.mjs";

async function runDatabaseSanitization() {
  const client = createSecureDbClient();
  await client.connect();

  console.log("==============================================================================");
  console.log("🥋 TATAMER — SANITIZAÇÃO INTEGRAL DO BANCO DE DADOS POSTGRESQL");
  console.log("==============================================================================\n");

  try {
    // -------------------------------------------------------------------------
    // 1. DIAGNÓSTICO E AUDITORIA PRELIMINAR
    // -------------------------------------------------------------------------
    console.log("🔍 [1/6] Executando auditoria estrutural e contagem de registros...");
    const statsRes = await client.query(`
      SELECT
        (SELECT COUNT(*) FROM tenants) as total_tenants,
        (SELECT COUNT(*) FROM app_users) as total_users,
        (SELECT COUNT(*) FROM students) as total_students,
        (SELECT COUNT(*) FROM teachers) as total_teachers,
        (SELECT COUNT(*) FROM classes) as total_classes,
        (SELECT COUNT(*) FROM attendances) as total_attendances,
        (SELECT COUNT(*) FROM invoices) as total_invoices,
        (SELECT COUNT(*) FROM modalities) as total_modalities,
        (SELECT COUNT(*) FROM ranks_config) as total_ranks
    `);
    const stats = statsRes.rows[0];
    console.log(`   - Academias (Tenants): ${stats.total_tenants}`);
    console.log(`   - Usuários do Sistema (app_users): ${stats.total_users}`);
    console.log(`   - Atletas Cadastrados (students): ${stats.total_students}`);
    console.log(`   - Professores (teachers): ${stats.total_teachers}`);
    console.log(`   - Turmas / Aulas (classes): ${stats.total_classes}`);
    console.log(`   - Presenças em Tatame (attendances): ${stats.total_attendances}`);
    console.log(`   - Faturas / Cobranças (invoices): ${stats.total_invoices}`);
    console.log(`   - Modalidades: ${stats.total_modalities} | Graduações/Faixas: ${stats.total_ranks}\n`);

    // -------------------------------------------------------------------------
    // 2. HIGIENIZAÇÃO DE DADOS DE USUÁRIOS E ATLETAS (DATA CLEANSING)
    // -------------------------------------------------------------------------
    console.log("🧹 [2/6] Sanitizando e normalizando registros de usuários e atletas...");
    
    // Normalização de E-mails (minúsculas e sem espaços)
    const emailSanitizeRes = await client.query(`
      UPDATE app_users 
      SET email = LOWER(TRIM(email)) 
      WHERE email != LOWER(TRIM(email));
    `);
    console.log(`   ✓ E-mails normalizados (trim/lowercase): ${emailSanitizeRes.rowCount} registros atualizados.`);

    // Limpeza de Espaços Duplos em Nomes
    const nameSanitizeRes = await client.query(`
      UPDATE app_users
      SET full_name = REGEXP_REPLACE(TRIM(full_name), '\\s+', ' ', 'g')
      WHERE full_name != REGEXP_REPLACE(TRIM(full_name), '\\s+', ' ', 'g');
    `);
    console.log(`   ✓ Nomes com espaçamento corrigido: ${nameSanitizeRes.rowCount} registros atualizados.`);

    // Higienização de CPFs (apenas dígitos numéricos)
    const cpfSanitizeRes = await client.query(`
      UPDATE app_users
      SET cpf = REGEXP_REPLACE(cpf, '\\D', '', 'g')
      WHERE cpf IS NOT NULL AND cpf ~ '\\D';
    `);
    console.log(`   ✓ CPFs higienizados (remoção de caracteres não numéricos): ${cpfSanitizeRes.rowCount} registros.`);

    // Higienização de Telefones em app_users
    const phoneSanitizeRes = await client.query(`
      UPDATE app_users
      SET phone = REGEXP_REPLACE(TRIM(phone), '\\s+', ' ', 'g')
      WHERE phone IS NOT NULL AND phone != REGEXP_REPLACE(TRIM(phone), '\\s+', ' ', 'g');
    `);
    console.log(`   ✓ Telefones sanitizados: ${phoneSanitizeRes.rowCount} registros.`);

    // Higienização de Contatos de Emergência na tabela students
    const emergencySanitizeRes = await client.query(`
      UPDATE students
      SET 
        emergency_contact = REGEXP_REPLACE(TRIM(emergency_contact), '\\s+', ' ', 'g'),
        emergency_phone = REGEXP_REPLACE(TRIM(emergency_phone), '\\s+', ' ', 'g')
      WHERE 
        (emergency_contact IS NOT NULL AND emergency_contact != REGEXP_REPLACE(TRIM(emergency_contact), '\\s+', ' ', 'g'))
        OR (emergency_phone IS NOT NULL AND emergency_phone != REGEXP_REPLACE(TRIM(emergency_phone), '\\s+', ' ', 'g'));
    `);
    console.log(`   ✓ Contatos e telefones de emergência higienizados: ${emergencySanitizeRes.rowCount} registros.\n`);

    // -------------------------------------------------------------------------
    // 3. AUDITORIA E REMOÇÃO DE REGISTROS ÓRFÃOS (REFERENTIAL INTEGRITY)
    // -------------------------------------------------------------------------
    console.log("🔗 [3/6] Auditando e corrigindo integridade referencial...");

    // Estudantes sem app_user correspondente
    const orphanStudentsRes = await client.query(`
      DELETE FROM students
      WHERE user_id NOT IN (SELECT id FROM app_users);
    `);
    console.log(`   ✓ Alunos órfãos removidos (sem app_users): ${orphanStudentsRes.rowCount}`);

    // Professores sem app_user correspondente
    const orphanTeachersRes = await client.query(`
      DELETE FROM teachers
      WHERE user_id NOT IN (SELECT id FROM app_users);
    `);
    console.log(`   ✓ Professores órfãos removidos (sem app_users): ${orphanTeachersRes.rowCount}`);

    // Responsáveis sem app_user correspondente
    const orphanGuardiansRes = await client.query(`
      DELETE FROM guardians
      WHERE user_id NOT IN (SELECT id FROM app_users);
    `);
    console.log(`   ✓ Responsáveis órfãos removidos: ${orphanGuardiansRes.rowCount}`);

    // Vínculos student_guardians com registros deletados
    const orphanStudentGuardiansRes = await client.query(`
      DELETE FROM student_guardians
      WHERE student_id NOT IN (SELECT id FROM students)
         OR guardian_id NOT IN (SELECT id FROM guardians);
    `);
    console.log(`   ✓ Vínculos de responsáveis órfãos removidos: ${orphanStudentGuardiansRes.rowCount}`);

    // Graduações de alunos órfãs
    const orphanGradsRes = await client.query(`
      DELETE FROM student_graduations
      WHERE student_id NOT IN (SELECT id FROM students);
    `);
    console.log(`   ✓ Graduações órfãs removidas: ${orphanGradsRes.rowCount}`);

    // Presenças órfãs (sem aluno ou sem turma)
    const orphanAttendancesRes = await client.query(`
      DELETE FROM attendances
      WHERE student_id NOT IN (SELECT id FROM students)
         OR class_id NOT IN (SELECT id FROM classes);
    `);
    console.log(`   ✓ Presenças órfãs removidas: ${orphanAttendancesRes.rowCount}`);

    // User Roles órfãos
    const orphanRolesRes = await client.query(`
      DELETE FROM user_roles
      WHERE user_id NOT IN (SELECT id FROM app_users);
    `);
    console.log(`   ✓ Papéis RBAC órfãos removidos: ${orphanRolesRes.rowCount}\n`);

    // -------------------------------------------------------------------------
    // 4. ATRIBUIÇÃO DE ROLES AUSENTES
    // -------------------------------------------------------------------------
    console.log("👥 [4/6] Verificando atribuição de papéis (RBAC) para todos os alunos e professores...");
    
    // Assegura role 'student' para todos os registros em students
    const missingStudentRolesRes = await client.query(`
      INSERT INTO user_roles (tenant_id, user_id, role)
      SELECT s.tenant_id, s.user_id, 'student'
      FROM students s
      WHERE NOT EXISTS (
        SELECT 1 FROM user_roles ur 
        WHERE ur.tenant_id = s.tenant_id AND ur.user_id = s.user_id AND ur.role = 'student'
      )
      ON CONFLICT DO NOTHING;
    `);
    console.log(`   ✓ Papéis 'student' garantidos: ${missingStudentRolesRes.rowCount} inseridos.`);

    // Assegura role 'teacher' para todos os registros em teachers
    const missingTeacherRolesRes = await client.query(`
      INSERT INTO user_roles (tenant_id, user_id, role)
      SELECT t.tenant_id, t.user_id, 'teacher'
      FROM teachers t
      WHERE NOT EXISTS (
        SELECT 1 FROM user_roles ur 
        WHERE ur.tenant_id = t.tenant_id AND ur.user_id = t.user_id AND ur.role = 'teacher'
      )
      ON CONFLICT DO NOTHING;
    `);
    console.log(`   ✓ Papéis 'teacher' garantidos: ${missingTeacherRolesRes.rowCount} inseridos.\n`);

    // -------------------------------------------------------------------------
    // 5. AUDITORIA E BLINDAGEM DE ROW LEVEL SECURITY (RLS)
    // -------------------------------------------------------------------------
    console.log("🛡️ [5/6] Auditando e blindando Row Level Security (RLS) conforme a arquitetura multi-tenant...");
    
    // Tabelas que exigem RLS habilitado (escopo do tenant)
    const tenantScopedTables = [
      "students",
      "teachers",
      "classes",
      "attendances",
      "invoices",
      "leads",
      "modalities",
      "ranks_config",
      "guardians",
      "student_guardians",
      "student_graduations",
      "techniques",
      "announcements",
      "graduation_events",
      "graduation_event_students",
      "kids_evaluations",
      "retention_actions",
      "waivers",
      "communication_milestones",
      "announcement_rsvps"
    ];

    for (const table of tenantScopedTables) {
      await client.query(`ALTER TABLE IF EXISTS "${table}" ENABLE ROW LEVEL SECURITY;`);
    }
    console.log(`   ✓ RLS ativado e blindado nas ${tenantScopedTables.length} tabelas do escopo multi-tenant.`);

    // Tabelas globais/infraestrutura que devem manter RLS desativado conforme migration 20261122000009
    const globalPlatformTables = [
      "app_users",
      "user_roles",
      "tenants",
      "platform_admins",
      "subscription_plans",
      "tenant_applications",
      "knowledge_chunks"
    ];

    for (const table of globalPlatformTables) {
      await client.query(`ALTER TABLE IF EXISTS "${table}" DISABLE ROW LEVEL SECURITY;`);
      await client.query(`GRANT ALL ON "${table}" TO anon, authenticated, service_role, postgres;`);
    }
    console.log(`   ✓ Acesso direto e estável preservado nas ${globalPlatformTables.length} tabelas de infraestrutura global.`);

    // -------------------------------------------------------------------------
    // 6. SANITIZAÇÃO DE FINANÇAS E DATAS
    // -------------------------------------------------------------------------
    console.log("\n💰 [6/6] Higienizando faturas e consistência de pagamentos...");
    
    // Faturas com status 'paid' sem paid_at: define created_at
    const invoicesPaidDateRes = await client.query(`
      UPDATE invoices
      SET paid_at = created_at
      WHERE status = 'paid' AND paid_at IS NULL;
    `);
    console.log(`   ✓ Faturas pagas com data corrigida: ${invoicesPaidDateRes.rowCount}`);

    // Faturas vencidas: atualiza status para 'overdue' caso ainda estejam 'pending' e dueDate < hoje
    const invoicesOverdueRes = await client.query(`
      UPDATE invoices
      SET status = 'overdue'
      WHERE status = 'pending' AND due_date < CURRENT_DATE;
    `);
    console.log(`   ✓ Faturas vencidas atualizadas para 'overdue': ${invoicesOverdueRes.rowCount}`);

    // -------------------------------------------------------------------------
    // 7. SANITIZAÇÃO DE MARCA LEGADA (fightcore / figthcore -> TATAMER)
    // -------------------------------------------------------------------------
    console.log("\n🏷️ [7/7] Verificando e sanitizando referências legadas de marca no banco...");
    const brandColsRes = await client.query(`
      SELECT c.table_name, c.column_name, c.data_type
      FROM information_schema.columns c
      JOIN information_schema.tables t ON t.table_schema = c.table_schema AND t.table_name = c.table_name
      WHERE c.table_schema = 'public'
        AND t.table_type = 'BASE TABLE'
        AND c.data_type IN ('text', 'character varying', 'json', 'jsonb')
      ORDER BY c.table_name, c.ordinal_position;
    `);

    let brandUpdated = 0;
    for (const col of brandColsRes.rows) {
      const qCol = `"${col.column_name}"`;
      const qTbl = `"public"."${col.table_name}"`;
      if (col.table_name === "platform_admins") continue;
      if (col.data_type === "jsonb" || col.data_type === "json") {
        const r = await client.query(`
          UPDATE ${qTbl}
          SET ${qCol} = REGEXP_REPLACE(
            REGEXP_REPLACE(${qCol}::text, 'fig(ht|th)core\\.com\\.br', 'tatamer.com.br', 'gi'),
            'fig(ht|th)core', 'TATAMER', 'gi'
          )::${col.data_type}
          WHERE ${qCol}::text ~* 'fig(ht|th)core';
        `);
        brandUpdated += r.rowCount || 0;
      } else {
        const r = await client.query(`
          UPDATE ${qTbl}
          SET ${qCol} = REGEXP_REPLACE(
            REGEXP_REPLACE(${qCol}, 'fig(ht|th)core\\.com\\.br', 'tatamer.com.br', 'gi'),
            'fig(ht|th)core', 'TATAMER', 'gi'
          )
          WHERE ${qCol} ~* 'fig(ht|th)core';
        `);
        brandUpdated += r.rowCount || 0;
      }
    }
    console.log(`   ✓ Registros de marca legada sanitizados para TATAMER: ${brandUpdated}`);

    console.log("\n==============================================================================");
    console.log("🎉 SANITIZAÇÃO DO BANCO DE DADOS CONCLUÍDA COM 100% DE SUCESSO!");
    console.log("==============================================================================\n");

  } catch (err) {
    console.error("❌ Erro durante a sanitização do banco de dados:", err);
    throw err;
  } finally {
    await client.end();
  }
}

runDatabaseSanitization();
