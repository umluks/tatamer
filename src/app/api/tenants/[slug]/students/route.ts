import { NextRequest, NextResponse } from "next/server";
import { StudentService, StudentSortOption } from "@/core/services/studentService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkTenantAccess } from "@/lib/rbac";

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

    const body = await request.json();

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
      email: body.email,
      cpf: body.cpf,
      phone: body.phone,
      birthDate: body.birthDate,
      gender: body.gender,
      isMinor: body.isMinor || false,
      emergencyContact: body.emergencyContact,
      emergencyPhone: body.emergencyPhone,
      medicalNotes: body.medicalNotes,
      photoUrl: body.photoUrl,
      initialModalityId: body.initialModalityId,
      initialRankId: body.initialRankId,
      initialStripes: body.initialStripes,
      guardian: body.guardian,
    });

    return NextResponse.json({ success: true, student });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
