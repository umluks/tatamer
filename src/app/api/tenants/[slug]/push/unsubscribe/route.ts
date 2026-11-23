import { NextResponse } from "next/server";
import { PushService } from "@/core/services/pushService";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { endpoint } = body;

    if (!endpoint) {
      return NextResponse.json(
        { success: false, error: "Endpoint não fornecido." },
        { status: 400 }
      );
    }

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
