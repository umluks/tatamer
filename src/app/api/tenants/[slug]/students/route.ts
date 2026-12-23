import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { StudentService, StudentSortOption } from "@/core/services/studentService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkTenantAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const CreateStudentSchema = z.object({
  fullName: z.string().trim().min(2, "Nome completo é obrigatório"),
  email: z.string().trim().email("E-mail inválido").optional().or(z.literal("")),
  cpf: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  birthDate: z.string().min(4, "Data de nascimento é obrigatória"),
  gender: z.string().optional().nullable(),
  isMinor: z.boolean().optional().default(false),
  emergencyContact: z.string().optional().nullable(),
  emergencyPhone: z.string().optional().nullable(),
  medicalNotes: z.string().optional().nullable(),
  photoUrl: z.string().optional().nullable(),
  initialModalityId: z.string().optional().nullable(),
  initialRankId: z.string().optional().nullable(),
  initialStripes: z.coerce.number().int().min(0).max(10).optional(),
  guardian: z
    .object({
      fullName: z.string().trim().min(2),
      email: z.string().trim().email(),
      cpf: z.string().min(5),
      phone: z.string().min(6),
      relationshipType: z.string().default("pai/mãe"),
      financialResponsible: z.boolean().default(true),
    })
    .optional()
    .nullable(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const access = checkTenantAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || undefined;
    const status = searchParams.get("status") || undefined;
    const sortBy = (searchParams.get("sortBy") as StudentSortOption) || "name_asc";

    const supabase = createAdminClient();
    const { data: tenant } = await supabase
      .from("tenants")
      .select("id")
      .eq("slug", slug)
      .single();

    if (!tenant) {
      return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
    }

    const students = await StudentService.listStudents(tenant.id, search, status, sortBy);
    return NextResponse.json({ success: true, students });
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
    const access = checkTenantAccess(request, slug);
    if (!access.allowed || access.role === "teacher") {
      return NextResponse.json(
        { success: false, error: "Acesso restrito a administradores da academia." },
        { status: 403 }
      );
    }

    const parsed = await parseRequestBody(request, CreateStudentSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase
      .from("tenants")
      .select("id")
      .eq("slug", slug)
      .single();

    if (!tenant) {
      return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
    }

    const student = await StudentService.createStudent({
      tenantId: tenant.id,
      fullName: body.fullName,
      email: body.email || "",
      cpf: body.cpf || undefined,
      phone: body.phone || undefined,
      birthDate: body.birthDate,
      gender: body.gender || undefined,
      isMinor: body.isMinor || false,
      emergencyContact: body.emergencyContact || undefined,
      emergencyPhone: body.emergencyPhone || undefined,
      medicalNotes: body.medicalNotes || undefined,
      photoUrl: body.photoUrl || undefined,
      initialModalityId: body.initialModalityId || undefined,
      initialRankId: body.initialRankId || undefined,
      initialStripes: body.initialStripes,
      guardian: body.guardian || undefined,
    });

    return NextResponse.json({ success: true, student });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
