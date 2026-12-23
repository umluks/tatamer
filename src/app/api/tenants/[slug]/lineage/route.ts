import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { checkFinancialAccess, checkTenantReadAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const UpdateLineageSchema = z.object({
  lineage: z.array(z.string().trim().min(1)).max(30),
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
    const parsed = await parseRequestBody(request, UpdateLineageSchema);
    if (!parsed.success) return parsed.response;
    const { lineage } = parsed.data;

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
