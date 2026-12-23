import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AnnouncementService } from "@/core/services/announcementService";
import { createAdminClient } from "@/lib/supabase/server";
import { checkTenantAccess, checkTenantReadAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const CreateAnnouncementSchema = z.object({
  title: z.string().trim().min(2, "Título é obrigatório"),
  content: z.string().trim().min(2, "Conteúdo é obrigatório"),
  targetType: z.enum(["all", "modality", "class"]).default("all"),
  targetId: z.string().uuid().optional().nullable(),
  notifyEmail: z.boolean().optional(),
  notifyWhatsApp: z.boolean().optional(),
});

const UpdateAnnouncementSchema = z.object({
  id: z.string().uuid("ID do aviso inválido"),
  title: z.string().trim().min(2).optional(),
  content: z.string().trim().min(2).optional(),
  targetType: z.enum(["all", "modality", "class"]).optional(),
  targetId: z.string().uuid().optional().nullable(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const access = checkTenantReadAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 401 });
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const announcements = await AnnouncementService.listAnnouncements(tenant.id);
    return NextResponse.json({ success: true, announcements });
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
    const access = checkTenantAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 403 });
    }

    const parsed = await parseRequestBody(request, CreateAnnouncementSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const announcement = await AnnouncementService.createAnnouncement({
      tenantId: tenant.id,
      title: body.title,
      content: body.content,
      targetType: body.targetType,
      targetId: body.targetId || undefined,
      notifyEmail: body.notifyEmail !== false,
      notifyWhatsApp: body.notifyWhatsApp !== false,
    });

    return NextResponse.json({ success: true, announcement });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const access = checkTenantAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 403 });
    }

    const parsed = await parseRequestBody(request, UpdateAnnouncementSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const announcement = await AnnouncementService.updateAnnouncement(tenant.id, body.id, {
      title: body.title,
      content: body.content,
      targetType: body.targetType,
      targetId: body.targetId || undefined,
    });

    return NextResponse.json({ success: true, announcement });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const access = checkTenantAccess(request, slug);
    if (!access.allowed || access.role === "teacher") {
      return NextResponse.json({ success: false, error: "Acesso restrito a administradores da academia." }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, error: "ID do aviso é obrigatório." }, { status: 400 });
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    await AnnouncementService.deleteAnnouncement(tenant.id, id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
