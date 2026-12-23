import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { verifyAdminToken } from "@/lib/authAdmin";
import { parseRequestBody } from "@/lib/validation";

export const dynamic = "force-dynamic";

const UpdatePlanSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    slug: z.string().trim().optional(),
    description: z.string().max(1000).optional().nullable(),
    monthlyPrice: z.coerce.number().min(0).optional(),
    maxStudents: z.coerce.number().int().min(1).optional(),
    maxTeachers: z.coerce.number().int().min(1).optional(),
    maxUnits: z.coerce.number().int().min(1).optional(),
    isActive: z.boolean().optional(),
    features: z.union([z.array(z.string()), z.string()]).optional(),
  })
  .passthrough();

/**
 * PATCH /api/admin/plans/[id]
 * Atualiza um plano de assinatura existente.
 */
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = req.cookies.get("fc_superadmin_token")?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
    }

    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: "ID do plano não informado." }, { status: 400 });
    }

    const parsed = await parseRequestBody(req, UpdatePlanSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;
    const supabase = createAdminClient();

    // 1. Busca o plano atual
    const { data: currentPlan, error: findError } = await supabase
      .from("subscription_plans")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (findError || !currentPlan) {
      return NextResponse.json({ error: "Plano não encontrado." }, { status: 404 });
    }

    // 2. Monta payload de atualização
    const updates: Record<string, any> = {};

    if (body.name !== undefined && typeof body.name === "string") {
      updates.name = body.name.trim();
    }

    if (body.description !== undefined) {
      updates.description = body.description ? body.description.trim() : null;
    }

    if (body.monthlyPrice !== undefined) {
      updates.monthly_price = body.monthlyPrice;
    }

    if (body.maxStudents !== undefined) {
      updates.max_students = body.maxStudents;
    }

    if (body.maxTeachers !== undefined) {
      updates.max_teachers = body.maxTeachers;
    }

    if (body.maxUnits !== undefined) {
      updates.max_units = body.maxUnits;
    }

    if (body.isActive !== undefined) {
      updates.is_active = Boolean(body.isActive);
    }

    if (body.features !== undefined) {
      if (Array.isArray(body.features)) {
        updates.features = body.features.filter((f: any) => typeof f === "string" && f.trim().length > 0);
      } else if (typeof body.features === "string") {
        updates.features = body.features
          .split("\n")
          .map((f: string) => f.trim())
          .filter((f: string) => f.length > 0);
      }
    }

    // Se o slug foi modificado, valida unicidade
    if (body.slug && body.slug !== currentPlan.slug) {
      const cleanSlug = body.slug
        .toLowerCase()
        .trim()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9-]/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");

      const { data: existingSlug } = await supabase
        .from("subscription_plans")
        .select("id")
        .eq("slug", cleanSlug)
        .neq("id", id)
        .maybeSingle();

      if (existingSlug) {
        return NextResponse.json(
          { error: `O slug '${cleanSlug}' já está em uso por outro plano.` },
          { status: 400 }
        );
      }

      updates.slug = cleanSlug;
    }

    // 3. Executa a atualização
    const { data: updatedPlan, error: updateError } = await supabase
      .from("subscription_plans")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: `Plano "${updatedPlan.name}" atualizado com sucesso!`,
      plan: updatedPlan,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Erro interno ao atualizar plano.", details: err.message },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/plans/[id]
 * Exclui um plano de assinatura ou impede se houver academias atreladas.
 */
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = req.cookies.get("fc_superadmin_token")?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
    }

    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: "ID do plano não informado." }, { status: 400 });
    }

    const supabase = createAdminClient();

    // 1. Verifica se o plano existe
    const { data: plan, error: findError } = await supabase
      .from("subscription_plans")
      .select("id, name")
      .eq("id", id)
      .maybeSingle();

    if (findError || !plan) {
      return NextResponse.json({ error: "Plano não encontrado." }, { status: 404 });
    }

    // 2. Verifica se existem academias vinculadas a este plano
    const { count: tenantsCount, error: countError } = await supabase
      .from("tenants")
      .select("id", { count: "exact", head: true })
      .eq("subscription_plan_id", id);

    if (countError) {
      return NextResponse.json({ error: countError.message }, { status: 500 });
    }

    if (tenantsCount && tenantsCount > 0) {
      return NextResponse.json(
        {
          error: `Não é possível excluir o plano "${plan.name}" pois existem ${tenantsCount} academia(s) vinculada(s) a ele. Você pode inativá-lo para que não receba novas adesões.`,
        },
        { status: 409 }
      );
    }

    // 3. Verifica se existem candidaturas pendentes com este plano
    const { count: applicationsCount } = await supabase
      .from("tenant_applications")
      .select("id", { count: "exact", head: true })
      .eq("selected_plan_id", id);

    if (applicationsCount && applicationsCount > 0) {
      return NextResponse.json(
        {
          error: `Existem ${applicationsCount} solicitação(ões) de adesão pendentes com o plano "${plan.name}". Inative o plano ou reprove/migre as candidaturas antes de excluir.`,
        },
        { status: 409 }
      );
    }

    // 4. Executa a exclusão
    const { error: deleteError } = await supabase
      .from("subscription_plans")
      .delete()
      .eq("id", id);

    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: `Plano "${plan.name}" excluído com sucesso!`,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Erro interno ao excluir plano.", details: err.message },
      { status: 500 }
    );
  }
}
