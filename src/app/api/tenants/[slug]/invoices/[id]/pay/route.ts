import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { PaymentService } from "@/core/services/paymentService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkFinancialAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const PayInvoiceSchema = z
  .object({
    method: z.enum(["pix_direct", "cash", "card_manual"]).default("pix_direct"),
    notes: z.string().max(500).optional(),
  })
  .default({ method: "pix_direct" });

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

    const parsed = await parseRequestBody(request, PayInvoiceSchema);
    if (!parsed.success) return parsed.response;
    const { method, notes } = parsed.data;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();

    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const invoice = await PaymentService.markInvoiceAsPaid(
      tenant.id,
      id,
      method || "pix_direct",
      notes
    );

    return NextResponse.json({ success: true, invoice });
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

    const { searchParams } = new URL(request.url);
    const reason = searchParams.get("reason") || undefined;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const invoice = await PaymentService.cancelInvoice(tenant.id, id, reason);
    return NextResponse.json({ success: true, invoice });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
