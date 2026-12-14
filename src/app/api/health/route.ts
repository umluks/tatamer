import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export async function GET() {
  const startedAt = Date.now();
  try {
    const supabase = createAdminClient();
    const { error } = await supabase.from("subscription_plans").select("id").limit(1);

    if (error) {
      return NextResponse.json(
        {
          status: "degraded",
          service: "tatamer",
          db: "error",
          latencyMs: Date.now() - startedAt,
          timestamp: new Date().toISOString(),
        },
        { status: 503 }
      );
    }

    return NextResponse.json({
      status: "ok",
      service: "tatamer",
      db: "connected",
      latencyMs: Date.now() - startedAt,
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      {
        status: "unhealthy",
        service: "tatamer",
        db: "disconnected",
        latencyMs: Date.now() - startedAt,
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
