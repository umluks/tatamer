import { NextRequest, NextResponse } from "next/server";
import { TeacherService } from "@/core/services/teacherService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkFinancialAccess, checkTenantAccess } from "@/lib/rbac";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await params;
    const access = checkTenantAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 403 });
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const { data: teacher, error } = await supabase
      .from("teachers")
      .select(`
        id, user_id, biography, federation_registry, photo_url, is_active, created_at,
        app_users!inner(id, full_name, email, phone, cpf, status, avatar_url),
        classes(id, name, age_group, modalities(name))
      `)
      .eq("tenant_id", tenant.id)
      .eq("id", id)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!teacher) return NextResponse.json({ success: false, error: "Professor não encontrado." }, { status: 404 });

    return NextResponse.json({ success: true, teacher });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await params;
    const access = checkFinancialAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 403 });
    }

    const body = await request.json();
    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const teacher = await TeacherService.updateTeacher(tenant.id, id, {
      fullName: body.fullName,
      email: body.email,
      phone: body.phone,
      cpf: body.cpf,
      biography: body.biography,
      federationRegistry: body.federationRegistry,
      isActive: body.isActive,
      password: body.password,
    });

    return NextResponse.json({
      success: true,
      message: "Dados do professor atualizados com sucesso!",
      teacher,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await params;
    const access = checkFinancialAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 403 });
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    await TeacherService.deleteTeacher(tenant.id, id);

    return NextResponse.json({
      success: true,
      message: "Professor excluído com sucesso.",
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
