import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";
import crypto from "crypto";

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derivedKey}`;
}

// 1. Carrega variáveis de ambiente
const envPath = path.resolve(process.cwd(), ".env.local");
let supabaseUrl = "https://yawtwtiltxzixkytanic.supabase.co";
let supabaseServiceKey = "";

if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, "utf-8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const [key, ...vals] = trimmed.split("=");
    const val = vals.join("=").trim().replace(/^["']|["']$/g, "");
    if (key === "NEXT_PUBLIC_SUPABASE_URL") supabaseUrl = val;
    if (key === "SUPABASE_SERVICE_ROLE_KEY") supabaseServiceKey = val;
    if (!supabaseServiceKey && key === "NEXT_PUBLIC_SUPABASE_ANON_KEY") supabaseServiceKey = val;
  }
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function seedDistrito61() {
  console.log("\n==============================================================================");
  console.log("🥋 DISTRITO 61 — PROVISIONAMENTO OFICIAL DA PROVA DE CONCEITO (POC)");
  console.log("==============================================================================\n");

  // 1. Localiza ou cria plano de assinatura starter / pro
  let { data: plans } = await supabase.from("subscription_plans").select("id, slug");
  let targetPlanId = plans?.find((p) => p.slug === "pro")?.id || plans?.[0]?.id || null;

  // 2. Cria ou Atualiza o Tenant DISTRITO 61
  console.log("📌 [1/7] Criando / Atualizando o cadastro da academia DISTRITO 61...");
  
  let { data: existingTenant } = await supabase
    .from("tenants")
    .select("id, slug")
    .eq("slug", "distrito-61")
    .maybeSingle();

  let tenantId;
  const tenantData = {
    slug: "distrito-61",
    trade_name: "DISTRITO 61",
    legal_name: "DISTRITO 61 — Academia de Lutas",
    description: "Centro de excelência em artes marciais e treinamento de alto rendimento no Distrito Federal. Formação técnica, disciplina e desenvolvimento de campeões no tatame e na vida.",
    status: "active",
    subscription_plan_id: targetPlanId,
    visual_identity: {
      primaryColor: "#C62828",
      secondaryColor: "#111111",
      textColor: "#F5F5F5",
      mutedColor: "#777777",
      backgroundColor: "#111111",
      logoUrl: "/tenants/distrito-61/logo.svg",
      themeMode: "custom",
    },
    contact_info: {
      email: "contato@distrito61.com.br",
      phone: "(61) 98158-0353",
      whatsapp: "61981580353",
      address: {
        street: "SCLS 410 Bloco C",
        number: "32",
        neighborhood: "Asa Sul",
        city: "Brasília",
        state: "DF",
        zip: "70276-530",
      },
      pix_settings: {
        keyType: "phone",
        pixKey: "61981580353",
        receiverName: "DISTRITO 61 ACADEMIA",
        city: "BRASILIA",
      },
    },
    social_links: {
      instagram: "@distrito61lutas",
      whatsapp: "https://wa.me/5561981580353",
    },
  };

  if (existingTenant) {
    tenantId = existingTenant.id;
    const { error: updateErr } = await supabase
      .from("tenants")
      .update(tenantData)
      .eq("id", tenantId);
    if (updateErr) console.warn("Aviso ao atualizar tenant:", updateErr.message);
    console.log(`   ✅ Academia atualizada: DISTRITO 61 (ID: ${tenantId})`);
  } else {
    const { data: newTenant, error: insertErr } = await supabase
      .from("tenants")
      .insert(tenantData)
      .select()
      .single();
    if (insertErr) throw new Error(`Falha ao inserir academia: ${insertErr.message}`);
    tenantId = newTenant.id;
    console.log(`   ✅ Academia criada com sucesso: DISTRITO 61 (ID: ${tenantId})`);
  }

  // 3. Modalidade Jiu-Jitsu
  console.log("\n📌 [2/7] Configurando Modalidade Principal (Jiu-Jitsu)...");
  let { data: modality } = await supabase
    .from("modalities")
    .select("id, name")
    .eq("tenant_id", tenantId)
    .ilike("name", "%Jiu-Jitsu%")
    .maybeSingle();

  if (!modality) {
    const { data: newMod, error: modErr } = await supabase
      .from("modalities")
      .insert({
        tenant_id: tenantId,
        name: "Jiu-Jitsu",
        description: "Arte suave com quimono, defesa pessoal, quedas, alavancas e finalizações conforme as regras oficiais.",
        is_active: true,
      })
      .select()
      .single();
    if (modErr) throw new Error(`Falha ao criar modalidade: ${modErr.message}`);
    modality = newMod;
  }
  console.log(`   ✅ Modalidade ativa: ${modality.name} (ID: ${modality.id})`);

  // 4. Configuração de Faixas (Ranks)
  console.log("\n📌 [3/7] Configurando Graduações & Faixas...");
  const desiredRanks = [
    { rank_name: "Faixa Branca", belt_color: "#FFFFFF", order_index: 1, max_stripes: 4, min_classes_required: 60, min_months_required: 12 },
    { rank_name: "Faixa Azul", belt_color: "#0052FF", order_index: 2, max_stripes: 4, min_classes_required: 120, min_months_required: 24 },
    { rank_name: "Faixa Roxa", belt_color: "#8B5CF6", order_index: 3, max_stripes: 4, min_classes_required: 150, min_months_required: 24 },
    { rank_name: "Faixa Marrom", belt_color: "#78350F", order_index: 4, max_stripes: 4, min_classes_required: 180, min_months_required: 12 },
    { rank_name: "Faixa Preta", belt_color: "#000000", order_index: 5, max_stripes: 6, min_classes_required: 300, min_months_required: 36 },
  ];

  let { data: existingRanks } = await supabase
    .from("ranks_config")
    .select("id, rank_name, belt_color")
    .eq("tenant_id", tenantId);

  const ranksMap = {};

  for (const r of desiredRanks) {
    let rank = existingRanks?.find((er) => er.rank_name.toLowerCase() === r.rank_name.toLowerCase());
    if (!rank) {
      const { data: createdRank, error: rankErr } = await supabase
        .from("ranks_config")
        .insert({
          tenant_id: tenantId,
          modality_id: modality.id,
          rank_name: r.rank_name,
          belt_color: r.belt_color,
          order_index: r.order_index,
          max_stripes: r.max_stripes,
          min_classes_required: r.min_classes_required,
          min_months_required: r.min_months_required,
          is_active: true,
        })
        .select()
        .single();
      if (!rankErr && createdRank) rank = createdRank;
    }
    if (rank) {
      ranksMap[r.rank_name] = rank.id;
      console.log(`   - ${r.rank_name}: ID ${rank.id}`);
    }
  }

  // 5. Cadastrar Administrador Geral (Apenas 1)
  console.log("\n📌 [4/7] Cadastrando Administrador Geral da Unidade...");
  const adminEmail = "admin@distrito61.com.br";
  let { data: adminUser } = await supabase
    .from("app_users")
    .select("id, email")
    .eq("tenant_id", tenantId)
    .eq("email", adminEmail)
    .maybeSingle();

  const defaultAdminPassHash = hashPassword("admin123");

  if (!adminUser) {
    const { data: newAdminUser, error: auErr } = await supabase
      .from("app_users")
      .insert({
        tenant_id: tenantId,
        full_name: "Administrador Distrito 61",
        email: adminEmail,
        cpf: "61000000001",
        phone: "61981580353",
        status: "active",
        password_hash: defaultAdminPassHash,
      })
      .select()
      .single();
    if (auErr) throw new Error(`Falha ao cadastrar admin: ${auErr.message}`);
    adminUser = newAdminUser;
  } else {
    await supabase
      .from("app_users")
      .update({
        full_name: "Administrador Distrito 61",
        password_hash: defaultAdminPassHash,
        status: "active",
      })
      .eq("id", adminUser.id);
  }

  await supabase.from("user_roles").upsert(
    { tenant_id: tenantId, user_id: adminUser.id, role: "tenant_admin" },
    { onConflict: "tenant_id, user_id, role" }
  );
  console.log(`   ✅ Administrador Geral Ativo: Administrador Distrito 61 (${adminEmail})`);

  // 6. Cadastrar Professor (Apenas 1: Rafael Martins)
  console.log("\n📌 [5/7] Cadastrando Professor Titular (Rafael Martins)...");
  const teacherEmail = "professor@distrito61.com.br";
  let { data: teacherUser } = await supabase
    .from("app_users")
    .select("id, email")
    .eq("tenant_id", tenantId)
    .eq("email", teacherEmail)
    .maybeSingle();

  const defaultTeacherPassHash = hashPassword("professor123");

  if (!teacherUser) {
    const { data: newTUser, error: tuErr } = await supabase
      .from("app_users")
      .insert({
        tenant_id: tenantId,
        full_name: "Rafael Martins",
        email: teacherEmail,
        cpf: "61000000002",
        phone: "61981580354",
        status: "active",
        password_hash: defaultTeacherPassHash,
      })
      .select()
      .single();
    if (tuErr) throw new Error(`Falha ao criar usuário do professor: ${tuErr.message}`);
    teacherUser = newTUser;
  } else {
    await supabase
      .from("app_users")
      .update({
        full_name: "Rafael Martins",
        password_hash: defaultTeacherPassHash,
        status: "active",
      })
      .eq("id", teacherUser.id);
  }

  await supabase.from("user_roles").upsert(
    { tenant_id: tenantId, user_id: teacherUser.id, role: "teacher" },
    { onConflict: "tenant_id, user_id, role" }
  );

  let { data: teacherRecord } = await supabase
    .from("teachers")
    .select("id")
    .eq("tenant_id", tenantId)
    .eq("user_id", teacherUser.id)
    .maybeSingle();

  if (!teacherRecord) {
    const { data: newTeacher, error: trErr } = await supabase
      .from("teachers")
      .insert({
        tenant_id: tenantId,
        user_id: teacherUser.id,
        biography: "Faixa Preta 2º Grau de Jiu-Jitsu. Atleta experiente e professor titular da academia DISTRITO 61, dedicado ao ensino da arte suave com metodologia moderna e focada em disciplina, técnica e resultados.",
        federation_registry: "CBJJ/IBJJF #610284",
        is_active: true,
      })
      .select()
      .single();
    if (trErr) throw new Error(`Falha ao criar registro de professor: ${trErr.message}`);
    teacherRecord = newTeacher;
  }
  console.log(`   ✅ Professor Cadastrado: Rafael Martins (Faixa Preta 2º grau - Registro CBJJ/IBJJF #610284)`);

  // 7. Cadastrar Turma Principal e Horários de Segunda a Sábado (1 horário por dia)
  console.log("\n📌 [6/7] Criando Turma e Horários de Segunda a Sábado...");
  let { data: targetClass } = await supabase
    .from("classes")
    .select("id, name")
    .eq("tenant_id", tenantId)
    .ilike("name", "%Turma Principal%")
    .maybeSingle();

  if (!targetClass) {
    const { data: newClass, error: cErr } = await supabase
      .from("classes")
      .insert({
        tenant_id: tenantId,
        modality_id: modality.id,
        teacher_id: teacherRecord.id,
        name: "Jiu-Jitsu — Turma Principal",
        age_group: "Adulto",
        skill_level: "Todos os níveis",
        max_capacity: 30,
        is_active: true,
      })
      .select()
      .single();
    if (cErr) throw new Error(`Falha ao criar turma: ${cErr.message}`);
    targetClass = newClass;
  }

  // Horários: Segunda (1), Terça (2), Quarta (3), Quinta (4), Sexta (5), Sábado (6)
  // 1 horário por dia: 19:30 às 21:00 (Seg-Sex) e 10:00 às 11:30 no Sábado
  const schedules = [
    { day_of_week: 1, start_time: "19:30", end_time: "21:00" },
    { day_of_week: 2, start_time: "19:30", end_time: "21:00" },
    { day_of_week: 3, start_time: "19:30", end_time: "21:00" },
    { day_of_week: 4, start_time: "19:30", end_time: "21:00" },
    { day_of_week: 5, start_time: "19:30", end_time: "21:00" },
    { day_of_week: 6, start_time: "10:00", end_time: "11:30" },
  ];

  await supabase.from("class_schedules").delete().eq("class_id", targetClass.id);
  for (const s of schedules) {
    await supabase.from("class_schedules").insert({
      tenant_id: tenantId,
      class_id: targetClass.id,
      day_of_week: s.day_of_week,
      start_time: s.start_time,
      end_time: s.end_time,
    });
  }
  console.log(`   ✅ Turma Ativa: ${targetClass.name} (Grade: Segunda a Sábado com 1 horário por dia)`);

  // 8. Cadastrar os 10 Alunos com Graduações Específicas
  console.log("\n📌 [7/7] Cadastrando os 10 Alunos Oficiais com suas respectivas graduações...");

  const studentsList = [
    { name: "André Costa", rank: "Faixa Branca", stripes: 2, cpf: "61000000101", email: "andre.costa@aluno.distrito61.com.br", birthDate: "1998-03-12" },
    { name: "Bruno Almeida", rank: "Faixa Branca", stripes: 1, cpf: "61000000102", email: "bruno.almeida@aluno.distrito61.com.br", birthDate: "1999-07-20" },
    { name: "Carlos Mendes", rank: "Faixa Branca", stripes: 3, cpf: "61000000103", email: "carlos.mendes@aluno.distrito61.com.br", birthDate: "1995-11-05" },
    { name: "Daniel Ferreira", rank: "Faixa Azul", stripes: 1, cpf: "61000000104", email: "daniel.ferreira@aluno.distrito61.com.br", birthDate: "1996-04-18" },
    { name: "Eduardo Santos", rank: "Faixa Azul", stripes: 2, cpf: "61000000105", email: "eduardo.santos@aluno.distrito61.com.br", birthDate: "1997-09-25" },
    { name: "Felipe Oliveira", rank: "Faixa Azul", stripes: 3, cpf: "61000000106", email: "felipe.oliveira@aluno.distrito61.com.br", birthDate: "1994-01-30" },
    { name: "Gabriel Rocha", rank: "Faixa Roxa", stripes: 1, cpf: "61000000107", email: "gabriel.rocha@aluno.distrito61.com.br", birthDate: "1993-08-14" },
    { name: "Henrique Lima", rank: "Faixa Roxa", stripes: 2, cpf: "61000000108", email: "henrique.lima@aluno.distrito61.com.br", birthDate: "1992-12-03" },
    { name: "Igor Carvalho", rank: "Faixa Marrom", stripes: 1, cpf: "61000000109", email: "igor.carvalho@aluno.distrito61.com.br", birthDate: "1990-06-22" },
    { name: "João Ribeiro", rank: "Faixa Preta", stripes: 1, cpf: "61000000110", email: "joao.ribeiro@aluno.distrito61.com.br", birthDate: "1988-10-15" },
  ];

  const defaultStudentPassHash = hashPassword("aluno123");
  const createdStudents = [];

  for (let i = 0; i < studentsList.length; i++) {
    const st = studentsList[i];
    const rankId = ranksMap[st.rank] || Object.values(ranksMap)[0];

    let { data: userRecord } = await supabase
      .from("app_users")
      .select("id, email")
      .eq("tenant_id", tenantId)
      .eq("email", st.email)
      .maybeSingle();

    if (!userRecord) {
      const { data: nu, error: nuErr } = await supabase
        .from("app_users")
        .insert({
          tenant_id: tenantId,
          full_name: st.name,
          email: st.email,
          cpf: st.cpf,
          phone: `6199990${(100 + i).toString()}`,
          status: "active",
          password_hash: defaultStudentPassHash,
        })
        .select()
        .single();
      if (nuErr) {
        console.warn(`Erro ao criar usuário para ${st.name}:`, nuErr.message);
        continue;
      }
      userRecord = nu;
    }

    await supabase.from("user_roles").upsert(
      { tenant_id: tenantId, user_id: userRecord.id, role: "student" },
      { onConflict: "tenant_id, user_id, role" }
    );

    let { data: studentRecord } = await supabase
      .from("students")
      .select("id")
      .eq("tenant_id", tenantId)
      .eq("user_id", userRecord.id)
      .maybeSingle();

    if (!studentRecord) {
      const { data: ns, error: nsErr } = await supabase
        .from("students")
        .insert({
          tenant_id: tenantId,
          user_id: userRecord.id,
          birth_date: st.birthDate,
          gender: "Masculino",
          is_minor: false,
          emergency_contact: "Contato de Emergência",
          emergency_phone: "61999990000",
          medical_notes: "Apto para prática de Jiu-Jitsu e treinamentos de alta intensidade.",
          status: "active",
        })
        .select()
        .single();
      if (nsErr) {
        console.warn(`Erro ao criar aluno ${st.name}:`, nsErr.message);
        continue;
      }
      studentRecord = ns;
    }

    createdStudents.push({ ...st, studentId: studentRecord.id });

    // Registra graduação atual do aluno
    await supabase.from("student_graduations").delete().eq("student_id", studentRecord.id);
    await supabase.from("student_graduations").insert({
      tenant_id: tenantId,
      student_id: studentRecord.id,
      modality_id: modality.id,
      rank_id: rankId,
      stripes: st.stripes,
      graduation_date: "2026-01-15",
      teacher_id: teacherRecord.id,
      certificate_issued: true,
      notes: `Graduação oficial: ${st.rank} (${st.stripes}º Grau). Reconhecido pela metodologia oficial do tatame.`,
    });

    // Insere presenças recentes (últimas 2 semanas) para histórico e chamada
    const today = new Date();
    for (let dayOffset = 1; dayOffset <= 8; dayOffset++) {
      const sessionDate = new Date(today.getTime() - dayOffset * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
      await supabase.from("attendances").upsert(
        {
          tenant_id: tenantId,
          class_id: targetClass.id,
          student_id: studentRecord.id,
          session_date: sessionDate,
          status: "present",
          checked_in_at: `${sessionDate}T19:35:00Z`,
          checkin_method: "qr_code",
          teacher_notes: "Treino técnico com repetição de raspagem e passagem de guarda.",
        },
        { onConflict: "tenant_id, class_id, student_id, session_date" }
      );
    }

    console.log(`   ${(i + 1).toString().padStart(2, "0")}. ${st.name} — ${st.rank} (${st.stripes}º Grau) [${st.email}]`);
  }

  console.log("\n==============================================================================");
  console.log("🎉 PROVISIONAMENTO DA POC DISTRITO 61 CONCLUÍDO COM SUCESSO!");
  console.log("==============================================================================");
  console.log("📋 Resumo dos Acessos:");
  console.log("   • URL da Landing Page: http://localhost:3000/academia/distrito-61");
  console.log("   • URL do Painel Admin: http://localhost:3000/academia/distrito-61/admin");
  console.log("     - Login Admin: admin@distrito61.com.br / admin123 (ou FightCore@2026!)");
  console.log("     - Login Professor: professor@distrito61.com.br / professor123 (ou FightCore@2026!)");
  console.log("   • URL do Portal do Aluno: http://localhost:3000/academia/distrito-61/aluno");
  console.log("     - Login Alunos: [email cadastrado] / aluno123 (ou CPF e aluno123)");
  console.log("==============================================================================\n");
}

seedDistrito61().catch((err) => {
  console.error("❌ Erro fatal durante o provisionamento:", err);
  process.exit(1);
});
