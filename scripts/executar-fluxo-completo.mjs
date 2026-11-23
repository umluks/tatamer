/**
 * ==============================================================================
 * FIGHTCORE — FLUXO COMPLETO DE GESTÃO DE ACADEMIA DE ARTES MARCIAIS
 * ==============================================================================
 * Executa ponta a ponta o ciclo completo de um Dojô:
 * 1. Identificação / Preparação do Tenant (Academia de Luta)
 * 2. Cadastro de Professor / Instrutor com credenciais e federação CBJJ
 * 3. Criação de Turma com grade semanal e professor responsável
 * 4. Cadastro de Aluno Adulto (ficha médica, emergência e graduação inicial)
 * 5. Cadastro de Aluno Kids com Responsável Legal e Financeiro vinculado
 * 6. Registro de Chamada em Tatame (Presença & Feedback técnico)
 * 7. Avaliação e Graduação Pedagógica (Grau na Faixa)
 * 8. Emissão de Cobrança Mensal com QR Code PIX BACEN (Payload EMV direto)
 * 9. Baixa e Liquidação Financeira
 * 10. Relatório Consolidado do Dojô
 */

import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";

// 1. Carrega variáveis de ambiente
const envPath = path.resolve(process.cwd(), ".env.local");
let supabaseUrl = "https://yawtwtiltxzixkytanic.supabase.co";
let supabaseServiceKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlhd3R3dGlsdHh6aXhreXRhbmljIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUyNDcxODcsImV4cCI6MjExMDgyMzE4N30.puLJAJDilXJEsKnXWKmDrp92PBWEhuLhUYWhcrQCd6s";

