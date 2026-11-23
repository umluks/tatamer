import { NextResponse } from "next/server";
import { PushService } from "@/core/services/pushService";

export async function GET() {
  const publicKey = PushService.getPublicKey();
  return NextResponse.json({
    success: true,
    publicKey,
  });
}
