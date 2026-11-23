import { NextResponse } from "next/server";
import { StudentService } from "@/core/services/studentService";
import { createAdminClient } from "@/lib/supabase/server";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || undefined;
    const status = searchParams.get("status") || undefined;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase
      .from("tenants")
      .select("id")
      .eq("slug", slug)
      .single();

    if (!tenant) {
      return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
    }

    const students = await StudentService.listStudents(tenant.id, search, status);
    return NextResponse.json({ success: true, students });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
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
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
