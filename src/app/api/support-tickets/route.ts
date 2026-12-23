import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { checkSuperAdminAccess, checkTenantAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const CreateTicketSchema = z.object({
  slug: z.string().trim().min(2, "Slug da academia é obrigatório."),
  subject: z.string().trim().min(2, "Assunto é obrigatório.").max(200),
  message: z.string().trim().min(2, "Mensagem é obrigatória.").max(5000),
  priority: z.enum(["low", "normal", "high", "urgent"]).optional().default("normal"),
  category: z.string().trim().max(100).optional().default("general"),
});

const UpdateTicketSchema = z.object({
  id: z.string().uuid("ID do chamado inválido."),
  status: z.enum(["open", "in_progress", "resolved", "closed"]).optional(),
  adminResponse: z.string().max(5000).optional(),
});

export async function GET(request: NextRequest) {
  try {
    const supabase = createAdminClient();
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get("slug");
    const status = searchParams.get("status");

    if (slug) {
      const access = checkTenantAccess(request, slug);
      if (!access.allowed) {
        return NextResponse.json(
          { success: false, error: access.error || "Acesso negado aos chamados." },
          { status: 403 }
        );
      }

      const { data: tenant } = await supabase
        .from("tenants")
        .select("id")
        .eq("slug", slug)
        .maybeSingle();

      if (!tenant) {
        return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
      }

      let query = supabase
        .from("support_tickets")
        .select("*")
        .eq("tenant_id", tenant.id)
        .order("created_at", { ascending: false });

      if (status && status !== "all") {
        query = query.eq("status", status);
      }

      const { data, error } = await query;
      if (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
      }
      return NextResponse.json({ success: true, tickets: data || [] });
    }

    if (!checkSuperAdminAccess(request)) {
      return NextResponse.json(
        { success: false, error: "Acesso restrito ao Super Admin." },
        { status: 403 }
      );
    }

    let query = supabase
      .from("support_tickets")
      .select("*, tenants(trade_name, slug)")
      .order("created_at", { ascending: false });

    if (status && status !== "all") {
      query = query.eq("status", status);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
    return NextResponse.json({ success: true, tickets: data || [] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const parsed = await parseRequestBody(request, CreateTicketSchema);
    if (!parsed.success) return parsed.response;
    const { slug, subject, message, priority, category } = parsed.data;

    const access = checkTenantAccess(request, String(slug));
    if (!access.allowed) {
      return NextResponse.json(
        { success: false, error: access.error || "Acesso negado para abrir chamados." },
        { status: 403 }
      );
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase
      .from("tenants")
      .select("id")
      .eq("slug", String(slug))
      .maybeSingle();

    if (!tenant) {
      return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
    }

    const validPriority = ["low", "normal", "high", "urgent"].includes(priority)
      ? priority
      : "normal";

    const { data: ticket, error } = await supabase
      .from("support_tickets")
      .insert({
        tenant_id: tenant.id,
        requester_user_id: access.userId || null,
        subject: String(subject).trim(),
        message: String(message).trim(),
        priority: validPriority,
        category: category ? String(category).trim() : "general",
        status: "open",
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, ticket }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    if (!checkSuperAdminAccess(request)) {
      return NextResponse.json(
        { success: false, error: "Apenas o Super Admin pode atualizar chamados." },
        { status: 403 }
      );
    }

    const parsed = await parseRequestBody(request, UpdateTicketSchema);
    if (!parsed.success) return parsed.response;
    const { id, status, adminResponse } = parsed.data;

    const updates: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    if (status && ["open", "in_progress", "resolved", "closed"].includes(status)) {
      updates.status = status;
      if (status === "resolved" || status === "closed") {
        updates.resolved_at = new Date().toISOString();
      }
    }
    if (typeof adminResponse === "string") {
      updates.admin_response = adminResponse.trim();
    }

    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("support_tickets")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, ticket: data });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
