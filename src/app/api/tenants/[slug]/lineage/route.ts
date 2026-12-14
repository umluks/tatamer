import { NextRequest, NextResponse } from "next/server";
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
    const { data: tenant, error } = await supabase
      .from("tenants")
      .select("id, trade_name, master_lineage")
      .eq("slug", slug)
      .single();

    if (error || !tenant) {
      return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
    }

    const lineage = Array.isArray(tenant.master_lineage) && tenant.master_lineage.length > 0
      ? tenant.master_lineage
      : [
          "Mitsuyo Maeda (Conde Koma)",
          "Carlos Gracie Sr.",
          "Carlson Gracie",
          tenant.trade_name,
        ];

    return NextResponse.json({ success: true, lineage });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(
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
    const { lineage } = body;

    if (!Array.isArray(lineage)) {
      return NextResponse.json({ success: false, error: "Linhagem deve ser uma lista ordenada de mestres." }, { status: 400 });
    }

    const supabase = createAdminClient();
    const { error } = await supabase
      .from("tenants")
      .update({ master_lineage: lineage })
      .eq("slug", slug);

    if (error) throw new Error(error.message);

    return NextResponse.json({ success: true, lineage });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