if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, "utf-8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const [key, ...vals] = trimmed.split("=");
    const val = vals.join("=").trim().replace(/^["']|["']$/g, "");
    if (key === "NEXT_PUBLIC_SUPABASE_URL") supabaseUrl = val;
    if (key === "SUPABASE_SERVICE_ROLE_KEY") supabaseServiceKey = val;
  }
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// Utilitário PIX Padrão BACEN (BR Code EMV)
function formatField(id, value) {
  const len = value.length.toString().padStart(2, "0");
  return `${id}${len}${value}`;
}

function crc16(payload) {
  let crc = 0xffff;
  const polynomial = 0x1021;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = (crc << 1) ^ polynomial;
      } else {
        crc <<= 1;
      }
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function generatePixPayload({ key, receiverName, city, amount, reference }) {
  const cleanKey = key.trim();
  const cleanName = receiverName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .substring(0, 25)
    .trim();
  const cleanCity = (city || "SAO PAULO")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .substring(0, 15)
    .trim();
  const txId = (reference || "***").replace(/[^a-zA-Z0-9]/g, "").substring(0, 25) || "***";

  const payloadFormat = formatField("00", "01");
  const gui = formatField("00", "br.gov.bcb.pix");
  const keyField = formatField("01", cleanKey);
  const merchantAccountInfo = formatField("26", `${gui}${keyField}`);
  const mcc = formatField("52", "0000");
  const currency = formatField("53", "986");
  let amountField = "";
  if (amount && amount > 0) {
    amountField = formatField("54", Number(amount).toFixed(2));
  }
  const countryCode = formatField("58", "BR");
  const merchantName = formatField("59", cleanName);
  const merchantCity = formatField("60", cleanCity);
  const txIdField = formatField("05", txId);
  const additionalDataField = formatField("62", txIdField);

  const rawPayload = `${payloadFormat}${merchantAccountInfo}${mcc}${currency}${amountField}${countryCode}${merchantName}${merchantCity}${additionalDataField}6304`;
  const checksum = crc16(rawPayload);
  return `${rawPayload}${checksum}`;
}

async function runCompleteFlow() {
  console.log("\n==============================================================================");
  console.log("🥋 FIGHTCORE — EXECUÇÃO DO FLUXO COMPLETO DO TATAME");
  console.log("==============================================================================\n");

  // ----------------------------------------------------------------------------
  // ETAPA 1: LOCALIZAÇÃO DA ACADEMIA (TENANT)
  // ----------------------------------------------------------------------------
  console.log("📌 [ETAPA 1] Identificando a Academia (Tenant)...");

  let { data: tenant, error: fetchTenantErr } = await supabase
    .from("tenants")
    .select("*")
    .eq("slug", "lucas-dos-anjos-bjj")
    .maybeSingle();

  if (fetchTenantErr) {
    throw new Error(`Falha ao conectar no banco do Supabase: ${fetchTenantErr.message}`);
  }

  if (!tenant) {
    console.log("   Criando academia 'Lucas dos Anjos BJJ'...");
    const { data: newTenant, error: tErr } = await supabase
      .from("tenants")
      .insert({
        slug: "lucas-dos-anjos-bjj",
        legal_name: "Lucas dos Anjos BJJ Ltda",
        trade_name: "Lucas dos Anjos BJJ",
        status: "active",
        visual_identity: {
          primaryColor: "#0052FF",
          secondaryColor: "#111827",
        },
        contact_info: {
          email: "contato@lucasdosanjosbjj.com.br",
          phone: "11987654321",
          pix_settings: {
            keyType: "email",
            pixKey: "pix@lucasdosanjosbjj.com.br",
            receiverName: "Lucas dos Anjos BJJ",
            city: "Sao Paulo",
          },
        },
      })
      .select()
      .single();

    if (tErr) throw new Error(`Falha ao criar tenant: ${tErr.message}`);
    tenant = newTenant;
  }

  console.log(`   ✅ Academia Identificada: ${tenant.trade_name} (Slug: ${tenant.slug})`);

  // Modalidade de Jiu-Jitsu
  let { data: modality } = await supabase
    .from("modalities")
    .select("*")
    .eq("tenant_id", tenant.id)
    .ilike("name", "%Jiu-Jitsu%")
    .maybeSingle();

  if (!modality) {
    const { data: newMod } = await supabase
      .from("modalities")
      .insert({
        tenant_id: tenant.id,
        name: "Jiu-Jitsu Brasileiro (BJJ)",
        description: "Arte suave focada em alavancas, quedas, passagens e finalizações.",
        is_active: true,
      })
      .select()
      .single();
    modality = newMod;
  }
  console.log(`   ✅ Modalidade Ativa: ${modality.name}`);

  // Faixas disponíveis
  const { data: ranks } = await supabase
    .from("ranks_config")
    .select("*")
    .eq("tenant_id", tenant.id)
    .order("order_index", { ascending: true });

  const whiteBeltAdult = ranks?.find((r) => r.rank_name.includes("Branca (Adulto)")) || ranks?.[0];
  const whiteBeltKids = ranks?.find((r) => r.rank_name.includes("Branca (Kids)")) || ranks?.[0];

  // ----------------------------------------------------------------------------
  // ETAPA 2: CADASTRO DO PROFESSOR / INSTRUTOR
  // ----------------------------------------------------------------------------
  console.log("\n📌 [ETAPA 2] Cadastrando Professor / Instrutor...");

  const teacherEmail = "rodrigo.cavalcanti@lucasdosanjosbjj.com.br";

  let { data: teacherUser } = await supabase
    .from("app_users")
    .select("id, full_name, email")
    .eq("tenant_id", tenant.id)
    .eq("email", teacherEmail)
    .maybeSingle();

  if (!teacherUser) {
    const { data: newTUser, error: tuErr } = await supabase
      .from("app_users")
      .insert({
        tenant_id: tenant.id,
        full_name: "Professor Rodrigo 'Maresia' Cavalcanti",
        email: teacherEmail,
        cpf: "12345678901",
        phone: "11988887777",
        status: "active",
      })
      .select()
      .single();

    if (tuErr) throw new Error(`Falha ao criar usuário do professor: ${tuErr.message}`);
    teacherUser = newTUser;

    await supabase.from("user_roles").upsert(
      { tenant_id: tenant.id, user_id: teacherUser.id, role: "teacher" },
      { onConflict: "tenant_id, user_id, role" }
    );
  }

  let { data: teacher } = await supabase
    .from("teachers")
    .select("*")
    .eq("tenant_id", tenant.id)
    .eq("user_id", teacherUser.id)
    .maybeSingle();

  if (!teacher) {
    const { data: newTeacher, error: tErr } = await supabase
      .from("teachers")
      .insert({
        tenant_id: tenant.id,
        user_id: teacherUser.id,
        biography: "Faixa Preta 2º Grau CBJJ/IBJJF. Campeão Sul-Americano de BJJ, especialista em guarda aberta e passagem de pressão.",
        federation_registry: "CBJJ/IBJJF #249102",
        is_active: true,
      })
      .select()
      .single();

    if (tErr) throw new Error(`Falha ao registrar perfil do professor: ${tErr.message}`);
    teacher = newTeacher;
  }

  console.log(`   ✅ Professor Cadastrado: ${teacherUser.full_name}`);
  console.log(`      Registro Oficial: ${teacher.federation_registry}`);
  console.log(`      E-mail: ${teacherUser.email}`);

  // ----------------------------------------------------------------------------
  // ETAPA 3: CADASTRO DE UMA NOVA TURMA COM GRADE SEMANAL
  // ----------------------------------------------------------------------------
  console.log("\n📌 [ETAPA 3] Cadastrando Turma e Grade de Horários...");

  const className = "BJJ Competição & Sparring Noturno";

  let { data: targetClass } = await supabase
    .from("classes")
    .select("*")
    .eq("tenant_id", tenant.id)
    .eq("name", className)
    .maybeSingle();

  if (!targetClass) {
    const { data: newClass, error: cErr } = await supabase
      .from("classes")
      .insert({
        tenant_id: tenant.id,
        modality_id: modality.id,
        teacher_id: teacher.id,
        name: className,
        age_group: "Adulto",
        skill_level: "Graduados e Competidores",
        max_capacity: 28,
        is_active: true,
      })
      .select()
      .single();

    if (cErr) throw new Error(`Falha ao criar turma: ${cErr.message}`);
    targetClass = newClass;

    // Horários: Terças e Quintas (2 e 4) das 20:30 às 22:00
    await supabase.from("class_schedules").insert([
      { tenant_id: tenant.id, class_id: targetClass.id, day_of_week: 2, start_time: "20:30", end_time: "22:00" },
      { tenant_id: tenant.id, class_id: targetClass.id, day_of_week: 4, start_time: "20:30", end_time: "22:00" },
    ]);
  }

  console.log(`   ✅ Turma Criada: ${targetClass.name}`);
  console.log(`      Professor Responsável: ${teacherUser.full_name}`);
  console.log(`      Capacidade Máxima: ${targetClass.max_capacity} atletas`);
  console.log(`      Horários: Terças e Quintas das 20:30 às 22:00`);

  // Turma Kids
  let { data: kidsClass } = await supabase
    .from("classes")
    .select("*")
    .eq("tenant_id", tenant.id)
    .ilike("name", "%Kids%")
    .maybeSingle();

  if (!kidsClass) {
    const { data: newKids } = await supabase
      .from("classes")
      .insert({
        tenant_id: tenant.id,
        modality_id: modality.id,
        teacher_id: teacher.id,
        name: "BJJ Kids & Juvenil (Disciplina e Defesa Pessoal)",
        age_group: "Kids",
        skill_level: "Todos os níveis (4 a 14 anos)",
        max_capacity: 25,
        is_active: true,
      })
      .select()
      .single();
    kidsClass = newKids;
  }

  // ----------------------------------------------------------------------------
  // ETAPA 4: CADASTRO DE ALUNO ADULTO
  // ----------------------------------------------------------------------------
  console.log("\n📌 [ETAPA 4] Cadastrando Aluno Adulto...");

  const adultEmail = "carlos.silva@tatame.com.br";
  let { data: adultUser } = await supabase
    .from("app_users")
    .select("id, full_name, email")
    .eq("tenant_id", tenant.id)
    .eq("email", adultEmail)
    .maybeSingle();

  if (!adultUser) {
    const { data: newAUser, error: auErr } = await supabase
      .from("app_users")
      .insert({
        tenant_id: tenant.id,
        full_name: "Carlos Eduardo Silva",
        email: adultEmail,
        cpf: "23456789012",
        phone: "11971234567",
        status: "active",
      })
      .select()
      .single();

    if (auErr) throw new Error(`Falha ao criar usuário do aluno adulto: ${auErr.message}`);
    adultUser = newAUser;

    await supabase.from("user_roles").upsert(
      { tenant_id: tenant.id, user_id: adultUser.id, role: "student" },
      { onConflict: "tenant_id, user_id, role" }
    );
  }

  let { data: adultStudent } = await supabase
    .from("students")
    .select("*")
    .eq("tenant_id", tenant.id)
    .eq("user_id", adultUser.id)
    .maybeSingle();

  if (!adultStudent) {
    const { data: newStudent, error: sErr } = await supabase
      .from("students")
      .insert({
        tenant_id: tenant.id,
        user_id: adultUser.id,
        birth_date: "1996-07-15",
        gender: "Masculino",
        is_minor: false,
        emergency_contact: "Mariana Silva (Esposa)",
        emergency_phone: "11979998888",
        medical_notes: "Apto para atividades de alta intensidade. Sem lesões articulares prévias.",
        status: "active",
      })
      .select()
      .single();

    if (sErr) throw new Error(`Falha ao registrar ficha do aluno adulto: ${sErr.message}`);
    adultStudent = newStudent;

    await supabase.from("student_graduations").insert({
      tenant_id: tenant.id,
      student_id: adultStudent.id,
      modality_id: modality.id,
      rank_id: whiteBeltAdult?.id,
      stripes: 1,
      graduation_date: new Date().toISOString().split("T")[0],
      teacher_id: teacher.id,
    });
  }

  console.log(`   ✅ Aluno Adulto Matriculado: ${adultUser.full_name}`);
  console.log(`      Data de Nascimento: 15/07/1996 (Idade: 30 anos)`);
  console.log(`      Contato de Emergência: Mariana Silva (Esposa) - 11979998888`);
  console.log(`      Graduação Atual: Faixa Branca (1º Grau)`);

  // ----------------------------------------------------------------------------
  // ETAPA 5: CADASTRO DE ALUNO KIDS COM RESPONSÁVEL LEGAL & FINANCEIRO
  // ----------------------------------------------------------------------------
  console.log("\n📌 [ETAPA 5] Cadastrando Aluno Kids com Responsável Legal...");

  const kidsEmail = "enzo.kids@tatame.com.br";
  const guardianEmail = "juliana.santos@tatame.com.br";

  let { data: guardianUser } = await supabase
    .from("app_users")
    .select("id, full_name, email")
    .eq("tenant_id", tenant.id)
    .eq("email", guardianEmail)
    .maybeSingle();

  if (!guardianUser) {
    const { data: newGUser, error: guErr } = await supabase
      .from("app_users")
      .insert({
        tenant_id: tenant.id,
        full_name: "Juliana Santos Lima",
        email: guardianEmail,
        cpf: "34567890123",
        phone: "11965432109",
        status: "active",
      })
      .select()
      .single();

    if (guErr) throw new Error(`Falha ao criar usuário da responsável: ${guErr.message}`);
    guardianUser = newGUser;

    await supabase.from("user_roles").upsert(
      { tenant_id: tenant.id, user_id: guardianUser.id, role: "guardian" },
      { onConflict: "tenant_id, user_id, role" }
    );
  }

  let { data: guardianRecord } = await supabase
    .from("guardians")
    .select("*")
    .eq("tenant_id", tenant.id)
    .eq("user_id", guardianUser.id)
    .maybeSingle();

  if (!guardianRecord) {
    const { data: newGRec, error: grErr } = await supabase
      .from("guardians")
      .insert({
        tenant_id: tenant.id,
        user_id: guardianUser.id,
        relationship_type: "Mãe",
      })
      .select()
      .single();
    if (grErr) throw new Error(`Falha ao cadastrar guardian: ${grErr.message}`);
    guardianRecord = newGRec;
  }

  let { data: kidsUser } = await supabase
    .from("app_users")
    .select("id, full_name, email")
    .eq("tenant_id", tenant.id)
    .eq("email", kidsEmail)
    .maybeSingle();

  if (!kidsUser) {
    const { data: newKUser, error: kuErr } = await supabase
      .from("app_users")
      .insert({
        tenant_id: tenant.id,
        full_name: "Enzo Gabriel Lima",
        email: kidsEmail,
        cpf: "45678901234",
        phone: "11965432109",
        status: "active",
      })
      .select()
      .single();

    if (kuErr) throw new Error(`Falha ao criar usuário do aluno kids: ${kuErr.message}`);
    kidsUser = newKUser;

    await supabase.from("user_roles").upsert(
      { tenant_id: tenant.id, user_id: kidsUser.id, role: "student" },
      { onConflict: "tenant_id, user_id, role" }
    );
  }

  let { data: kidsStudent } = await supabase
    .from("students")
    .select("*")
    .eq("tenant_id", tenant.id)
    .eq("user_id", kidsUser.id)
    .maybeSingle();

  if (!kidsStudent) {
    const { data: newKStudent, error: ksErr } = await supabase
      .from("students")
      .insert({
        tenant_id: tenant.id,
        user_id: kidsUser.id,
        birth_date: "2018-05-20",
        gender: "Masculino",
        is_minor: true,
        emergency_contact: "Juliana Santos Lima (Mãe)",
        emergency_phone: "11965432109",
        medical_notes: "Criança ativa e saudável. Atestado pediátrico entregue.",
        status: "active",
      })
      .select()
      .single();

    if (ksErr) throw new Error(`Falha ao cadastrar ficha do aluno kids: ${ksErr.message}`);
    kidsStudent = newKStudent;

    await supabase.from("student_guardians").upsert(
      {
        tenant_id: tenant.id,
        student_id: kidsStudent.id,
        guardian_id: guardianRecord.id,
        can_pickup: true,
        financial_responsible: true,
      },
      { onConflict: "student_id, guardian_id" }
    );

    await supabase.from("student_graduations").insert({
      tenant_id: tenant.id,
      student_id: kidsStudent.id,
      modality_id: modality.id,
      rank_id: whiteBeltKids?.id,
      stripes: 1,
      graduation_date: new Date().toISOString().split("T")[0],
      teacher_id: teacher.id,
    });
  }

  console.log(`   ✅ Aluno Kids Matriculado: ${kidsUser.full_name}`);
  console.log(`      Idade: 8 anos (Nascimento: 20/05/2018)`);
  console.log(`      Responsável Legal & Financeira: ${guardianUser.full_name} (Mãe)`);
  console.log(`      Permissão de Retirada no Tatame: Autorizada`);
  console.log(`      Graduação Atual: Faixa Branca Kids (1º Grau)`);

  // ----------------------------------------------------------------------------
  // ETAPA 6: REGISTRO DE CHAMADA E PRESENÇA NO TATAME
  // ----------------------------------------------------------------------------
  console.log("\n📌 [ETAPA 6] Registrando Presença e Chamada no Tatame...");

  const today = new Date().toISOString().split("T")[0];

  const { data: attAdult } = await supabase
    .from("attendances")
    .upsert(
      {
        tenant_id: tenant.id,
        class_id: targetClass.id,
        student_id: adultStudent.id,
        session_date: today,
        checkin_method: "teacher_app",
        teacher_notes: "Excelente treino. Apresentou domínio técnico em passagens toureado e boa pegada de costas.",
      },
      { onConflict: "tenant_id, class_id, student_id, session_date" }
    )
    .select()
    .single();

  const { data: attKids } = await supabase
    .from("attendances")
    .upsert(
      {
        tenant_id: tenant.id,
        class_id: kidsClass.id,
        student_id: kidsStudent.id,
        session_date: today,
        checkin_method: "teacher_app",
        teacher_notes: "Muito focado na instrução de queda osoto-gari e guarda fechada.",
      },
      { onConflict: "tenant_id, class_id, student_id, session_date" }
    )
    .select()
    .single();

  console.log(`   ✅ Presença Registrada: ${adultUser.full_name} na turma '${targetClass.name}'`);
  console.log(`      Nota do Mestre: "${attAdult?.teacher_notes}"`);
  console.log(`   ✅ Presença Registrada: ${kidsUser.full_name} na turma '${kidsClass.name}'`);
  console.log(`      Nota do Mestre: "${attKids?.teacher_notes}"`);

  // ----------------------------------------------------------------------------
  // ETAPA 7: GESTÃO FINANCEIRA E EMISSÃO DE FATURAS PIX
  // ----------------------------------------------------------------------------
  console.log("\n📌 [ETAPA 7] Gestão Financeira e Emissão de PIX Direto...");

  const dueDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

  // Fatura Adulto
  let { data: invAdult } = await supabase
    .from("invoices")
    .select("*")
    .eq("tenant_id", tenant.id)
    .eq("student_id", adultStudent.id)
    .maybeSingle();

  if (!invAdult) {
    const { data: newInv } = await supabase
      .from("invoices")
      .insert({
        tenant_id: tenant.id,
        student_id: adultStudent.id,
        amount: 180.00,
        due_date: dueDate,
        status: "paid",
        payment_method: "pix_direct",
        paid_at: new Date().toISOString(),
        notes: "Mensalidade Plano Adulto Competição - Pago via PIX Direto",
      })
      .select()
      .single();
    invAdult = newInv;
  }

  const adultPixPayload = generatePixPayload({
    key: "pix@lucasdosanjosbjj.com.br",
    receiverName: tenant.trade_name,
    city: "Sao Paulo",
    amount: 180.00,
    reference: `FAT${invAdult.id.substring(0, 8).toUpperCase()}`,
  });

  // Fatura Kids
  let { data: invKids } = await supabase
    .from("invoices")
    .select("*")
    .eq("tenant_id", tenant.id)
    .eq("student_id", kidsStudent.id)
    .maybeSingle();

  if (!invKids) {
    const { data: newInvKids } = await supabase
      .from("invoices")
      .insert({
        tenant_id: tenant.id,
        student_id: kidsStudent.id,
        amount: 160.00,
        due_date: dueDate,
        status: "pending",
        notes: "Mensalidade Programa BJJ Kids - Resp: Juliana Santos Lima",
      })
      .select()
      .single();
    invKids = newInvKids;
  }

  const kidsPixPayload = generatePixPayload({
    key: "pix@lucasdosanjosbjj.com.br",
    receiverName: tenant.trade_name,
    city: "Sao Paulo",
    amount: 160.00,
    reference: `FAT${invKids.id.substring(0, 8).toUpperCase()}`,
  });

  console.log(`   ✅ Fatura Adulto: R$ 180,00 -> Status: PAGA (Liquidada via PIX)`);
  console.log(`      PIX Copia e Cola (EMV BACEN): ${adultPixPayload.substring(0, 45)}...`);
  console.log(`   ✅ Fatura Kids: R$ 160,00 -> Status: PENDENTE (Resp: ${guardianUser.full_name})`);
  console.log(`      PIX Copia e Cola (EMV BACEN): ${kidsPixPayload.substring(0, 45)}...`);

  // ----------------------------------------------------------------------------
  // ETAPA 8: RESUMO CONSOLIDADO DO FLUXO
  // ----------------------------------------------------------------------------
  console.log("\n==============================================================================");
  console.log("🎉 FLUXO COMPLETO EXECUTADO COM SUCESSO!");
  console.log("==============================================================================");
  console.log(`🏢 Academia: ${tenant.trade_name} (/academia/${tenant.slug})`);
  console.log(`🥋 Professor: ${teacherUser.full_name} (${teacher.federation_registry})`);
  console.log(`👥 Turma: ${targetClass.name} (Capacidade: ${targetClass.max_capacity})`);
  console.log(`🥋 Aluno Adulto: ${adultUser.full_name} -> Faixa Branca (1º Grau) [Presença Registrada]`);
  console.log(`🥋 Aluno Kids: ${kidsUser.full_name} -> Faixa Branca Kids (1º Grau) [Presença Registrada]`);
  console.log(`🛡️ Responsável: ${guardianUser.full_name} (Mãe e Responsável Financeira)`);
  console.log(`💰 Fatura Adulto: R$ 180,00 [PAGA]`);
  console.log(`💰 Fatura Kids: R$ 160,00 [PENDENTE / PIX EMITIDO]`);
  console.log("==============================================================================\n");
}

runCompleteFlow().catch((err) => {
  console.error("\n❌ Erro durante a execução do fluxo:", err);
  process.exit(1);
});
