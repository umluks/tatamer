import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { PushService } from "@/core/services/pushService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkTenantReadAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const PushSubscribeSchema = z.object({
  endpoint: z.string().url("Endpoint de push inválido."),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
  userAgent: z.string().max(500).optional(),
  userId: z.string().uuid().optional(),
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
    const parsed = await parseRequestBody(request, PushSubscribeSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;

    const { endpoint, keys, userAgent } = body;
    const effectiveUserId =
      access.role === "student" || access.role === "guardian"
        ? access.userId
        : body.userId || access.userId;

    if (!endpoint || !keys?.p256dh || !keys?.auth || !effectiveUserId) {
      return NextResponse.json(
        { success: false, error: "Dados de push subscription incompletos." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase
      .from("tenants")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    await PushService.saveSubscription({
      tenantId: tenant?.id || null,
      userId: effectiveUserId,
      endpoint,
      p256dh: keys.p256dh,
      auth: keys.auth,
      userAgent: userAgent || request.headers.get("user-agent") || undefined,
    });

    return NextResponse.json({
      success: true,
      message: "Dispositivo registrado para receber notificações push com sucesso!",
    });
  } catch (err: any) {
    console.error("[Push Subscribe API] Erro:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Erro interno do servidor." },
      { status: 500 }
    );
  }
}
