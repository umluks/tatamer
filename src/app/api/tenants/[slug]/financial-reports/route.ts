import { NextRequest, NextResponse } from "next/server";
import { PaymentService } from "@/core/services/paymentService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkFinancialAccess } from "@/lib/rbac";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    // Validação de Perfil de Acesso (RBAC)
    // Apenas Administrador da própria academia ou Super Admin da FightCore
    const access = checkFinancialAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json(
        { success: false, error: access.error || "Acesso negado aos relatórios financeiros da academia." },
        { status: 403 }
      );
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();

    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const report = await PaymentService.getFinancialReports(tenant.id);
    return NextResponse.json({ success: true, report });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
