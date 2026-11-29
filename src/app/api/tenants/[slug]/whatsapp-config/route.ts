import { NextRequest, NextResponse } from "next/server";
import { WhatsAppService } from "@/core/services/whatsappService";
import { createAdminClient } from "@/lib/supabase/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();

    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const config = await WhatsAppService.getTenantWhatsAppConfig(tenant.id);
    const activeProviderInfo = await WhatsAppService.getProviderConfig(tenant.id);

    return NextResponse.json({
      success: true,
      config: config || {
        apiUrl: "",
        apiKey: "",
        instanceName: "fightcore",
        provider: "evolution",
        isEnabled: false,
      },
      activeProvider: activeProviderInfo,
    });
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
    const body = await request.json();

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();

    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const result = await WhatsAppService.saveTenantWhatsAppConfig(tenant.id, {
      apiUrl: body.apiUrl || "",
      apiKey: body.apiKey || "",
      instanceName: body.instanceName || "fightcore",
      provider: body.provider || "evolution",
      isEnabled: body.isEnabled !== false,
    });

    return NextResponse.json({ success: true, config: result.config });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
