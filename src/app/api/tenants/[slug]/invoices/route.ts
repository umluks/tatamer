import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { PaymentService } from "@/core/services/paymentService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkFinancialAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const InvoicePostSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("batch_monthly"),
    amount: z.coerce.number().positive("Valor deve ser maior que zero"),
    dueDate: z.string().min(8, "Data de vencimento obrigatória"),
    referenceMonth: z.string().optional(),
    notes: z.string().optional(),
  }),
  z.object({
    action: z.undefined().optional(),
    studentId: z.string().uuid("studentId inválido"),
    amount: z.coerce.number().min(0, "Valor não pode ser negativo"),
    dueDate: z.string().min(8, "Data de vencimento obrigatória"),
    notes: z.string().optional(),
    discountAmount: z.coerce.number().min(0).optional(),
    discountReason: z.string().optional(),
    isScholarship: z.boolean().optional(),
  }),
]);

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    // Bloqueia perfil docente/aluno de acessar faturas financeiras
    const access = checkFinancialAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json(
        { success: false, error: access.error || "Acesso negado às faturas financeiras da academia." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || undefined;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();

    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const invoices = await PaymentService.listInvoices(tenant.id, status);
    return NextResponse.json({ success: true, invoices });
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

    // Bloqueia perfil docente de criar cobranças financeiras
    const access = checkFinancialAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json(
        { success: false, error: access.error || "Acesso negado para emissão de cobranças." },
        { status: 403 }
      );
    }

    const parsed = await parseRequestBody(request, InvoicePostSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();

    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    if (body.action === "batch_monthly") {
      const result = await PaymentService.generateMonthlyBatchInvoices(
        tenant.id,
        body.amount,
        body.dueDate,
        body.referenceMonth || body.dueDate.slice(0, 7),
        body.notes
      );
      return NextResponse.json({ success: true, ...result });
    }

    const invoice = await PaymentService.createInvoice({
      tenantId: tenant.id,
      studentId: body.studentId,
      amount: body.amount,
      dueDate: body.dueDate,
      notes: body.notes,
      discountAmount: body.discountAmount ?? 0,
      discountReason: body.discountReason,
      isScholarship: Boolean(body.isScholarship),
    });

    return NextResponse.json({ success: true, invoice });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
