import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { verifyAdminToken } from "@/lib/authAdmin";
import { parseRequestBody } from "@/lib/validation";

export const dynamic = "force-dynamic";

const CreatePlanSchema = z
  .object({
    name: z.string().trim().min(2, "O nome do plano é obrigatório."),
    slug: z.string().trim().optional(),
    description: z.string().max(1000).optional(),
    monthlyPrice: z.coerce.number().min(0).optional(),
    maxStudents: z.coerce.number().int().min(1).optional(),
    maxTeachers: z.coerce.number().int().min(1).optional(),
    maxUnits: z.coerce.number().int().min(1).optional(),
    features: z.unknown().optional(),
    isActive: z.boolean().optional(),
  })
  .passthrough();

/**
 * GET /api/admin/plans
 * Lista todos os planos de assinatura cadastrados com contagem de academias associadas.
 */
export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get("fc_superadmin_token")?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
    }

    const supabase = createAdminClient();

    // 1. Busca todos os planos ordenados por preço mensal
    const { data: plans, error } = await supabase
      .from("subscription_plans")
      .select("*")
      .order("monthly_price", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // 2. Busca contagem de academias por plano para segurança e integridade
    const { data: tenantsData } = await supabase
      .from("tenants")
      .select("subscription_plan_id");

    const countByPlan: Record<string, number> = {};
    if (tenantsData) {
      for (const t of tenantsData) {
        if (t.subscription_plan_id) {
          countByPlan[t.subscription_plan_id] = (countByPlan[t.subscription_plan_id] || 0) + 1;
        }
      }
    }

    const plansWithCount = (plans || []).map((plan) => ({
      ...plan,
      tenants_count: countByPlan[plan.id] || 0,
    }));

    return NextResponse.json({ success: true, plans: plansWithCount });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Erro interno ao listar planos.", details: err.message },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/plans
 * Cria um novo plano de assinatura na plataforma TATAMER.
 */
export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get("fc_superadmin_token")?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
    }

    const parsed = await parseRequestBody(req, CreatePlanSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;
    const {
      name,
      slug,
      description,
      monthlyPrice,
      maxStudents,
      maxTeachers,
      maxUnits,
      features,
      isActive,
    } = body;

    const rawSlug = slug && typeof slug === "string" ? slug : name;
    const cleanSlug = rawSlug
      .toLowerCase()
      .trim()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");

    if (!cleanSlug) {
      return NextResponse.json({ error: "Slug inválido para o plano." }, { status: 400 });
    }

    const supabase = createAdminClient();

    // Valida se o slug já existe
    const { data: existingPlan } = await supabase
      .from("subscription_plans")
      .select("id")
      .eq("slug", cleanSlug)
      .maybeSingle();

    if (existingPlan) {
      return NextResponse.json(
        { error: `Já existe um plano com o slug '${cleanSlug}'. Escolha outro identificador.` },
        { status: 400 }
      );
    }

    // Processa lista de features
    let formattedFeatures: string[] = [];
    if (Array.isArray(features)) {
      formattedFeatures = features.filter((f) => typeof f === "string" && f.trim().length > 0);
    } else if (typeof features === "string") {
      formattedFeatures = features
        .split("\n")
        .map((f) => f.trim())
        .filter((f) => f.length > 0);
    }

    const priceNum = monthlyPrice ?? 0;
    const studentsNum = maxStudents ?? 50;
    const teachersNum = maxTeachers ?? 5;
    const unitsNum = maxUnits ?? 1;

    const { data: newPlan, error: insertError } = await supabase
      .from("subscription_plans")
      .insert({
        name: name.trim(),
        slug: cleanSlug,
        description: description?.trim() || null,
        monthly_price: isNaN(priceNum) ? 0 : priceNum,
        max_students: isNaN(studentsNum) ? 50 : studentsNum,
        max_teachers: isNaN(teachersNum) ? 5 : teachersNum,
        max_units: isNaN(unitsNum) ? 1 : unitsNum,
        features: formattedFeatures,
        is_active: isActive !== false,
      })
      .select()
      .single();

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: `Plano "${newPlan.name}" criado com sucesso!`,
      plan: newPlan,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Erro interno ao criar plano.", details: err.message },
      { status: 500 }
    );
  }
}
