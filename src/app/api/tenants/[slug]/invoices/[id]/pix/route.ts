import { NextRequest, NextResponse } from "next/server";
import { PaymentService } from "@/core/services/paymentService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkStudentAccess } from "@/lib/rbac";
import { withTenantDb } from "@/lib/db";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await params;
    const access = checkStudentAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 401 });
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    // Se for aluno autenticado, garante que a fatura pertence a ele mesmo
    if (access.role === "student" && access.studentId) {
      const ownsInvoice = await withTenantDb(tenant.id, async (client) => {
        const { rows } = await client.query(
          `SELECT id FROM public.invoices WHERE id = $1 AND tenant_id = $2 AND student_id = $3`,
          [id, tenant.id, access.studentId]
        );
        return rows.length > 0;
      });
      if (!ownsInvoice) {
        return NextResponse.json({ success: false, error: "Você não tem permissão para acessar esta cobrança." }, { status: 403 });
      }
    }

    const pixData = await PaymentService.getInvoicePixPayload(tenant.id, id);
    return NextResponse.json({ success: true, pix: pixData });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
