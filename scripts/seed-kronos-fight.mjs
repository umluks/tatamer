import crypto from "crypto";
import { createSecureDbClient } from "./db-client.mjs";

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derivedKey}`;
}

const client = createSecureDbClient();

async function runSeedKronos() {
  await client.connect();
  console.log("==============================================================================");
  console.log("🥋 PROVISIONAMENTO DE NOVA POC: KRONOS MARTIAL ARTS");
  console.log("==============================================================================\n");

  try {
    // 1. Obtém plano Pro
    const planRes = await client.query("SELECT id FROM subscription_plans WHERE slug = 'pro' LIMIT 1;");
    const planId = planRes.rows[0]?.id || null;

    // 2. Insere ou Atualiza Tenant: kronos-fight
    console.log("📌 [1/9] Criando / Atualizando o cadastro da academia KRONOS FIGHT CLUB...");
    const tenantSlug = "kronos-fight";
    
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
      email: "contato@kronosfight.com.br",
      phone: "(11) 3456-7890",
      whatsapp: "11988887777",
      address: {
        street: "Alameda dos Maracatins",
        number: "1217",
        neighborhood: "Moema",
        city: "São Paulo",
        state: "SP",
        zip: "04089-014",
      },
      pix_settings: {
        keyType: "phone",
        pixKey: "11988887777",
        receiverName: "KRONOS FIGHT CLUB LTDA",
        city: "SAO PAULO",
      },
    };

    const tenantSocial = {
      instagram: "@kronosfightclub",
      whatsapp: "https://wa.me/5511988887777",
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
        "KRONOS FIGHT CLUB",
        "Kronos Artes Marciais e Treinamento Ltda.",
        "Centro de referência em artes marciais em Moema / SP. Especialistas em Brazilian Jiu-Jitsu (BJJ), Muay Thai e turmas pedagógicas infantis com metodologia formativa de caráter e disciplina.",
        planId,
        JSON.stringify(tenantVisual),
        JSON.stringify(tenantContact),
        JSON.stringify(tenantSocial),
      ]);
      tenantId = newTenant.rows[0].id;
      console.log(`   ✅ Academia criada com sucesso: KRONOS FIGHT CLUB (ID: ${tenantId})`);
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
        "KRONOS FIGHT CLUB",
        "Kronos Artes Marciais e Treinamento Ltda.",
        "Centro de referência em artes marciais em Moema / SP. Especialistas em Brazilian Jiu-Jitsu (BJJ), Muay Thai e turmas pedagógicas infantis com metodologia formativa de caráter e disciplina.",
        JSON.stringify(tenantVisual),
        JSON.stringify(tenantContact),
        JSON.stringify(tenantSocial),
      ]);
      console.log(`   ✅ Academia atualizada: KRONOS FIGHT CLUB (ID: ${tenantId})`);
    }

    // 3. Modalidades: Jiu-Jitsu e Muay Thai
    console.log("\n📌 [2/9] Cadastrando Modalidades Oficiais...");
    let bjjModRes = await client.query("SELECT id FROM modalities WHERE tenant_id = $1 AND name ILIKE '%Jiu-Jitsu%';", [tenantId]);
    let bjjModalityId;
    if (bjjModRes.rows.length === 0) {
      const insMod = await client.query(`
        INSERT INTO modalities (tenant_id, name, description, is_active)
        VALUES ($1, 'Jiu-Jitsu Brasileiro', 'Arte suave com quimono, defesa pessoal, quedas, alavancas e finalizações conforme as regras oficiais CBJJ/IBJJF.', true)
        RETURNING id;
      `, [tenantId]);
      bjjModalityId = insMod.rows[0].id;
    } else {
      bjjModalityId = bjjModRes.rows[0].id;
    }

    let mtModRes = await client.query("SELECT id FROM modalities WHERE tenant_id = $1 AND name ILIKE '%Muay Thai%';", [tenantId]);
    let mtModalityId;
    if (mtModRes.rows.length === 0) {
      const insMt = await client.query(`
        INSERT INTO modalities (tenant_id, name, description, is_active)
        VALUES ($1, 'Muay Thai Tradicional', 'Arte das oito armas: socos, cotoveladas, joelhadas, chutes e técnicas avançadas de clinch tailandês.', true)
        RETURNING id;
      `, [tenantId]);
      mtModalityId = insMt.rows[0].id;
    } else {
      mtModalityId = mtModRes.rows[0].id;
    }
    console.log(`   ✅ Jiu-Jitsu ID: ${bjjModalityId}`);
    console.log(`   ✅ Muay Thai ID: ${mtModalityId}`);

    // 4. Faixas Oficiais (Adulto e Kids)
    console.log("\n📌 [3/9] Configurando Sistema de Faixas & Carências CBJJ/IBJJF...");
    const ranksData = [
      { name: "Faixa Branca", color: "#FFFFFF", order: 1, maxStripes: 4, minClasses: 60, minMonths: 12 },
      { name: "Faixa Cinza e Branca (Kids)", color: "#9E9E9E", order: 2, maxStripes: 4, minClasses: 40, minMonths: 8 },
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
    let adminUserRes = await client.query("SELECT id FROM app_users WHERE tenant_id = $1 AND email = $2;", [tenantId, "admin@kronosfight.com.br"]);
    let adminUserId;

    if (adminUserRes.rows.length === 0) {
      const insAdmin = await client.query(`
        INSERT INTO app_users (tenant_id, full_name, email, cpf, phone, status, password_hash)
        VALUES ($1, 'Marcos Vinícius Kronos', 'admin@kronosfight.com.br', '11000000001', '(11) 98888-7777', 'active', $2)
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
    console.log(`   ✅ Administrador Ativo: Marcos Vinícius Kronos (admin@kronosfight.com.br / senha: admin123)`);

    // 6. Professores (Rodrigo "Kronos" Rocha e Camila Cavalcanti)
    console.log("\n📌 [5/9] Cadastrando Corpo Docente...");
    const teacherPassHash = hashPassword("professor123");

    // Prof. Rodrigo Rocha
    let t1Res = await client.query("SELECT id FROM app_users WHERE tenant_id = $1 AND email = $2;", [tenantId, "rodrigo@kronosfight.com.br"]);
    let t1UserId;
    if (t1Res.rows.length === 0) {
      const insT1 = await client.query(`
        INSERT INTO app_users (tenant_id, full_name, email, cpf, phone, status, password_hash)
        VALUES ($1, 'Rodrigo Rocha (Mestre Kronos)', 'rodrigo@kronosfight.com.br', '11000000002', '(11) 98888-0001', 'active', $2)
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
        VALUES ($1, $2, 'Faixa Preta 4º Grau de Jiu-Jitsu. Campeão Pan-Americano e Sul-Americano IBJJF. Mais de 20 anos dedicados à lapidação técnica e formação de faixas pretas.', 'CBJJ/IBJJF #88214', true)
        RETURNING id;
      `, [tenantId, t1UserId]);
      teacher1Id = insTeach1.rows[0].id;
    } else {
      teacher1Id = t1TeacherRes.rows[0].id;
    }

    // Profa. Camila Cavalcanti
    let t2Res = await client.query("SELECT id FROM app_users WHERE tenant_id = $1 AND email = $2;", [tenantId, "camila@kronosfight.com.br"]);
    let t2UserId;
    if (t2Res.rows.length === 0) {
      const insT2 = await client.query(`
        INSERT INTO app_users (tenant_id, full_name, email, cpf, phone, status, password_hash)
        VALUES ($1, 'Camila Cavalcanti', 'camila@kronosfight.com.br', '11000000003', '(11) 98888-0002', 'active', $2)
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
        VALUES ($1, $2, 'Faixa Preta de Jiu-Jitsu e Pedagoga Esportiva. Responsável técnica pela metodologia Kids Samurais, com foco em desenvolvimento motor, disciplina e combate ao bullying.', 'CBJJ/IBJJF #104921', true)
        RETURNING id;
      `, [tenantId, t2UserId]);
      teacher2Id = insTeach2.rows[0].id;
    } else {
      teacher2Id = t2TeacherRes.rows[0].id;
    }

    console.log(`   ✅ Mestre Rodrigo Rocha (rodrigo@kronosfight.com.br / senha: professor123)`);
    console.log(`   ✅ Profa. Camila Cavalcanti (camila@kronosfight.com.br / senha: professor123)`);

    // 7. Turmas e Grade Horária
    console.log("\n📌 [6/9] Cadastrando Turmas & Grade de Horários...");
    const classesSpec = [
      {
        name: "BJJ — Fundamentos & Defesa Pessoal",
        modalityId: bjjModalityId,
        teacherId: teacher1Id,
        ageGroup: "Adulto",
        level: "Iniciante / Intermediário",
        capacity: 25,
        schedules: [
          { day: 1, start: "07:00", end: "08:15" },
          { day: 3, start: "07:00", end: "08:15" },
          { day: 5, start: "07:00", end: "08:15" },
        ],
      },
      {
        name: "BJJ — Competição & Sparring Noturno",
        modalityId: bjjModalityId,
        teacherId: teacher1Id,
        ageGroup: "Adulto / Master",
        level: "Avançado",
        capacity: 35,
        schedules: [
          { day: 1, start: "19:30", end: "21:00" },
          { day: 2, start: "19:30", end: "21:00" },
          { day: 3, start: "19:30", end: "21:00" },
          { day: 4, start: "19:30", end: "21:00" },
          { day: 5, start: "19:30", end: "21:00" },
          { day: 6, start: "10:30", end: "12:00" },
        ],
      },
      {
        name: "BJJ Kids — Pequenos Samurais",
        modalityId: bjjModalityId,
        teacherId: teacher2Id,
        ageGroup: "Infantil (6 a 12 anos)",
        level: "Todos os níveis",
        capacity: 20,
        schedules: [
          { day: 2, start: "17:30", end: "18:30" },
          { day: 4, start: "17:30", end: "18:30" },
        ],
      },
      {
        name: "Muay Thai — Combate & Condicionamento",
        modalityId: mtModalityId,
        teacherId: teacher1Id,
        ageGroup: "Misto",
        level: "Todos os níveis",
        capacity: 25,
        schedules: [
          { day: 2, start: "19:00", end: "20:15" },
          { day: 4, start: "19:00", end: "20:15" },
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

    // 8. Alunos (Adultos, Kids, Inativo e Aguardando)
    console.log("\n📌 [7/9] Cadastrando Atletas com Graduações e Presenças...");
    const studentPassHash = hashPassword("aluno123");

    const studentsSeed = [
      {
        name: "Arthur Pendelton",
        email: "arthur.pendelton@aluno.kronosfight.com.br",
        cpf: "11000000101",
        birthDate: "1994-06-15",
        rankName: "Faixa Azul",
        stripes: 2,
        status: "active",
        isMinor: false,
        targetClass: "BJJ — Competição & Sparring Noturno",
      },
      {
        name: "Beatriz Mendonça",
        email: "beatriz.mendonca@aluno.kronosfight.com.br",
        cpf: "11000000102",
        birthDate: "1999-03-22",
        rankName: "Faixa Branca",
        stripes: 3,
        status: "active",
        isMinor: false,
        targetClass: "BJJ — Fundamentos & Defesa Pessoal",
      },
      {
        name: "Caio Vinícius Silveira",
        email: "caio.silveira@aluno.kronosfight.com.br",
        cpf: "11000000103",
        birthDate: "1992-11-09",
        rankName: "Faixa Roxa",
        stripes: 1,
        status: "active",
        isMinor: false,
        targetClass: "BJJ — Competição & Sparring Noturno",
      },
      {
        name: "Diego Alcântara",
        email: "diego.alcantara@aluno.kronosfight.com.br",
        cpf: "11000000104",
        birthDate: "1996-08-30",
        rankName: "Faixa Azul",
        stripes: 4,
        status: "active",
        isMinor: false,
        targetClass: "BJJ — Competição & Sparring Noturno",
      },
      {
        name: "Estevão Barreto",
        email: "estevao.barreto@aluno.kronosfight.com.br",
        cpf: "11000000105",
        birthDate: "1989-01-14",
        rankName: "Faixa Marrom",
        stripes: 2,
        status: "active",
        isMinor: false,
        targetClass: "BJJ — Competição & Sparring Noturno",
      },
      {
        name: "Fabiana Lins",
        email: "fabiana.lins@aluno.kronosfight.com.br",
        cpf: "11000000106",
        birthDate: "2001-10-05",
        rankName: "Faixa Branca",
        stripes: 1,
        status: "active",
        isMinor: false,
        targetClass: "BJJ — Fundamentos & Defesa Pessoal",
      },
      {
        name: "Gustavo Nogueira",
        email: "gustavo.nogueira@aluno.kronosfight.com.br",
        cpf: "11000000107",
        birthDate: "1986-04-18",
        rankName: "Faixa Preta",
        stripes: 1,
        status: "active",
        isMinor: false,
        targetClass: "BJJ — Competição & Sparring Noturno",
      },
      {
        name: "Helena Siqueira",
        email: "helena.siqueira@aluno.kronosfight.com.br",
        cpf: "11000000108",
        birthDate: "1998-12-28",
        rankName: "Faixa Branca",
        stripes: 2,
        status: "active",
        isMinor: false,
        targetClass: "BJJ — Fundamentos & Defesa Pessoal",
      },
      // Aluno Kids 1
      {
        name: "Enzo Cavalcanti Rocha",
        email: "enzo.cavalcanti@kids.kronosfight.com.br",
        cpf: "11000000109",
        birthDate: "2018-05-10",
        rankName: "Faixa Cinza e Branca (Kids)",
        stripes: 2,
        status: "active",
        isMinor: true,
        guardianName: "Juliana Cavalcanti",
        guardianPhone: "(11) 97777-1111",
        guardianEmail: "juliana.cavalcanti@gmail.com",
        guardianCpf: "11000000199",
        targetClass: "BJJ Kids — Pequenos Samurais",
      },
      // Aluno Kids 2
      {
        name: "Lucas Gabriel Lima",
        email: "lucas.lima@kids.kronosfight.com.br",
        cpf: "11000000110",
        birthDate: "2016-09-19",
        rankName: "Faixa Amarela (Kids)",
        stripes: 1,
        status: "active",
        isMinor: true,
        guardianName: "Roberto Lima",
        guardianPhone: "(11) 97777-2222",
        guardianEmail: "roberto.lima@gmail.com",
        guardianCpf: "11000000198",
        targetClass: "BJJ Kids — Pequenos Samurais",
      },
      // Aluno Inativo (demonstração da nova funcionalidade)
      {
        name: "Matheus Guedes (Trancado)",
        email: "matheus.guedes@aluno.kronosfight.com.br",
        cpf: "11000000111",
        birthDate: "1997-07-07",
        rankName: "Faixa Azul",
        stripes: 1,
        status: "inactive",
        isMinor: false,
        targetClass: "BJJ — Fundamentos & Defesa Pessoal",
      },
      // Aluno Aguardando Aprovação (demonstração do portal)
      {
        name: "Larissa Fontes (Aguardando)",
        email: "larissa.fontes@aluno.kronosfight.com.br",
        cpf: "11000000112",
        birthDate: "2000-02-14",
        rankName: "Faixa Branca",
        stripes: 0,
        status: "pending",
        isMinor: false,
        targetClass: "BJJ — Fundamentos & Defesa Pessoal",
      },
    ];

    const today = new Date();
    const createdStudentRecords = [];

    for (let i = 0; i < studentsSeed.length; i++) {
      const st = studentsSeed[i];
      let userRes = await client.query("SELECT id FROM app_users WHERE tenant_id = $1 AND email = $2;", [tenantId, st.email]);
      let uId;

      if (userRes.rows.length === 0) {
        const insU = await client.query(`
          INSERT INTO app_users (tenant_id, full_name, email, cpf, phone, status, password_hash)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
          RETURNING id;
        `, [
          tenantId,
          st.name,
          st.email,
          st.cpf,
          `(11) 99111-00${(i + 1).toString().padStart(2, "0")}`,
          st.status,
          studentPassHash,
        ]);
        uId = insU.rows[0].id;
      } else {
        uId = userRes.rows[0].id;
        await client.query("UPDATE app_users SET status = $2, password_hash = $3 WHERE id = $1;", [uId, st.status, studentPassHash]);
      }

      await client.query(`
        INSERT INTO user_roles (tenant_id, user_id, role)
        VALUES ($1, $2, 'student')
        ON CONFLICT (tenant_id, user_id, role) DO NOTHING;
      `, [tenantId, uId]);

      let stRes = await client.query("SELECT id FROM students WHERE tenant_id = $1 AND user_id = $2;", [tenantId, uId]);
      let studentId;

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
          st.isMinor ? st.guardianName : "Contato Família",
          st.isMinor ? st.guardianPhone : "(11) 99999-0000",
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

      // Se for aluno ativo, insere frequências recentes nos últimos 12 dias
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

    // 9. Financeiro: Faturas PIX do Mês Atual
    console.log("\n📌 [8/9] Gerando Faturas & Fluxo Financeiro (PIX Direto)...");
    const dueDateCurrent = new Date(today.getFullYear(), today.getMonth(), 10).toISOString().split("T")[0];
    const dueDateNext = new Date(today.getFullYear(), today.getMonth() + 1, 10).toISOString().split("T")[0];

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
        `Mensalidade Tatame — ${spec.name}`,
      ]);
    }
    console.log("   ✅ Faturas do mês geradas (8 pagas, 3 abertas, 1 vencida).");

    // 10. CRM Leads & Técnicas do Currículo
    console.log("\n📌 [9/9] Populando CRM & Currículo Técnico...");
    const leadsData = [
      { name: "Mariana Prado", whatsapp: "11987654321", email: "mariana.prado@gmail.com", modality: "Jiu-Jitsu", notes: "Interesse em BJJ Feminino e defesa pessoal", status: "new" },
      { name: "Carlos Eduardo Santos", whatsapp: "11981234567", email: "cadu.santos@gmail.com", modality: "Jiu-Jitsu", notes: "Agendou aula experimental para próxima terça-feira", status: "scheduled" },
      { name: "Renato Dias", whatsapp: "11976543210", email: "renato.dias@gmail.com", modality: "Muay Thai", notes: "Ex-praticante querendo retomar os treinos", status: "new" },
    ];

    for (const lead of leadsData) {
      await client.query(`
        INSERT INTO leads (tenant_id, name, whatsapp, email, requested_modality, age_group, notes, status, created_at)
        VALUES ($1, $2, $3, $4, $5, 'Adulto', $6, $7, NOW());
      `, [tenantId, lead.name, lead.whatsapp, lead.email, lead.modality, lead.notes, lead.status]);
    }

    const techniquesData = [
      { title: "Armlock da Guarda Fechada", category: "Finalização", description: "Finalização clássica na articulação do cotovelo com controle do tronco e escalada de guarda.", minRank: "Faixa Branca", level: "Iniciante" },
      { title: "Raspagem De La Riva para Gancho", category: "Raspagem", description: "Inversão a partir do controle do calcanhar e gancho externo no quadril do passador.", minRank: "Faixa Azul", level: "Intermediário" },
      { title: "Passagem Toureada com Pegada Cruzada", category: "Passagem de Guarda", description: "Controle de calças com mudança súbita de direção e domínio das costas.", minRank: "Faixa Branca", level: "Iniciante" },
      { title: "Triângulo com Ajuste de Ombros", category: "Finalização", description: "Estrangulamento vascular com laçada da perna e tracionamento da cabeça.", minRank: "Faixa Branca", level: "Iniciante" },
    ];

    for (const tech of techniquesData) {
      const rankId = ranksMap[tech.minRank] || Object.values(ranksMap)[0];
      await client.query(`
        INSERT INTO techniques (tenant_id, modality_id, title, category, description, recommended_rank_id, is_active)
        VALUES ($1, $2, $3, $4, $5, $6, true);
      `, [tenantId, bjjModalityId, tech.title, tech.category, tech.description, rankId]);
    }

    // Avisos / Anúncios
    await client.query(`
      INSERT INTO announcements (tenant_id, title, content, target_type, is_published, created_at)
      VALUES 
        ($1, '🥋 Exame de Graduação de Faixas e Graus de Inverno', 'Atenção alunos! O seminário e graduação oficial ocorrerão no dia 20 de Julho. Verifiquem suas carências de presença no portal!', 'all', true, NOW()),
        ($1, '📢 Horário Especial de Feriado no Tatame', 'Nesta sexta-feira teremos Treino Livre (Open Mat) das 10h às 12h com todos os professores.', 'all', true, NOW());
    `, [tenantId]);

    console.log("\n==============================================================================");
    console.log("🏆 PROVA DE CONCEITO (POC) KRONOS MARTIAL ARTS CRIADA COM SUCESSO!");
    console.log("==============================================================================");
    console.log(`🌐 Landing Page Pública: /academia/kronos-fight`);
    console.log(`🛡️ Painel Administrativo: /academia/kronos-fight/admin`);
    console.log(`🥋 Portal do Atleta:      /academia/kronos-fight/aluno`);
    console.log(`🔑 Login Administrador:   admin@kronosfight.com.br / senha: admin123`);
    console.log(`🥋 Login Professor:       rodrigo@kronosfight.com.br / senha: professor123`);
    console.log(`🥋 Login Aluno (Adulto):  arthur.pendelton@aluno.kronosfight.com.br / senha: aluno123`);
    console.log(`👶 Login Aluno (Kids):    enzo.cavalcanti@kids.kronosfight.com.br / senha: aluno123`);
    console.log("==============================================================================\n");

  } catch (err) {
    console.error("❌ Erro durante o seed da nova POC:", err);
  } finally {
    await client.end();
  }
}

runSeedKronos();
