import { createAdminClient } from "@/lib/supabase/server";

export type QuotaResource = "students" | "teachers";

export interface PlanQuotaResult {
  allowed: boolean;
  currentCount: number;
  limit: number;
  planName: string;
  message?: string;
}

const DEFAULT_LIMITS: Record<string, { students: number; teachers: number }> = {
  starter: { students: 60, teachers: 3 },
  pro: { students: 200, teachers: 8 },
  business: { students: 500, teachers: 20 },
  enterprise: { students: 5000, teachers: 200 },
};

export async function checkPlanQuota(
  tenantId: string,
  resource: QuotaResource
): Promise<PlanQuotaResult> {
  const supabase = createAdminClient();

  const { data: tenant } = await supabase
    .from("tenants")
    .select("id, subscription_plan_id, subscription_plans(name, max_students, max_teachers)")
    .eq("id", tenantId)
    .maybeSingle();

  const planObj = Array.isArray((tenant as any)?.subscription_plans)
    ? (tenant as any).subscription_plans[0]
    : (tenant as any)?.subscription_plans;

  const planName = String(planObj?.name || "Starter");
  const normalizedPlan = planName.toLowerCase();
  const fallback = DEFAULT_LIMITS[normalizedPlan] || DEFAULT_LIMITS.starter;

  const limit =
    resource === "students"
      ? Number(planObj?.max_students) || fallback.students
      : Number(planObj?.max_teachers) || fallback.teachers;

  let currentCount = 0;

  if (resource === "students") {
    const { count } = await supabase
      .from("students")
      .select("id", { count: "exact", head: true })
      .eq("tenant_id", tenantId)
      .neq("status", "inactive");
    currentCount = count || 0;
  } else {
    const { count } = await supabase
      .from("user_roles")
      .select("id", { count: "exact", head: true })
      .eq("tenant_id", tenantId)
      .eq("role", "teacher");
    currentCount = count || 0;
  }

  if (currentCount >= limit) {
    const label = resource === "students" ? "alunos ativos" : "professores credenciados";
    return {
      allowed: false,
      currentCount,
      limit,
      planName,
      message: `Limite do plano ${planName} atingido (${currentCount}/${limit} ${label}). Faça upgrade do plano para cadastrar novos registros.`,
    };
  }

  return {
    allowed: true,
    currentCount,
    limit,
    planName,
  };
}
