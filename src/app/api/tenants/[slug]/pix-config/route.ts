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
    const access = checkFinancialAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json(
        { success: false, error: access.error || "Acesso negado às configurações financeiras do tatame." },
        { status: 403 }
      );
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();

    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const settings = await PaymentService.getPixSettings(tenant.id);
    return NextResponse.json({ success: true, settings });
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

    // Validação de Perfil de Acesso (RBAC)
    const access = checkFinancialAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json(
        { success: false, error: access.error || "Acesso negado para alterar chave PIX da academia." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();

    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const result = await PaymentService.savePixSettings(tenant.id, {
      keyType: body.keyType || "random",
      pixKey: body.pixKey,
      receiverName: body.receiverName,
      city: body.city || "BRASIL",
      amount: body.amount ? Number(body.amount) : undefined,
      qrCodeCustomImageUrl: body.qrCodeCustomImageUrl,
    });

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
