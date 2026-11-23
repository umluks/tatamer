import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { verifyAdminToken } from "@/lib/authAdmin";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/tenants
 * Lista todas as academias (tenants) ativas, suspensas e provisionadas no sistema.
 */
export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get("fc_superadmin_token")?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
    }

    const supabase = createAdminClient();

    const { data: tenants, error } = await supabase
      .from("tenants")
      .select(`
        id,
        slug,
        legal_name,
        trade_name,
        status,
        subscription_plan_id,
        visual_identity,
        contact_info,
        social_links,
        description,
        created_at,
        updated_at,
        subscription_plans (
          id,
          name,
          slug,
          monthly_price
        )
      `)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Busca contagem de alunos por tenant
    const { data: studentsCount } = await supabase
      .from("students")
      .select("tenant_id");

    const countMap: Record<string, number> = {};
    if (studentsCount) {
      for (const s of studentsCount) {
        countMap[s.tenant_id] = (countMap[s.tenant_id] || 0) + 1;
      }
    }

    const formattedTenants = (tenants || []).map((t) => ({
      ...t,
      studentsCount: countMap[t.id] || 0,
    }));

    return NextResponse.json({ success: true, tenants: formattedTenants });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Erro interno ao listar academias.", details: err.message },
      { status: 500 }
    );
  }
}
