import { createSecureDbClient } from "./db-client.mjs";

const client = createSecureDbClient();

async function runDirectSeed() {
  await client.connect();
  console.log("Conectado ao Postgres do Supabase Cloud!");

  const tenantRes = await client.query("SELECT id FROM tenants WHERE slug = 'distrito-61';");
  if (tenantRes.rows.length === 0) throw new Error("Tenant distrito-61 não encontrado!");
  const tenantId = tenantRes.rows[0].id;
  console.log("Tenant ID:", tenantId);

  // Busca modalidade e faixas
  const modRes = await client.query("SELECT id FROM modalities WHERE tenant_id = $1;", [tenantId]);
  const modalityId = modRes.rows[0].id;

  const ranksRes = await client.query("SELECT id, rank_name FROM ranks_config WHERE tenant_id = $1;", [tenantId]);
  const ranksMap = {};
  ranksRes.rows.forEach(r => {
    ranksMap[r.rank_name] = r.id;
  });
  console.log("Faixas mapeadas:", ranksMap);

  // Busca professor
  const teacherRes = await client.query("SELECT id FROM teachers WHERE tenant_id = $1;", [tenantId]);
  const teacherId = teacherRes.rows[0]?.id;

  // Busca turma
  const classRes = await client.query("SELECT id FROM classes WHERE tenant_id = $1;", [tenantId]);
  const classId = classRes.rows[0]?.id;

  // Alunos e graduações esperadas
  const studentsSpec = [
    { name: "André Costa", rank: "Faixa Branca", stripes: 2, email: "andre.costa@aluno.distrito61.com.br" },
    { name: "Bruno Almeida", rank: "Faixa Branca", stripes: 1, email: "bruno.almeida@aluno.distrito61.com.br" },
    { name: "Carlos Mendes", rank: "Faixa Branca", stripes: 3, email: "carlos.mendes@aluno.distrito61.com.br" },
    { name: "Daniel Ferreira", rank: "Faixa Azul", stripes: 1, email: "daniel.ferreira@aluno.distrito61.com.br" },
    { name: "Eduardo Santos", rank: "Faixa Azul", stripes: 2, email: "eduardo.santos@aluno.distrito61.com.br" },
    { name: "Felipe Oliveira", rank: "Faixa Azul", stripes: 3, email: "felipe.oliveira@aluno.distrito61.com.br" },
    { name: "Gabriel Rocha", rank: "Faixa Roxa", stripes: 1, email: "gabriel.rocha@aluno.distrito61.com.br" },
    { name: "Henrique Lima", rank: "Faixa Roxa", stripes: 2, email: "henrique.lima@aluno.distrito61.com.br" },
    { name: "Igor Carvalho", rank: "Faixa Marrom", stripes: 1, email: "igor.carvalho@aluno.distrito61.com.br" },
    { name: "João Ribeiro", rank: "Faixa Preta", stripes: 1, email: "joao.ribeiro@aluno.distrito61.com.br" },
  ];

  console.log("\nRegistrando graduações e frequências oficiais dos 10 alunos...");

  for (const st of studentsSpec) {
    const userRes = await client.query(
      "SELECT u.id as user_id, s.id as student_id FROM app_users u JOIN students s ON s.user_id = u.id WHERE u.tenant_id = $1 AND u.email = $2;",
      [tenantId, st.email]
    );

    if (userRes.rows.length === 0) {
      console.warn("Aluno não encontrado:", st.name, st.email);
      continue;
    }

    const studentId = userRes.rows[0].student_id;
    const rankId = ranksMap[st.rank] || Object.values(ranksMap)[0];

    // Limpa graduações antigas desse aluno
    await client.query("DELETE FROM student_graduations WHERE student_id = $1;", [studentId]);

    // Insere graduação oficial
    await client.query(`
      INSERT INTO student_graduations (tenant_id, student_id, modality_id, rank_id, stripes, graduation_date, teacher_id)
      VALUES ($1, $2, $3, $4, $5, '2026-01-15', $6);
    `, [
      tenantId,
      studentId,
      modalityId,
      rankId,
      st.stripes,
      teacherId
    ]);

    // Insere presenças recentes para alimentar os indicadores
    const today = new Date();
    for (let dayOffset = 1; dayOffset <= 7; dayOffset++) {
      const sessionDate = new Date(today.getTime() - dayOffset * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
      await client.query(`
        INSERT INTO attendances (tenant_id, class_id, student_id, session_date, checked_in_at, checkin_method, teacher_notes)
        VALUES ($1, $2, $3, $4, NOW(), 'qr_code', 'Presença confirmada no treino diário')
        ON CONFLICT (tenant_id, class_id, student_id, session_date) DO NOTHING;
      `, [tenantId, classId, studentId, sessionDate]);
    }

    console.log(`   ✅ ${st.name} -> ${st.rank} (${st.stripes}º Grau) cadastrado!`);
  }

  // Verifica resultado final
  const countGrads = await client.query("SELECT COUNT(*) FROM student_graduations WHERE tenant_id = $1;", [tenantId]);
  const countAtt = await client.query("SELECT COUNT(*) FROM attendances WHERE tenant_id = $1;", [tenantId]);
  console.log(`\nTotal de Graduações cadastradas: ${countGrads.rows[0].count}`);
  console.log(`Total de Presenças cadastradas: ${countAtt.rows[0].count}`);

  await client.end();
}

runDirectSeed().catch(console.error);
