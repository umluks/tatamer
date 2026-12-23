import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { PaymentService } from "@/core/services/paymentService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkFinancialAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const PixConfigSchema = z.object({
  keyType: z.enum(["cpf", "cnpj", "email", "phone", "random"]).default("random"),
  pixKey: z.string().trim().min(3, "Chave PIX é obrigatória"),
  receiverName: z.string().trim().min(2, "Nome do recebedor é obrigatório"),
  city: z.string().trim().min(2).default("BRASIL"),
  amount: z.coerce.number().positive().optional(),
  qrCodeCustomImageUrl: z.string().optional(),
});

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

    const parsed = await parseRequestBody(request, PixConfigSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();

    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const result = await PaymentService.savePixSettings(tenant.id, {
      keyType: body.keyType,
      pixKey: body.pixKey,
      receiverName: body.receiverName,
      city: body.city,
      amount: body.amount,
      qrCodeCustomImageUrl: body.qrCodeCustomImageUrl,
    });

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
