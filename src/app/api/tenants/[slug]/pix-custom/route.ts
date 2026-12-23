import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { PaymentService } from "@/core/services/paymentService";
import { createAdminClient } from "@/lib/supabase/server";
import { generatePixPayload } from "@/lib/pix";
import { generateQRCodeDataURL } from "@/lib/qrcode";
import { checkFinancialAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const PixCustomSchema = z.object({
  amount: z.coerce.number().positive("Informe um valor numérico válido maior que zero."),
  reference: z.string().trim().max(100).optional(),
  customReceiver: z.string().trim().max(120).optional(),
  customKey: z.string().trim().max(140).optional(),
  customCity: z.string().trim().max(80).optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const access = checkFinancialAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 403 });
    }
    const parsed = await parseRequestBody(request, PixCustomSchema);
    if (!parsed.success) return parsed.response;
    const { amount, reference, customReceiver, customKey, customCity } = parsed.data;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id, trade_name, contact_info").eq("slug", slug).single();

    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const settings = await PaymentService.getPixSettings(tenant.id);
    const pixKey = customKey || settings?.pixKey || (tenant.contact_info as any)?.email;

    if (!pixKey) {
      return NextResponse.json({ success: false, error: "Nenhuma chave PIX configurada para a academia." }, { status: 400 });
    }

    const receiverName = customReceiver || settings?.receiverName || tenant.trade_name;
    const city = customCity || settings?.city || (tenant.contact_info as any)?.address?.city || "SAO PAULO";
    const numericAmount = Number(amount);

    if (isNaN(numericAmount) || numericAmount <= 0) {
      return NextResponse.json({ success: false, error: "Informe um valor numérico válido maior que zero." }, { status: 400 });
    }

    const payload = generatePixPayload({
      key: pixKey,
      keyType: settings?.keyType,
      receiverName,
      city,
      amount: numericAmount,
      reference: reference || "AVULSO",
    });

    // Gera o Data URL oficial localmente sem depender de APIs de terceiros
    const qrCodeUrl = await generateQRCodeDataURL(payload, { size: 300 });

    return NextResponse.json({
      success: true,
      amount: numericAmount,
      pixKey,
      receiverName,
      city,
      pixCopyAndPaste: payload,
      qrCodeUrl,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
