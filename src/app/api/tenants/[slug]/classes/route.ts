import { NextRequest, NextResponse } from "next/server";
import { ClassService } from "@/core/services/classService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkFinancialAccess, checkTenantReadAccess } from "@/lib/rbac";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const access = checkTenantReadAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 401 });
    }
    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();

    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const classes = await ClassService.listClasses(tenant.id);
    return NextResponse.json({ success: true, classes });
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
    const access = checkFinancialAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 403 });
    }
    const body = await request.json();

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();

    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const newClass = await ClassService.createClass({
      tenantId: tenant.id,
      modalityId: body.modalityId,
      teacherId: body.teacherId,
      name: body.name,
      ageGroup: body.ageGroup || "Adulto",
      skillLevel: body.skillLevel || "Todos os níveis",
      maxCapacity: body.maxCapacity ? parseInt(body.maxCapacity) : 30,
      schedules: body.schedules || [],
    });

    return NextResponse.json({ success: true, class: newClass });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
