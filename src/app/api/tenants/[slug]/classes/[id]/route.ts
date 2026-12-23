import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ClassService } from "@/core/services/classService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkFinancialAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const UpdateClassSchema = z.object({
  name: z.string().trim().min(2).optional(),
  modalityId: z.string().uuid("modalityId inválido").optional(),
  teacherId: z.string().uuid("teacherId inválido").optional().nullable(),
  ageGroup: z.string().optional(),
  skillLevel: z.string().optional(),
  maxCapacity: z.coerce.number().int().min(1).max(500).optional(),
  isActive: z.boolean().optional(),
  schedules: z
    .array(
      z.object({
        dayOfWeek: z.coerce.number().int().min(0).max(6),
        startTime: z.string().min(4),
        endTime: z.string().min(4),
      })
    )
    .optional(),
});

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

    const parsed = await parseRequestBody(request, UpdateClassSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;
    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();
    if (!tenant) {
      return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
    }

    const updated = await ClassService.updateClass(tenant.id, id, {
      name: body.name,
      modalityId: body.modalityId,
      teacherId: body.teacherId ?? undefined,
      ageGroup: body.ageGroup,
      skillLevel: body.skillLevel,
      maxCapacity: body.maxCapacity,
      isActive: body.isActive,
      schedules: body.schedules,
    });

    return NextResponse.json({ success: true, class: updated });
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
    if (!tenant) {
      return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
    }

    const result = await ClassService.deleteClass(tenant.id, id);
    return NextResponse.json({ success: true, ...result });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
