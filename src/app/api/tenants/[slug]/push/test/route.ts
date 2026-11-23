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

    const { userId, title, message } = body;

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "userId obrigatório para o teste." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase
      .from("tenants")
      .select("id, trade_name, name")
      .eq("slug", slug)
      .maybeSingle();

    const academyName = tenant?.trade_name || tenant?.name || "FightCore";

    const result = await PushService.sendToUser(userId, {
      title: title || `${academyName} • Tatame Ativo! 🥋`,
      body:
        message ||
        "Seu dispositivo PWA está configurado e pronto para receber notificações de aulas, graduações e avisos.",
      url: `/academia/${slug}/aluno`,
      tag: "test-push-notification",
    });

    return NextResponse.json({
      success: true,
      message: `Notificação enviada: ${result.sent} entregue(s), ${result.failed} falha(s).`,
      result,
    });
  } catch (err: any) {
    console.error("[Push Test API] Erro:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Erro interno do servidor." },
      { status: 500 }
    );
  }
}
