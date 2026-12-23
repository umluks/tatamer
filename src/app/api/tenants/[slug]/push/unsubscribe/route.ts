import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { PushService } from "@/core/services/pushService";
import { checkTenantReadAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const PushUnsubscribeSchema = z.object({
  endpoint: z.string().url("Endpoint de push inválido."),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const access = checkTenantReadAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 401 });
    }
    const parsed = await parseRequestBody(request, PushUnsubscribeSchema);
    if (!parsed.success) return parsed.response;
    const { endpoint } = parsed.data;

    await PushService.removeSubscription(endpoint);

    return NextResponse.json({
      success: true,
      message: "Notificações push desativadas para este dispositivo.",
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Erro interno do servidor." },
      { status: 500 }
    );
  }
}
