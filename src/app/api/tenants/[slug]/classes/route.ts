import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ClassService } from "@/core/services/classService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkFinancialAccess, checkTenantReadAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const CreateClassSchema = z.object({
  modalityId: z.string().uuid("modalityId inválido"),
  teacherId: z.string().uuid().optional().nullable(),
  name: z.string().trim().min(2, "Nome da turma é obrigatório"),
  ageGroup: z.string().default("Adulto"),
  skillLevel: z.string().default("Todos os níveis"),
  maxCapacity: z.coerce.number().int().min(1).max(500).default(30),
  schedules: z
    .array(
      z.object({
        dayOfWeek: z.coerce.number().int().min(0).max(6),
        startTime: z.string().min(4),
        endTime: z.string().min(4),
      })
    )
    .default([]),
});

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
    const parsed = await parseRequestBody(request, CreateClassSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();

    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const newClass = await ClassService.createClass({
      tenantId: tenant.id,
      modalityId: body.modalityId,
      teacherId: body.teacherId || undefined,
      name: body.name,
      ageGroup: body.ageGroup,
      skillLevel: body.skillLevel,
      maxCapacity: body.maxCapacity,
      schedules: body.schedules,
    });

    return NextResponse.json({ success: true, class: newClass });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
