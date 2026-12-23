import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import {
  hashPassword,
  revokeSessionToken,
  signStudentToken,
  verifyPassword,
  verifyStudentToken,
} from "@/lib/authAdmin";
import { CBJJService } from "@/core/services/cbjjService";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { checkPlanQuota } from "@/core/services/planQuotaService";
import { parseRequestBody } from "@/lib/validation";

const StudentAuthSchema = z.object({
  identifier: z.string().trim().min(1, "O CPF do aluno é obrigatório para entrar."),
  password: z.string().trim().min(1, "Senha é obrigatória para acessar o portal."),
  isRegister: z.boolean().optional(),
  fullName: z.string().optional(),
  birthDate: z.string().optional(),
  phone: z.string().optional(),
  guardianName: z.string().optional(),
  guardianPhone: z.string().optional(),
  guardianCpf: z.string().optional(),
  guardianRelationship: z.string().optional(),
});

function isSecureCookie(req: NextRequest): boolean {
  return req.nextUrl.protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const token = req.cookies.get(`fc_student_token_${slug}`)?.value;
    if (!token) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }
    const session = verifyStudentToken(token);
    if (!session || session.slug !== slug || session.role !== "student") {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }
    return NextResponse.json({
      authenticated: true,
      student: {
        id: session.studentId,
        userId: session.userId,
        fullName: session.fullName,
        slug: session.slug,
      },
    });
  } catch {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const token = req.cookies.get(`fc_student_token_${slug}`)?.value;
  revokeSessionToken(token);

  const response = NextResponse.json({ success: true });
  response.cookies.set(`fc_student_token_${slug}`, "", {
    httpOnly: true,
    secure: isSecureCookie(req),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const ip = getClientIp(req);
    const rl = checkRateLimit(`student_auth:${slug}:${ip}`, 15, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Muitas tentativas. Aguarde alguns instantes e tente novamente." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const parsed = await parseRequestBody(req, StudentAuthSchema);
    if (!parsed.success) return parsed.response;
    const {
      identifier,
      password,
      isRegister,
      fullName,
      birthDate,
      phone,
      guardianName,
      guardianPhone,
      guardianCpf,
      guardianRelationship,
    } = parsed.data;

    if (!identifier || !String(identifier).trim()) {
      return NextResponse.json({ error: "O CPF do aluno é obrigatório para entrar." }, { status: 400 });
    }

    if (!password || !String(password).trim()) {
      return NextResponse.json({ error: "Senha é obrigatória para acessar o portal." }, { status: 400 });
    }

    if (isRegister && String(password).length < 6) {
      return NextResponse.json({ error: "A senha de cadastro deve conter no mínimo 6 caracteres." }, { status: 400 });
    }

    const cleanInput = String(identifier).trim();
    const cleanCpf = cleanInput.replace(/\D/g, "");

    if (!cleanCpf || cleanCpf.length !== 11) {
      return NextResponse.json(
        { error: "Informe um CPF válido com 11 dígitos para acessar ou se cadastrar." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase
      .from("tenants")
      .select("id, slug, trade_name, status")
      .eq("slug", slug)
      .maybeSingle();

    if (!tenant) {
      return NextResponse.json({ error: "Academia não encontrada." }, { status: 404 });
    }

    if (tenant.status === "suspended" || tenant.status === "cancelled") {
      return NextResponse.json(
        { error: "O acesso ao portal desta academia está temporariamente suspenso. Procure a recepção." },
        { status: 403 }
      );
    }

    if (isRegister) {
      const quota = await checkPlanQuota(tenant.id, "students");
      if (!quota.allowed) {
        return NextResponse.json(
          { error: quota.message || "A academia atingiu o limite de alunos do plano atual." },
          { status: 403 }
        );
      }

      if (!fullName || !String(fullName).trim()) {
        return NextResponse.json({ error: "Nome completo é obrigatório para cadastro." }, { status: 400 });
      }

      if (!birthDate) {
        return NextResponse.json({ error: "Data de nascimento é obrigatória para cadastro." }, { status: 400 });
      }

      const studentAge = CBJJService.calculateCBJJAge(birthDate);
      const [bY, bM, bD] = String(birthDate).split("T")[0].split("-").map(Number);
      const now = new Date();
      let exactAge = now.getFullYear() - bY;
      if (now.getMonth() + 1 < bM || (now.getMonth() + 1 === bM && now.getDate() < bD)) {
        exactAge -= 1;
      }
      const isMinor = Number.isFinite(exactAge) ? exactAge < 18 : studentAge < 18;

      if (isMinor && (!guardianName?.trim() || !guardianPhone?.trim())) {
        return NextResponse.json(
          {
            error:
              "Para atletas menores de 18 anos, é obrigatório informar o nome e o telefone de contato do responsável legal.",
          },
          { status: 400 }
        );
      }

      const email = `aluno_${cleanCpf}@tatamer.internal`;
      const passwordHash = hashPassword(String(password));

      const { data: existingUser } = await supabase
        .from("app_users")
        .select("id, email, cpf, status")
        .eq("tenant_id", tenant.id)
        .eq("cpf", cleanCpf)
        .maybeSingle();

      if (existingUser) {
        if (existingUser.status === "pending") {
          return NextResponse.json(
            {
              pendingApproval: true,
              error: "Já existe um cadastro com este CPF aguardando aprovação da administração da academia.",
            },
            { status: 400 }
          );
        }
        return NextResponse.json(
          {
            error:
              "Já existe um aluno cadastrado com este CPF nesta academia. Cada aluno pode ter apenas um cadastro. Faça login com seu CPF e senha.",
          },
          { status: 400 }
        );
      }

      const { data: newUser, error: userError } = await supabase
        .from("app_users")
        .insert({
          tenant_id: tenant.id,
          email,
          full_name: String(fullName).trim(),
          cpf: cleanCpf,
          phone: phone || null,
          password_hash: passwordHash,
          status: "pending",
          must_change_password: false,
        })
        .select()
        .single();

      if (userError || !newUser) {
        return NextResponse.json(
          { error: "Não foi possível registrar seu cadastro. Tente novamente." },
          { status: 500 }
        );
      }

      const { error: roleErr } = await supabase.from("user_roles").insert({
        tenant_id: tenant.id,
        user_id: newUser.id,
        role: "student",
      });

      const { data: newStudent, error: studentErr } = await supabase
        .from("students")
        .insert({
          tenant_id: tenant.id,
          user_id: newUser.id,
          birth_date: birthDate,
          is_minor: isMinor,
          emergency_contact: isMinor ? guardianName?.trim() || null : null,
          emergency_phone: isMinor ? guardianPhone?.trim() || null : null,
          status: "pending",
        })
        .select()
        .single();

      if (roleErr || studentErr || !newStudent) {
        // Rollback manual compensatório
        await supabase.from("user_roles").delete().eq("user_id", newUser.id).eq("tenant_id", tenant.id);
        await supabase.from("app_users").delete().eq("id", newUser.id).eq("tenant_id", tenant.id);
        return NextResponse.json(
          { error: "Falha ao concluir matrícula. Tente novamente." },
          { status: 500 }
        );
      }

      if (isMinor && guardianName?.trim()) {
        const guardianEmail = `resp_${newStudent.id.substring(0, 8)}@tatamer.internal`;
        const { data: newGuardianUser } = await supabase
          .from("app_users")
          .insert({
            tenant_id: tenant.id,
            email: guardianEmail,
            full_name: guardianName.trim(),
            cpf: (guardianCpf || "").replace(/\D/g, "") || null,
            phone: guardianPhone || null,
            status: "active",
          })
          .select()
          .single();

        if (newGuardianUser) {
          await supabase.from("user_roles").insert({
            tenant_id: tenant.id,
            user_id: newGuardianUser.id,
            role: "guardian",
          });

          const { data: guardianRec } = await supabase
            .from("guardians")
            .insert({
              tenant_id: tenant.id,
              user_id: newGuardianUser.id,
              relationship_type: guardianRelationship || "Responsável Legal",
            })
            .select()
            .single();

          if (guardianRec) {
            await supabase.from("student_guardians").insert({
              tenant_id: tenant.id,
              student_id: newStudent.id,
              guardian_id: guardianRec.id,
              can_pickup: true,
              financial_responsible: true,
            });
          }
        }
      }

      return NextResponse.json({
        success: true,
        pendingApproval: true,
        message:
          "Cadastro realizado com sucesso! Sua solicitação foi enviada para a administração da academia e está aguardando aprovação.",
        student: {
          id: newStudent.id,
          userId: newUser.id,
          fullName: newUser.full_name,
          email: newUser.email,
          cpf: newUser.cpf,
          birthDate: newStudent.birth_date,
          status: "pending",
        },
      });
    }

    // Login estrito por CPF + senha validada
    const { data: user } = await supabase
      .from("app_users")
      .select(
        `
        id,
        email,
        full_name,
        cpf,
        status,
        password_hash,
        must_change_password,
        students!inner(id, birth_date, status, photo_url)
      `
      )
      .eq("tenant_id", tenant.id)
      .eq("cpf", cleanCpf)
      .maybeSingle();

    if (!user || !user.students?.[0]) {
      return NextResponse.json(
        { error: "Nenhum aluno encontrado com este CPF nesta academia." },
        { status: 404 }
      );
    }

    if (!user.password_hash) {
      return NextResponse.json(
        {
          error:
            "Sua conta ainda não possui senha configurada. Solicite uma senha provisória à recepção da academia.",
        },
        { status: 403 }
      );
    }

    const isValid = verifyPassword(String(password), user.password_hash);
    if (!isValid) {
      return NextResponse.json(
        { error: "Senha incorreta. Verifique sua senha ou clique em 'Esqueceu sua senha?'." },
        { status: 401 }
      );
    }

    const studentRecord = (user as any).students[0];

    if (studentRecord.status === "pending" || user.status === "pending") {
      return NextResponse.json(
        {
          pendingApproval: true,
          error:
            "Seu cadastro foi realizado com sucesso, mas ainda está aguardando aprovação da administração da academia.",
        },
        { status: 403 }
      );
    }

    if (studentRecord.status === "rejected" || user.status === "rejected") {
      return NextResponse.json(
        {
          error:
            "Sua solicitação de matrícula foi recusada pela administração da academia. Entre em contato com a recepção.",
        },
        { status: 403 }
      );
    }

    if (studentRecord.status !== "active" || user.status !== "active") {
      return NextResponse.json(
        {
          error:
            "Sua matrícula está inativa ou suspensa nesta academia. Entre em contato com a administração.",
        },
        { status: 403 }
      );
    }

    const mustChangePassword = Boolean(user.must_change_password);
    const studentPayload = {
      id: studentRecord.id,
      userId: user.id,
      fullName: user.full_name,
      email: user.email,
      cpf: user.cpf,
      birthDate: studentRecord.birth_date,
      photoUrl: studentRecord.photo_url || null,
    };

    const token = signStudentToken({
      studentId: studentRecord.id,
      userId: user.id,
      tenantId: tenant.id,
      slug,
      fullName: user.full_name,
      role: "student",
    });

    const response = NextResponse.json({
      success: true,
      mustChangePassword,
      student: studentPayload,
    });

    response.cookies.set(`fc_student_token_${slug}`, token, {
      httpOnly: true,
      secure: isSecureCookie(req),
      sameSite: "lax",
      path: "/",
      maxAge: 86400,
    });

    return response;
  } catch (err: unknown) {
    console.error("[student-portal/auth] Erro:", err);
    return NextResponse.json(
      { error: "Não foi possível validar suas credenciais no momento. Tente novamente." },
      { status: 500 }
    );
  }
}
