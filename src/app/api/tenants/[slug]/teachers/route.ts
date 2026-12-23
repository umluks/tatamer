import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { TeacherService } from "@/core/services/teacherService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkFinancialAccess } from "@/lib/rbac";
import { EmailService } from "@/core/services/emailService";
import { parseRequestBody } from "@/lib/validation";

const CreateTeacherSchema = z.object({
  fullName: z.string().trim().min(2, "Nome do professor é obrigatório"),
  email: z.string().trim().email("E-mail inválido"),
  phone: z.string().optional(),
  cpf: z.string().optional(),
  biography: z.string().optional(),
  federationRegistry: z.string().optional(),
  password: z.string().min(6).optional(),
  sendWelcomeEmail: z.boolean().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();

    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const teachers = await TeacherService.listTeachers(tenant.id);
    return NextResponse.json({ success: true, teachers });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    // Apenas Administradores ou Super Admin podem cadastrar novos professores
    const access = checkFinancialAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json(
        { success: false, error: access.error || "Acesso restrito. Professores não possuem permissão para cadastrar outros docentes." },
        { status: 403 }
      );
    }

    const parsed = await parseRequestBody(request, CreateTeacherSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id, trade_name, slug").eq("slug", slug).single();

    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const teacher = await TeacherService.createTeacher({
      tenantId: tenant.id,
      fullName: body.fullName,
      email: body.email,
      phone: body.phone,
      cpf: body.cpf,
      biography: body.biography,
      federationRegistry: body.federationRegistry,
      password: body.password,
    });

    // Envio do e-mail de boas-vindas com credenciais do perfil docente
    if (body.sendWelcomeEmail !== false) {
      try {
        await EmailService.sendTeacherWelcomeCredentialsEmail({
          teacherName: body.fullName,
          teacherEmail: body.email,
          teacherCpf: body.cpf,
          academyName: tenant.trade_name || slug,
          slug: tenant.slug,
          defaultPassword: teacher.temporaryPassword || "Tatame@123",
          tenantId: tenant.id,
        });
      } catch (emailErr) {
        console.warn("[Teacher Welcome Email] Erro ao enviar:", emailErr);
      }
    }

    return NextResponse.json({
      success: true,
      message: `Professor cadastrado com sucesso! Credenciais de acesso enviadas para ${body.email}.`,
      teacher,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
