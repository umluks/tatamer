import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { checkSuperAdminAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const UpdateSettingsSchema = z
  .object({
    platform_name: z.string().trim().min(1).max(100).optional(),
    support_email: z.string().trim().email("E-mail de suporte inválido.").optional(),
    pix_key: z.string().trim().max(140).optional(),
    pix_receiver_name: z.string().trim().max(120).optional(),
    pix_city: z.string().trim().max(80).optional(),
    maintenance_mode: z.boolean().optional(),
    allow_public_onboarding: z.boolean().optional(),
  })
  .passthrough();

const DEFAULT_SETTINGS = {
  platform_name: "TATAMER",
  support_email: "suporte@tatamer.com.br",
  pix_key: "",
  pix_receiver_name: "TATAMER SaaS",
  pix_city: "SAO PAULO",
  maintenance_mode: false,
  allow_public_onboarding: true,
};

export async function GET(request: NextRequest) {
  try {
    if (!checkSuperAdminAccess(request)) {
      return NextResponse.json(
        { success: false, error: "Acesso restrito ao Super Admin." },
        { status: 403 }
      );
    }

    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("platform_settings")
      .select("key, value, updated_at");

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    const merged: Record<string, any> = { ...DEFAULT_SETTINGS };
    for (const row of data || []) {
      merged[row.key] = row.value;
    }

    return NextResponse.json({ success: true, settings: merged });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    if (!checkSuperAdminAccess(request)) {
      return NextResponse.json(
        { success: false, error: "Acesso restrito ao Super Admin." },
        { status: 403 }
      );
    }

    const parsed = await parseRequestBody(request, UpdateSettingsSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;
    const allowedKeys = Object.keys(DEFAULT_SETTINGS);
    const entries = Object.entries(body || {}).filter(([k]) => allowedKeys.includes(k));

    if (entries.length === 0) {
      return NextResponse.json(
        { success: false, error: "Nenhuma configuração válida informada." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const now = new Date().toISOString();
    const rows = entries.map(([key, value]) => ({
      key,
      value,
      updated_by: null,
      updated_at: now,
    }));

    const { error } = await supabase
      .from("platform_settings")
      .upsert(rows, { onConflict: "key" });

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: "Configurações globais atualizadas." });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
