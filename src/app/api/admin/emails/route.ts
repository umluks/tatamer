import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { EmailService } from "@/core/services/emailService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkSuperAdminAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const SendTestEmailSchema = z.object({
  to: z.string().trim().email("Informe um endereço de e-mail de destino válido."),
  type: z.enum(["approved", "received"]).optional().default("received"),
});

export async function GET(req: NextRequest) {
  if (!checkSuperAdminAccess(req)) {
    return NextResponse.json(
      { success: false, error: "Acesso restrito ao Super Admin TATAMER." },
      { status: 403 }
    );
  }

  try {
    const status = EmailService.getProviderStatus();
    const supabase = createAdminClient();

    const { data: logs, error } = await supabase
      .from("audit_logs")
      .select("*")
      .eq("resource", "email")
      .order("created_at", { ascending: false })
      .limit(50);

    return NextResponse.json({
      success: true,
      providerStatus: status,
      recentEmails: logs || [],
      error: error?.message,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!checkSuperAdminAccess(req)) {
    return NextResponse.json(
      { success: false, error: "Acesso restrito ao Super Admin TATAMER." },
      { status: 403 }
    );
  }

  try {
    const parsed = await parseRequestBody(req, SendTestEmailSchema);
    if (!parsed.success) return parsed.response;
    const { to, type } = parsed.data;

    let result;
    if (type === "approved") {
      result = await EmailService.sendAcademyApprovedEmail({
        ownerName: "Administrador TATAMER",
        ownerEmail: to,
        tradeName: "Academia Exemplo BJJ",
        academyName: "Academia de Lutas Exemplo Ltda",
        slug: "academia-exemplo",
      });
    } else {
      result = await EmailService.sendApplicationReceivedEmail({
        ownerName: "Administrador TATAMER",
        ownerEmail: to,
        tradeName: "Academia Exemplo BJJ",
        academyName: "Academia de Lutas Exemplo Ltda",
        slug: "academia-exemplo",
        modalities: ["Jiu-Jitsu", "Muay Thai"],
        planName: "Plano PRO",
      });
    }

    return NextResponse.json({
      success: result.success,
      provider: result.provider,
      messageId: result.messageId,
      error: result.error,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
