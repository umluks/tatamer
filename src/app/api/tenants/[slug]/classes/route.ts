import { NextResponse } from "next/server";
import { ClassService } from "@/core/services/classService";
import { createAdminClient } from "@/lib/supabase/server";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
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
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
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
