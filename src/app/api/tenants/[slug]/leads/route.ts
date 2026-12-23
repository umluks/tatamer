import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { checkFinancialAccess } from "@/lib/rbac";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { parseRequestBody } from "@/lib/validation";

const CreateLeadSchema = z.object({
  name: z.string().trim().min(2, "Nome é obrigatório").max(150),
  whatsapp: z.string().trim().min(6, "WhatsApp é obrigatório").max(30),
  email: z.string().trim().email("E-mail inválido").optional().or(z.literal("")).nullable(),
  requestedModality: z.string().trim().min(2, "Modalidade é obrigatória").max(100),
  ageGroup: z.string().max(50).optional().nullable(),
  preferredSchedule: z.string().max(50).optional().nullable(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    // Bloqueia perfil docente de acessar leads comerciais
    const access = checkFinancialAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json(
        { success: false, error: access.error || "Acesso negado aos leads comerciais do tatame." },
        { status: 403 }
      );
    }

    const supabase = createAdminClient();

    const { data: tenant } = await supabase
      .from("tenants")
      .select("id")
      .eq("slug", slug)
      .single();

    if (!tenant) {
      return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
    }

    const { data: leads, error } = await supabase
      .from("leads")
      .select("*")
      .eq("tenant_id", tenant.id)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);

    return NextResponse.json({ success: true, leads: leads || [] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const rl = checkRateLimit(`lead_create:${getClientIp(request)}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { success: false, error: "Muitas solicitações. Aguarde um minuto e tente novamente." },
      { status: 429 }
    );
  }
  try {
    const { slug } = await params;
    const parsed = await parseRequestBody(request, CreateLeadSchema);
    if (!parsed.success) return parsed.response;
    const { name, whatsapp, email, requestedModality, ageGroup, preferredSchedule } = parsed.data;

    const cleanName = name.replace(/<[^>]*>?/gm, "").trim().slice(0, 150);
    const cleanWhatsapp = whatsapp.replace(/[^\d+()\s-]/g, "").trim().slice(0, 30);
    const cleanEmail = email ? email.trim().toLowerCase().slice(0, 150) : null;

    if (!cleanName || !cleanWhatsapp || !requestedModality) {
      return NextResponse.json(
        { success: false, error: "Nome, WhatsApp e modalidade são obrigatórios." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    const { data: tenant, error: tenantErr } = await supabase
      .from("tenants")
      .select("id")
      .eq("slug", slug)
      .eq("status", "active")
      .single();

    if (tenantErr || !tenant) {
      return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
    }

    const { data, error } = await supabase
      .from("leads")
      .insert({
        tenant_id: tenant.id,
        name: cleanName,
        whatsapp: cleanWhatsapp,
        email: cleanEmail,
        requested_modality: String(requestedModality).slice(0, 100),
        age_group: String(ageGroup || "Adulto").slice(0, 50),
        preferred_schedule: preferredSchedule ? String(preferredSchedule).slice(0, 50) : null,
        status: "new",
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    return NextResponse.json({
      success: true,
      message: "Aula experimental solicitada com sucesso! Entraremos em contato via WhatsApp.",
      leadId: data.id,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
