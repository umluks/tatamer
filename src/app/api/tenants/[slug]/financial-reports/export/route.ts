import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { checkFinancialAccess } from "@/lib/rbac";
import { PaymentService } from "@/core/services/paymentService";

function escapeCsvCell(val: unknown): string {
  const s = String(val ?? "");
  if (/[",\n\r;]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const access = checkFinancialAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json(
        { success: false, error: access.error || "Acesso negado à exportação financeira." },
        { status: 403 }
      );
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase
      .from("tenants")
      .select("id, slug")
      .eq("slug", slug)
      .maybeSingle();

    if (!tenant) {
      return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || undefined;
    const invoices = await PaymentService.listInvoices(tenant.id, status);

    const headers = [
      "ID",
      "Aluno",
      "Email",
      "ValorLiquido",
      "Desconto",
      "MotivoDesconto",
      "Vencimento",
      "Status",
      "PagoEm",
      "Metodo",
      "Observacoes",
    ];

    const lines = [
      headers.join(";"),
      ...invoices.map((inv: any) =>
        [
          inv.id,
          inv.students?.app_users?.full_name || "",
          inv.students?.app_users?.email || "",
          Number(inv.amount || 0).toFixed(2),
          Number(inv.discount_amount || 0).toFixed(2),
          inv.discount_reason || "",
          inv.due_date || "",
          inv.status || "",
          inv.paid_at || "",
          inv.payment_method || "",
          inv.notes || "",
        ]
          .map(escapeCsvCell)
          .join(";")
      ),
    ];

    const csv = "\uFEFF" + lines.join("\r\n");

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="tatamer-financeiro-${slug}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Erro ao exportar relatório financeiro." },
      { status: 500 }
    );
  }
}
