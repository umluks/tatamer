import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { PushService } from "@/core/services/pushService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkTenantReadAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const PushTestSchema = z.object({
  title: z.string().trim().max(150).optional(),
  message: z.string().trim().max(500).optional(),
  userId: z.string().uuid("userId inválido").optional(),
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
    const parsed = await parseRequestBody(request, PushTestSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;

    const { title, message } = body;
    const effectiveUserId =
      access.role === "student" || access.role === "guardian"
        ? access.userId
        : body.userId || access.userId;

    if (!effectiveUserId) {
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

    const academyName = tenant?.trade_name || tenant?.name || "TATAMER";

    const result = await PushService.sendToUser(effectiveUserId, {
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
