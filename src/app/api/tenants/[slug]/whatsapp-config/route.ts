import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { WhatsAppService } from "@/core/services/whatsappService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkFinancialAccess } from "@/lib/rbac";
import { isSafeExternalHttpUrl } from "@/lib/sanitize";
import { parseRequestBody } from "@/lib/validation";

const WhatsAppConfigSchema = z.object({
  apiUrl: z.string().trim().max(300).optional().default(""),
  apiKey: z.string().trim().max(300).optional(),
  instanceName: z.string().trim().min(1).max(100).default("tatamer"),
  provider: z.enum(["evolution", "zapi", "generic"]).optional().default("evolution"),
  isEnabled: z.boolean().optional().default(true),
});

function maskApiKey(key?: string | null): string {
  if (!key) return "";
  if (key.length <= 6) return "******";
  return `${key.slice(0, 3)}***${key.slice(-3)}`;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const access = checkFinancialAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 403 });
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();

    if (!tenant) {
      return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
    }

    const config = await WhatsAppService.getTenantWhatsAppConfig(tenant.id);
    const activeProviderInfo = await WhatsAppService.getProviderConfig(tenant.id);

    return NextResponse.json({
      success: true,
      config: config
        ? {
            apiUrl: config.apiUrl,
            apiKey: "",
            hasApiKey: Boolean(config.apiKey),
            apiKeyMasked: maskApiKey(config.apiKey),
            instanceName: config.instanceName,
            provider: config.provider,
            isEnabled: config.isEnabled,
          }
        : {
            apiUrl: "",
            apiKey: "",
            hasApiKey: false,
            apiKeyMasked: "",
            instanceName: "tatamer",
            provider: "evolution",
            isEnabled: false,
          },
      activeProvider: {
        provider: activeProviderInfo.provider,
        isConfigured: activeProviderInfo.isConfigured,
        source: activeProviderInfo.source,
        instanceName: activeProviderInfo.instanceName,
      },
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
    const access = checkFinancialAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 403 });
    }

    const parsed = await parseRequestBody(request, WhatsAppConfigSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;
    const apiUrl = body.apiUrl;

    if (apiUrl && !isSafeExternalHttpUrl(apiUrl)) {
      return NextResponse.json(
        { success: false, error: "URL do gateway WhatsApp inválida ou não permitida (apenas URLs públicas HTTP/HTTPS)." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();

    if (!tenant) {
      return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
    }

    const existingConfig = await WhatsAppService.getTenantWhatsAppConfig(tenant.id);
    const effectiveApiKey =
      body.apiKey && String(body.apiKey).trim()
        ? String(body.apiKey).trim()
        : existingConfig?.apiKey || "";

    const result = await WhatsAppService.saveTenantWhatsAppConfig(tenant.id, {
      apiUrl,
      apiKey: effectiveApiKey,
      instanceName: body.instanceName || "tatamer",
      provider: body.provider || "evolution",
      isEnabled: body.isEnabled !== false,
    });

    return NextResponse.json({
      success: true,
      config: {
        apiUrl: result.config.apiUrl,
        apiKey: "",
        hasApiKey: Boolean(result.config.apiKey),
        apiKeyMasked: maskApiKey(result.config.apiKey),
        instanceName: result.config.instanceName,
        provider: result.config.provider,
        isEnabled: result.config.isEnabled,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
