import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { withTenantDb } from "@/lib/db";
import { checkFinancialAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const UpdateLeadStatusSchema = z.object({
  status: z.enum(["new", "scheduled", "attended", "converted", "lost"]),
  scheduledFor: z.string().optional().nullable(),
  notes: z.string().max(1500).optional().nullable(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await params;
    const access = checkFinancialAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 403 });
    }
    const parsed = await parseRequestBody(request, UpdateLeadStatusSchema);
    if (!parsed.success) return parsed.response;
    const { status, scheduledFor, notes } = parsed.data;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const lead = await withTenantDb(tenant.id, async (client) => {
      const { rows } = await client.query(
        `UPDATE public.leads
         SET status = $3,
             scheduled_for = COALESCE($4, scheduled_for),
             notes = COALESCE($5, notes)
         WHERE tenant_id = $1 AND id = $2
         RETURNING *`,
        [tenant.id, id, status, scheduledFor || null, notes || null]
      );
      return rows[0] || null;
    });

    if (!lead) {
      return NextResponse.json({ success: false, error: "Lead não encontrado." }, { status: 404 });
    }

    return NextResponse.json({ success: true, lead });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
