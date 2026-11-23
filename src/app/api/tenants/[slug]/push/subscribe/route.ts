import { NextResponse } from "next/server";
import { PushService } from "@/core/services/pushService";
import { createAdminClient } from "@/lib/supabase/server";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const body = await request.json();

    const { endpoint, keys, userId, userAgent } = body;

    if (!endpoint || !keys?.p256dh || !keys?.auth || !userId) {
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
      userId,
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
