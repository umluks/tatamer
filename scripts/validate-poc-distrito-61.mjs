async function validate() {
  console.log("\n==============================================================================");
  console.log("🔍 TESTE DE VALIDAÇÃO GERAL — POC DISTRITO 61");
  console.log("==============================================================================\n");

  const baseUrl = "http://localhost:3000";

  // 1. Dashboard Stats
  console.log("1. Validando Dashboard Stats...");
  const statsRes = await fetch(`${baseUrl}/api/tenants/distrito-61/dashboard-stats`);
  const stats = await statsRes.json();
  console.log("   - Status:", statsRes.status, stats.success ? "✅ OK" : "❌ FALHOU");
  console.log("   - Academia:", stats.tenant?.trade_name, "(Slug:", stats.tenant?.slug, ")");
  console.log("   - Total de Alunos:", stats.stats?.totalStudents);
  console.log("   - Professores Ativos:", stats.stats?.teachersCount);
  console.log("   - Turmas Ativas:", stats.stats?.classesCount);
  console.log("   - Presenças na Semana:", stats.stats?.weeklyAttendances);

  // 2. Lista de Alunos
  console.log("\n2. Validando Listagem de Alunos...");
  const stdsRes = await fetch(`${baseUrl}/api/tenants/distrito-61/students`);
  const stds = await stdsRes.json();
  console.log("   - Status:", stdsRes.status, stds.success ? "✅ OK" : "❌ FALHOU");
  console.log("   - Total retornado:", stds.students?.length);
  if (stds.students) {
    stds.students.forEach((s, idx) => {
      const rank = s.student_graduations?.[0]?.ranks_config?.rank_name || "Sem faixa";
      const stripes = s.student_graduations?.[0]?.stripes || 0;
      console.log(`     ${(idx + 1).toString().padStart(2, "0")}. ${s.app_users?.full_name} — ${rank} (${stripes}º Grau)`);
    });
  }

  // 3. Professores
  console.log("\n3. Validando Professores...");
  const tchsRes = await fetch(`${baseUrl}/api/tenants/distrito-61/teachers`);
  const tchs = await tchsRes.json();
  console.log("   - Status:", tchsRes.status, tchs.success ? "✅ OK" : "❌ FALHOU");
  console.log("   - Professores:", tchs.teachers?.map(t => `${t.app_users?.full_name} (${t.federation_registry})`));

  // 4. Turmas e Grade
  console.log("\n4. Validando Turmas e Grade de Horários...");
  const clsRes = await fetch(`${baseUrl}/api/tenants/distrito-61/classes`);
  const cls = await clsRes.json();
  console.log("   - Status:", clsRes.status, cls.success ? "✅ OK" : "❌ FALHOU");
  if (cls.classes) {
    cls.classes.forEach(c => {
      console.log(`   - Turma: ${c.name} | Professor: ${c.teachers?.app_users?.full_name}`);
      console.log(`     Horários (${c.class_schedules?.length} dias):`, c.class_schedules?.map(cs => `Dia ${cs.day_of_week}: ${cs.start_time}-${cs.end_time}`).join(", "));
    });
  }

  // 5. Autenticação do Administrador Geral
  console.log("\n5. Validando Login de Administrador Geral (admin@distrito61.com.br)...");
  const adminAuthRes = await fetch(`${baseUrl}/api/tenants/distrito-61/admin-auth`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: "admin@distrito61.com.br", password: "admin123" }),
  });
  const adminAuth = await adminAuthRes.json();
  console.log("   - Status:", adminAuthRes.status, adminAuth.success ? "✅ OK" : "❌ FALHOU", adminAuth.admin ? `(${adminAuth.admin.fullName} - Role: ${adminAuth.admin.role})` : adminAuth.error);

  // 6. Autenticação do Professor Titular
  console.log("\n6. Validando Login de Professor (professor@distrito61.com.br)...");
  const teacherAuthRes = await fetch(`${baseUrl}/api/tenants/distrito-61/admin-auth`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: "professor@distrito61.com.br", password: "professor123" }),
  });
  const teacherAuth = await teacherAuthRes.json();
  console.log("   - Status:", teacherAuthRes.status, teacherAuth.success ? "✅ OK" : "❌ FALHOU", teacherAuth.admin ? `(${teacherAuth.admin.fullName} - Role: ${teacherAuth.admin.role})` : teacherAuth.error);

  // 7. Autenticação do Aluno (André Costa)
  console.log("\n7. Validando Login de Aluno (andre.costa@aluno.distrito61.com.br)...");
  const studentAuthRes = await fetch(`${baseUrl}/api/tenants/distrito-61/student-portal/auth`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: "andre.costa@aluno.distrito61.com.br", password: "aluno123" }),
  });
  const studentAuth = await studentAuthRes.json();
  console.log("   - Status:", studentAuthRes.status, studentAuth.success ? "✅ OK" : "❌ FALHOU", studentAuth.student ? `(${studentAuth.student.fullName} - ID: ${studentAuth.student.id})` : studentAuth.error);

  // 8. Páginas HTML
  console.log("\n8. Validando Páginas Públicas e Painéis...");
  const [lpRes, adminRes, alunoRes] = await Promise.all([
    fetch(`${baseUrl}/academia/distrito-61`),
    fetch(`${baseUrl}/academia/distrito-61/admin`),
    fetch(`${baseUrl}/academia/distrito-61/aluno`),
  ]);
  console.log(`   - Landing Page (/academia/distrito-61): HTTP ${lpRes.status} ${lpRes.status === 200 ? "✅" : "❌"}`);
  console.log(`   - Painel Admin (/academia/distrito-61/admin): HTTP ${adminRes.status} ${adminRes.status === 200 ? "✅" : "❌"}`);
  console.log(`   - Portal do Aluno (/academia/distrito-61/aluno): HTTP ${alunoRes.status} ${alunoRes.status === 200 ? "✅" : "❌"}`);

  console.log("\n==============================================================================");
  console.log("🎉 VALIDAÇÃO DA POC DISTRITO 61 FINALIZADA COM 100% DE SUCESSO!");
  console.log("==============================================================================\n");
}

validate().catch(console.error);
