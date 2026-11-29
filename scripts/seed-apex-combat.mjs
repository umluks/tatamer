import crypto from "crypto";
import { createSecureDbClient } from "./db-client.mjs";

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derivedKey}`;
}

const client = createSecureDbClient();

async function runSeedApex() {
  await client.connect();
  console.log("==============================================================================");
  console.log("🥋 PROVISIONAMENTO DE NOVA POC: APEX COMBAT ACADEMY");
  console.log("==============================================================================\n");

  try {
    const today = new Date();

    // 1. Obtém plano Business ou Pro
    const planRes = await client.query("SELECT id FROM subscription_plans WHERE slug = 'business' LIMIT 1;");
    const planId = planRes.rows[0]?.id || null;

    // 2. Insere ou Atualiza Tenant: apex-combat
    console.log("📌 [1/9] Criando / Atualizando academia APEX COMBAT ACADEMY...");
    const tenantSlug = "apex-combat";

    const tenantVisual = {
      primaryColor: "#FFC107",
      secondaryColor: "#191919",
      textColor: "#F5F5F5",
      mutedColor: "#A5A5A5",
      backgroundColor: "#1C1C1C",
      logoUrl: null,
      themeMode: "custom",
    };

    const tenantContact = {
      email: "contato@apexcombat.com.br",
      phone: "(11) 3222-9900",
      whatsapp: "11977778888",
      address: {
        street: "Avenida Rebouças",
        number: "1850",
        neighborhood: "Pinheiros",
        city: "São Paulo",
        state: "SP",
        zip: "05402-200",
      },
      pix_settings: {
        keyType: "phone",
        pixKey: "11977778888",
        receiverName: "APEX COMBAT ACADEMY LTDA",
        city: "SAO PAULO",
      },
    };

    const tenantSocial = {
      instagram: "@apexcombatacademy",
      whatsapp: "https://wa.me/5511977778888",
    };

    let tenantRes = await client.query("SELECT id FROM tenants WHERE slug = $1;", [tenantSlug]);
    let tenantId;

    if (tenantRes.rows.length === 0) {
      const newTenant = await client.query(`
        INSERT INTO tenants (
          slug, trade_name, legal_name, description, status,
          subscription_plan_id, visual_identity, contact_info, social_links
        ) VALUES ($1, $2, $3, $4, 'active', $5, $6, $7, $8)
        RETURNING id;
      `, [
        tenantSlug,
        "APEX COMBAT ACADEMY",
        "Apex Treinamento de Alta Performance em Lutas Ltda.",
        "Centro de excelência em esportes de combate e artes marciais em Pinheiros / SP. Especialistas em Brazilian Jiu-Jitsu (BJJ), Judô Tradicional e No-Gi Grappling. Metodologia de ponta voltada a atletas amadores, competidores e formação Kids com pedagogia disciplinar.",
        planId,
        JSON.stringify(tenantVisual),
        JSON.stringify(tenantContact),
        JSON.stringify(tenantSocial),
      ]);
      tenantId = newTenant.rows[0].id;
      console.log(`   ✅ Academia criada com sucesso: APEX COMBAT ACADEMY (ID: ${tenantId})`);
    } else {
      tenantId = tenantRes.rows[0].id;
      await client.query(`
        UPDATE tenants SET
          trade_name = $2,
          legal_name = $3,
          description = $4,
          status = 'active',
          visual_identity = $5,
          contact_info = $6,
          social_links = $7
        WHERE id = $1;
      `, [
        tenantId,
        "APEX COMBAT ACADEMY",
        "Apex Treinamento de Alta Performance em Lutas Ltda.",
        "Centro de excelência em esportes de combate e artes marciais em Pinheiros / SP. Especialistas em Brazilian Jiu-Jitsu (BJJ), Judô Tradicional e No-Gi Grappling. Metodologia de ponta voltada a atletas amadores, competidores e formação Kids com pedagogia disciplinar.",
        JSON.stringify(tenantVisual),
        JSON.stringify(tenantContact),
        JSON.stringify(tenantSocial),
      ]);
      console.log(`   ✅ Academia atualizada: APEX COMBAT ACADEMY (ID: ${tenantId})`);
    }

    // 3. Modalidades: Jiu-Jitsu e Judô
    console.log("\n📌 [2/9] Cadastrando Modalidades Oficiais...");
    let bjjModRes = await client.query("SELECT id FROM modalities WHERE tenant_id = $1 AND name ILIKE '%Jiu-Jitsu%';", [tenantId]);
    let bjjModalityId;
    if (bjjModRes.rows.length === 0) {
      const insMod = await client.query(`
        INSERT INTO modalities (tenant_id, name, description, is_active)
        VALUES ($1, 'Brazilian Jiu-Jitsu (BJJ)', 'Arte suave focada em controle posicional, alavancas e finalizações com regras oficiais CBJJ/IBJJF.', true)
        RETURNING id;
      `, [tenantId]);
      bjjModalityId = insMod.rows[0].id;
    } else {
      bjjModalityId = bjjModRes.rows[0].id;
    }

    let judoModRes = await client.query("SELECT id FROM modalities WHERE tenant_id = $1 AND name ILIKE '%Judô%';", [tenantId]);
    let judoModalityId;
    if (judoModRes.rows.length === 0) {
      const insMod2 = await client.query(`
        INSERT INTO modalities (tenant_id, name, description, is_active)
        VALUES ($1, 'Judô Tradicional & Olímpico', 'Caminho suave japonês. Foco em quedas perfeitas (Ippon), disciplina samurai e pegadas no Judogi.', true)
        RETURNING id;
      `, [tenantId]);
      judoModalityId = insMod2.rows[0].id;
    } else {
      judoModalityId = judoModRes.rows[0].id;
    }
    console.log("   ✅ Modalidades ativas: BJJ e Judô Olímpico.");

    // 4. Faixas Oficiais BJJ
    console.log("\n📌 [3/9] Configurando Faixas e Carências Oficiais...");
    const ranksData = [
      { name: "Faixa Branca", color: "#FFFFFF", order: 1, maxStripes: 4, minClasses: 40, minMonths: 6 },
      { name: "Faixa Cinza (Kids)", color: "#9E9E9E", order: 2, maxStripes: 4, minClasses: 40, minMonths: 8 },
      { name: "Faixa Amarela (Kids)", color: "#FFEB3B", order: 3, maxStripes: 4, minClasses: 50, minMonths: 10 },
      { name: "Faixa Azul", color: "#0052FF", order: 4, maxStripes: 4, minClasses: 120, minMonths: 24 },
      { name: "Faixa Roxa", color: "#8B5CF6", order: 5, maxStripes: 4, minClasses: 150, minMonths: 24 },
      { name: "Faixa Marrom", color: "#78350F", order: 6, maxStripes: 4, minClasses: 180, minMonths: 12 },
      { name: "Faixa Preta", color: "#000000", order: 7, maxStripes: 6, minClasses: 300, minMonths: 36 },
    ];

    const ranksMap = {};
    for (const r of ranksData) {
      let rRes = await client.query("SELECT id FROM ranks_config WHERE tenant_id = $1 AND rank_name = $2;", [tenantId, r.name]);
      if (rRes.rows.length === 0) {
        const insR = await client.query(`
          INSERT INTO ranks_config (tenant_id, modality_id, rank_name, belt_color, order_index, max_stripes, min_classes_required, min_months_required, is_active)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true)
          RETURNING id;
        `, [tenantId, bjjModalityId, r.name, r.color, r.order, r.maxStripes, r.minClasses, r.minMonths]);
        ranksMap[r.name] = insR.rows[0].id;
      } else {
        ranksMap[r.name] = rRes.rows[0].id;
      }
    }
    console.log("   ✅ Faixas configuradas com sucesso.");

    // 5. Administrador da Academia
    console.log("\n📌 [4/9] Cadastrando Administrador do Dojô...");
    const adminPassHash = hashPassword("admin123");
    let adminUserRes = await client.query("SELECT id FROM app_users WHERE tenant_id = $1 AND email = $2;", [tenantId, "admin@apexcombat.com.br"]);
    let adminUserId;

    if (adminUserRes.rows.length === 0) {
      const insAdmin = await client.query(`
        INSERT INTO app_users (tenant_id, full_name, email, cpf, phone, status, password_hash)
        VALUES ($1, 'Thiago Ventura (Mestre Apex)', 'admin@apexcombat.com.br', '12000000001', '(11) 97777-8888', 'active', $2)
        RETURNING id;
      `, [tenantId, adminPassHash]);
      adminUserId = insAdmin.rows[0].id;
    } else {
      adminUserId = adminUserRes.rows[0].id;
      await client.query("UPDATE app_users SET password_hash = $2, status = 'active' WHERE id = $1;", [adminUserId, adminPassHash]);
    }

    await client.query(`
      INSERT INTO user_roles (tenant_id, user_id, role)
      VALUES ($1, $2, 'tenant_admin')
      ON CONFLICT (tenant_id, user_id, role) DO NOTHING;
    `, [tenantId, adminUserId]);
    console.log(`   ✅ Administrador Ativo: Thiago Ventura (admin@apexcombat.com.br / senha: admin123)`);

    // 6. Professores (Marcos Vinícius e Sensei Aline Takahashi)
    console.log("\n📌 [5/9] Cadastrando Corpo Docente...");
    const teacherPassHash = hashPassword("professor123");

    // Prof. Marcos Vinícius
    let t1Res = await client.query("SELECT id FROM app_users WHERE tenant_id = $1 AND email = $2;", [tenantId, "marcos@apexcombat.com.br"]);
    let t1UserId;
    if (t1Res.rows.length === 0) {
      const insT1 = await client.query(`
        INSERT INTO app_users (tenant_id, full_name, email, cpf, phone, status, password_hash)
        VALUES ($1, 'Marcos Vinícius (Sensei)', 'marcos@apexcombat.com.br', '12000000002', '(11) 97777-0001', 'active', $2)
        RETURNING id;
      `, [tenantId, teacherPassHash]);
      t1UserId = insT1.rows[0].id;
    } else {
      t1UserId = t1Res.rows[0].id;
    }
    await client.query(`
      INSERT INTO user_roles (tenant_id, user_id, role)
      VALUES ($1, $2, 'teacher')
      ON CONFLICT (tenant_id, user_id, role) DO NOTHING;
    `, [tenantId, t1UserId]);

    let t1TeacherRes = await client.query("SELECT id FROM teachers WHERE tenant_id = $1 AND user_id = $2;", [tenantId, t1UserId]);
    let teacher1Id;
    if (t1TeacherRes.rows.length === 0) {
      const insTeach1 = await client.query(`
        INSERT INTO teachers (tenant_id, user_id, biography, federation_registry, is_active)
        VALUES ($1, $2, 'Faixa Preta 3º Grau de Jiu-Jitsu e especialista em No-Gi Submission. Atleta profissional com experiência internacional em campeonatos ADCC e IBJJF.', 'CBJJ/IBJJF #94210', true)
        RETURNING id;
      `, [tenantId, t1UserId]);
      teacher1Id = insTeach1.rows[0].id;
    } else {
      teacher1Id = t1TeacherRes.rows[0].id;
    }

    // Sensei Aline Takahashi
    let t2Res = await client.query("SELECT id FROM app_users WHERE tenant_id = $1 AND email = $2;", [tenantId, "aline@apexcombat.com.br"]);
    let t2UserId;
    if (t2Res.rows.length === 0) {
      const insT2 = await client.query(`
        INSERT INTO app_users (tenant_id, full_name, email, cpf, phone, status, password_hash)
        VALUES ($1, 'Aline Takahashi', 'aline@apexcombat.com.br', '12000000003', '(11) 97777-0002', 'active', $2)
        RETURNING id;
      `, [tenantId, teacherPassHash]);
      t2UserId = insT2.rows[0].id;
    } else {
      t2UserId = t2Res.rows[0].id;
    }
    await client.query(`
      INSERT INTO user_roles (tenant_id, user_id, role)
      VALUES ($1, $2, 'teacher')
      ON CONFLICT (tenant_id, user_id, role) DO NOTHING;
    `, [tenantId, t2UserId]);

    let t2TeacherRes = await client.query("SELECT id FROM teachers WHERE tenant_id = $1 AND user_id = $2;", [tenantId, t2UserId]);
    let teacher2Id;
    if (t2TeacherRes.rows.length === 0) {
      const insTeach2 = await client.query(`
        INSERT INTO teachers (tenant_id, user_id, biography, federation_registry, is_active)
        VALUES ($1, $2, 'Faixa Preta 3º Dan de Judô pela CBJ e Faixa Roxa de BJJ. Mestre em Educação Física, especialista no treinamento de base, pegadas e quedas para Jiu-Jitsu.', 'CBJ #11849', true)
        RETURNING id;
      `, [tenantId, t2UserId]);
      teacher2Id = insTeach2.rows[0].id;
    } else {
      teacher2Id = t2TeacherRes.rows[0].id;
    }

    console.log(`   ✅ Sensei Marcos Vinícius (marcos@apexcombat.com.br / senha: professor123)`);
    console.log(`   ✅ Sensei Aline Takahashi (aline@apexcombat.com.br / senha: professor123)`);

    // 7. Turmas e Grade Horária
    console.log("\n📌 [6/9] Cadastrando Turmas & Grade de Horários...");
    const classesSpec = [
      {
        name: "BJJ — Competição & Sparring Pro",
        modalityId: bjjModalityId,
        teacherId: teacher1Id,
        ageGroup: "Adulto / Master",
        level: "Avançado",
        capacity: 30,
        schedules: [
          { day: 1, start: "19:00", end: "20:30" },
          { day: 3, start: "19:00", end: "20:30" },
          { day: 5, start: "19:00", end: "20:30" },
        ],
      },
      {
        name: "Judô — Caminho Suave & Projeções",
        modalityId: judoModalityId,
        teacherId: teacher2Id,
        ageGroup: "Geral",
        level: "Todos os níveis",
        capacity: 25,
        schedules: [
          { day: 2, start: "18:30", end: "20:00" },
          { day: 4, start: "18:30", end: "20:00" },
        ],
      },
      {
        name: "BJJ Kids — Pequenos Guerreiros Apex",
        modalityId: bjjModalityId,
        teacherId: teacher2Id,
        ageGroup: "Infantil (5 a 12 anos)",
        level: "Iniciante / Intermediário",
        capacity: 20,
        schedules: [
          { day: 2, start: "16:30", end: "17:30" },
          { day: 4, start: "16:30", end: "17:30" },
        ],
      },
      {
        name: "No-Gi — Submission & Grappling Matinal",
        modalityId: bjjModalityId,
        teacherId: teacher1Id,
        ageGroup: "Adulto",
        level: "Todos os níveis",
        capacity: 25,
        schedules: [
          { day: 1, start: "07:30", end: "08:45" },
          { day: 3, start: "07:30", end: "08:45" },
          { day: 5, start: "07:30", end: "08:45" },
        ],
      },
    ];

    const classesMap = {};
    for (const cs of classesSpec) {
      let clRes = await client.query("SELECT id FROM classes WHERE tenant_id = $1 AND name = $2;", [tenantId, cs.name]);
      let classId;
      if (clRes.rows.length === 0) {
        const insCl = await client.query(`
          INSERT INTO classes (tenant_id, modality_id, teacher_id, name, age_group, skill_level, max_capacity, is_active)
          VALUES ($1, $2, $3, $4, $5, $6, $7, true)
          RETURNING id;
        `, [tenantId, cs.modalityId, cs.teacherId, cs.name, cs.ageGroup, cs.level, cs.capacity]);
        classId = insCl.rows[0].id;
      } else {
        classId = clRes.rows[0].id;
      }
      classesMap[cs.name] = classId;

      await client.query("DELETE FROM class_schedules WHERE class_id = $1;", [classId]);
      for (const sc of cs.schedules) {
        await client.query(`
          INSERT INTO class_schedules (tenant_id, class_id, day_of_week, start_time, end_time)
          VALUES ($1, $2, $3, $4, $5);
        `, [tenantId, classId, sc.day, sc.start, sc.end]);
      }
      console.log(`   ✅ Turma ativa: ${cs.name}`);
    }

    // 8. Alunos (Adultos, Kids, Inativo e Pendente)
    console.log("\n📌 [7/9] Cadastrando Atletas com Graduações e Presenças...");
    const studentPassHash = hashPassword("aluno123");

    const studentsSeed = [
      {
        name: "Lucas Gabriel Apex",
        email: "lucas.apex@aluno.apexcombat.com.br",
        cpf: "12000000101",
        birthDate: "1995-07-20",
        rankName: "Faixa Azul",
        stripes: 3,
        status: "active",
        isMinor: false,
        targetClass: "BJJ — Competição & Sparring Pro",
      },
      {
        name: "Bernardo Diniz",
        email: "bernardo.diniz@aluno.apexcombat.com.br",
        cpf: "12000000102",
        birthDate: "1998-04-12",
        rankName: "Faixa Roxa",
        stripes: 2,
        status: "active",
        isMinor: false,
        targetClass: "BJJ — Competição & Sparring Pro",
      },
      {
        name: "Carolina Meirelles",
        email: "carolina.meirelles@aluno.apexcombat.com.br",
        cpf: "12000000103",
        birthDate: "2000-09-15",
        rankName: "Faixa Branca",
        stripes: 2,
        status: "active",
        isMinor: false,
        targetClass: "No-Gi — Submission & Grappling Matinal",
      },
      {
        name: "Danilo Fontes",
        email: "danilo.fontes@aluno.apexcombat.com.br",
        cpf: "12000000104",
        birthDate: "1991-03-08",
        rankName: "Faixa Marrom",
        stripes: 1,
        status: "active",
        isMinor: false,
        targetClass: "BJJ — Competição & Sparring Pro",
      },
      {
        name: "Eduardo Castanho",
        email: "eduardo.castanho@aluno.apexcombat.com.br",
        cpf: "12000000105",
        birthDate: "1988-12-01",
        rankName: "Faixa Preta",
        stripes: 1,
        status: "active",
        isMinor: false,
        targetClass: "BJJ — Competição & Sparring Pro",
      },
      {
        name: "Fernanda Takahashi",
        email: "fernanda.takahashi@aluno.apexcombat.com.br",
        cpf: "12000000106",
        birthDate: "1997-06-25",
        rankName: "Faixa Branca",
        stripes: 3,
        status: "active",
        isMinor: false,
        targetClass: "Judô — Caminho Suave & Projeções",
      },
      {
        name: "Gabriel Antunes",
        email: "gabriel.antunes@aluno.apexcombat.com.br",
        cpf: "12000000107",
        birthDate: "1993-11-19",
        rankName: "Faixa Azul",
        stripes: 1,
        status: "active",
        isMinor: false,
        targetClass: "No-Gi — Submission & Grappling Matinal",
      },
      {
        name: "Isabela Duarte",
        email: "isabela.duarte@aluno.apexcombat.com.br",
        cpf: "12000000108",
        birthDate: "2002-02-14",
        rankName: "Faixa Branca",
        stripes: 1,
        status: "active",
        isMinor: false,
        targetClass: "No-Gi — Submission & Grappling Matinal",
      },
      // Kids
      {
        name: "Noah Takahashi Ventura",
        email: "noah.ventura@kids.apexcombat.com.br",
        cpf: "12000000109",
        birthDate: "2015-05-10",
        rankName: "Faixa Cinza (Kids)",
        stripes: 3,
        status: "active",
        isMinor: true,
        guardianName: "Mariana Ventura",
        guardianEmail: "mariana.ventura@apexcombat.com.br",
        guardianPhone: "(11) 97777-1111",
        guardianCpf: "12000000201",
        targetClass: "BJJ Kids — Pequenos Guerreiros Apex",
      },
      {
        name: "Alice Bittencourt",
        email: "alice.kids@apexcombat.com.br",
        cpf: "12000000110",
        birthDate: "2017-08-20",
        rankName: "Faixa Amarela (Kids)",
        stripes: 1,
        status: "active",
        isMinor: true,
        guardianName: "Rodrigo Bittencourt",
        guardianEmail: "rodrigo.bitten@apexcombat.com.br",
        guardianPhone: "(11) 97777-2222",
        guardianCpf: "12000000202",
        targetClass: "BJJ Kids — Pequenos Guerreiros Apex",
      },
      // Aluno Inativo / Trancado (para demonstrar o filtro e inativação)
      {
        name: "Murilo Guimarães (Trancado)",
        email: "murilo.guimaraes@aluno.apexcombat.com.br",
        cpf: "12000000111",
        birthDate: "1990-10-30",
        rankName: "Faixa Azul",
        stripes: 2,
        status: "inactive",
        isMinor: false,
        targetClass: "BJJ — Competição & Sparring Pro",
      },
      // Aluno Pendente / Pré-Matrícula
      {
        name: "Patrícia Salgado (Pendente)",
        email: "patricia.salgado@aluno.apexcombat.com.br",
        cpf: "12000000112",
        birthDate: "1996-01-22",
        rankName: "Faixa Branca",
        stripes: 0,
        status: "pending",
        isMinor: false,
        targetClass: "Judô — Caminho Suave & Projeções",
      },
    ];

    const createdStudentRecords = [];

    for (let i = 0; i < studentsSeed.length; i++) {
      const st = studentsSeed[i];
      let uRes = await client.query("SELECT id FROM app_users WHERE tenant_id = $1 AND email = $2;", [tenantId, st.email]);
      let uId;
      if (uRes.rows.length === 0) {
        const insU = await client.query(`
          INSERT INTO app_users (tenant_id, full_name, email, cpf, phone, status, password_hash)
          VALUES ($1, $2, $3, $4, '(11) 97777-3333', $5, $6)
          RETURNING id;
        `, [tenantId, st.name, st.email, st.cpf, st.status, studentPassHash]);
        uId = insU.rows[0].id;
      } else {
        uId = uRes.rows[0].id;
      }

      await client.query(`
        INSERT INTO user_roles (tenant_id, user_id, role)
        VALUES ($1, $2, 'student')
        ON CONFLICT (tenant_id, user_id, role) DO NOTHING;
      `, [tenantId, uId]);

      // Aluno
      let stRes = await client.query("SELECT id FROM students WHERE tenant_id = $1 AND user_id = $2;", [tenantId, uId]);
      let studentId;

      const emergencyContact = st.isMinor ? st.guardianName : "Contato Família";
      const emergencyPhone = st.isMinor ? st.guardianPhone : "(11) 97777-0099";

      if (stRes.rows.length === 0) {
        const insSt = await client.query(`
          INSERT INTO students (
            tenant_id, user_id, birth_date, gender, is_minor,
            emergency_contact, emergency_phone, medical_notes, status
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
          RETURNING id;
        `, [
          tenantId,
          uId,
          st.birthDate,
          i % 2 === 0 ? "male" : "female",
          st.isMinor,
          emergencyContact,
          emergencyPhone,
          st.isMinor ? "Atestado pediátrico válido até dezembro/2026." : "Apto para prática desportiva de combate.",
          st.status,
        ]);
        studentId = insSt.rows[0].id;
      } else {
        studentId = stRes.rows[0].id;
        await client.query("UPDATE students SET status = $2 WHERE id = $1;", [studentId, st.status]);
      }

      createdStudentRecords.push({ id: studentId, userId: uId, spec: st });

      // Graduação
      const rankId = ranksMap[st.rankName] || Object.values(ranksMap)[0];
      await client.query("DELETE FROM student_graduations WHERE student_id = $1;", [studentId]);
      await client.query(`
        INSERT INTO student_graduations (tenant_id, student_id, modality_id, rank_id, stripes, graduation_date, teacher_id)
        VALUES ($1, $2, $3, $4, $5, '2026-01-20', $6);
      `, [tenantId, studentId, bjjModalityId, rankId, st.stripes, teacher1Id]);

      // Presenças recentes
      if (st.status === "active") {
        const classId = classesMap[st.targetClass];
        for (let dayOffset = 1; dayOffset <= 8; dayOffset++) {
          const sessionDate = new Date(today.getTime() - dayOffset * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
          await client.query(`
            INSERT INTO attendances (tenant_id, class_id, student_id, session_date, checked_in_at, checkin_method, teacher_notes)
            VALUES ($1, $2, $3, $4, NOW(), 'qr_code', 'Presença confirmada no tatame')
            ON CONFLICT (tenant_id, class_id, student_id, session_date) DO NOTHING;
          `, [tenantId, classId, studentId, sessionDate]);
        }
      }

      // Se for menor de idade, cadastra o responsável legal na tabela guardians
      if (st.isMinor && st.guardianName) {
        let gUserRes = await client.query("SELECT id FROM app_users WHERE tenant_id = $1 AND email = $2;", [tenantId, st.guardianEmail]);
        let gUserId;
        if (gUserRes.rows.length === 0) {
          const insGu = await client.query(`
            INSERT INTO app_users (tenant_id, full_name, email, cpf, phone, status, password_hash)
            VALUES ($1, $2, $3, $4, $5, 'active', $6)
            RETURNING id;
          `, [tenantId, st.guardianName, st.guardianEmail, st.guardianCpf, st.guardianPhone, hashPassword("resp123")]);
          gUserId = insGu.rows[0].id;
        } else {
          gUserId = gUserRes.rows[0].id;
        }

        let guardianRecord = await client.query("SELECT id FROM guardians WHERE tenant_id = $1 AND user_id = $2;", [tenantId, gUserId]);
        let guardianId;
        if (guardianRecord.rows.length === 0) {
          const insGuard = await client.query(`
            INSERT INTO guardians (tenant_id, user_id, relationship_type)
            VALUES ($1, $2, 'Pai/Mãe')
            RETURNING id;
          `, [tenantId, gUserId]);
          guardianId = insGuard.rows[0].id;
        } else {
          guardianId = guardianRecord.rows[0].id;
        }

        await client.query(`
          INSERT INTO student_guardians (tenant_id, student_id, guardian_id, can_pickup, financial_responsible)
          VALUES ($1, $2, $3, true, true)
          ON CONFLICT DO NOTHING;
        `, [tenantId, studentId, guardianId]);
      }

      console.log(`   ✅ Atleta: ${st.name} -> ${st.rankName} (${st.status.toUpperCase()})`);
    }

    // 9. Financeiro (Faturas PIX Direto)
    console.log("\n📌 [8/9] Gerando Faturas & Fluxo Financeiro (PIX Direto)...");
    const dueDateCurrent = new Date(today.getFullYear(), today.getMonth(), 10).toISOString().split("T")[0];

    for (let i = 0; i < createdStudentRecords.length; i++) {
      const { id: studentId, spec } = createdStudentRecords[i];
      if (spec.status === "pending") continue;

      const amount = spec.isMinor ? 240.00 : 290.00;
      const isPaid = i < 8 && spec.status === "active";
      const isOverdue = spec.name.includes("Trancado");
      const status = isPaid ? "paid" : isOverdue ? "overdue" : "pending";
      const dueDate = isOverdue ? "2026-01-10" : dueDateCurrent;

      await client.query(`
        INSERT INTO invoices (
          tenant_id, student_id, amount, status, due_date,
          paid_at, payment_method, notes
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT DO NOTHING;
      `, [
        tenantId,
        studentId,
        amount,
        status,
        dueDate,
        isPaid ? new Date().toISOString() : null,
        isPaid ? "pix_direct" : null,
        `Mensalidade Tatame Apex — ${spec.name}`,
      ]);
    }
    console.log("   ✅ Faturas do mês geradas (8 pagas, 2 abertas, 1 vencida).");

    // 10. CRM Leads & Técnicas do Currículo
    console.log("\n📌 [9/9] Populando CRM & Currículo Técnico...");
    const leadsData = [
      { name: "Rodrigo Vasconcelos", whatsapp: "11988881234", email: "rodrigo.vasc@gmail.com", modality: "Brazilian Jiu-Jitsu (BJJ)", notes: "Interessado na turma noturna de BJJ Pro. Já treinou até faixa azul há 3 anos.", status: "scheduled" },
      { name: "Letícia Miranda", whatsapp: "11977775678", email: "leticia.miranda@outlook.com", modality: "Judô Tradicional & Olímpico", notes: "Procura Judô para aperfeiçoar defesas e condicionamento cardiovascular.", status: "new" },
      { name: "Marcelo & Theo Pires (Filho)", whatsapp: "11966669999", email: "marcelo.pires@empresa.com.br", modality: "Brazilian Jiu-Jitsu (BJJ)", notes: "Pai deseja matricular Theo de 8 anos na turma Kids. Solicitou visita ao tatame.", status: "new" },
    ];

    for (const lead of leadsData) {
      await client.query(`
        INSERT INTO leads (tenant_id, name, whatsapp, email, requested_modality, age_group, notes, status, created_at)
        VALUES ($1, $2, $3, $4, $5, 'Adulto', $6, $7, NOW());
      `, [tenantId, lead.name, lead.whatsapp, lead.email, lead.modality, lead.notes, lead.status]);
    }

    const techniquesData = [
      { title: "Osoto Gari (Grande Ceifa Externa)", category: "Quedas & Projeções", description: "Projeção clássica do Judô com desequilíbrio e avanço firme de perna.", minRank: "Faixa Branca" },
      { title: "Guilhotina com Fechamento de Guarda", category: "Finalização", description: "Finalização no pescoço a partir da defesa de entrada de queda.", minRank: "Faixa Branca" },
      { title: "Passagem de Guarda Emborcando", category: "Passagem de Guarda", description: "Pressão no quadril com laçada dupla por baixo das pernas para imobilização lateral.", minRank: "Faixa Azul" },
      { title: "Chave Kimura a partir da Guarda Fechada", category: "Finalização", description: "Alavanca na articulação escapular e cotovelo com pegada quatro em forma de trava.", minRank: "Faixa Branca" },
    ];

    for (const tech of techniquesData) {
      const rankId = ranksMap[tech.minRank] || Object.values(ranksMap)[0];
      await client.query(`
        INSERT INTO techniques (tenant_id, modality_id, title, category, description, recommended_rank_id, is_active)
        VALUES ($1, $2, $3, $4, $5, $6, true);
      `, [tenantId, bjjModalityId, tech.title, tech.category, tech.description, rankId]);
    }
    console.log("   ✅ CRM alimentado com 3 leads e 4 técnicas de tatame.");

    console.log("\n==============================================================================");
    console.log("🎉 NOVA POC PROVISIONADA COM SUCESSO!");
    console.log(`URL Pública: http://localhost:3000/academia/${tenantSlug}`);
    console.log(`Painel Admin: http://localhost:3000/academia/${tenantSlug}/admin`);
    console.log(`Credenciais Admin: admin@apexcombat.com.br / admin123`);
    console.log(`Credenciais Aluno: lucas.apex@aluno.apexcombat.com.br / aluno123`);
    console.log("==============================================================================");
  } catch (err) {
    console.error("❌ Erro durante o provisionamento da POC:", err);
  } finally {
    await client.end();
  }
}

runSeedApex();
