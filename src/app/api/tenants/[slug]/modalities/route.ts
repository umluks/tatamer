import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { checkFinancialAccess, checkTenantReadAccess } from "@/lib/rbac";
import { withTenantDb } from "@/lib/db";
import { parseRequestBody } from "@/lib/validation";

const CreateModalitySchema = z.object({
  name: z.string().trim().min(2, "Nome da modalidade é obrigatório."),
  description: z.string().max(500).optional().nullable(),
});

const UpdateModalitySchema = z.object({
  id: z.string().uuid("id da modalidade é obrigatório."),
  name: z.string().trim().min(2).optional().nullable(),
  description: z.string().max(500).optional().nullable(),
  isActive: z.boolean().optional().nullable(),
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
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const modalities = await withTenantDb(tenant.id, async (client) => {
      const { rows } = await client.query(
        `SELECT id, name, description, is_active, created_at
         FROM public.modalities
         WHERE tenant_id = $1
         ORDER BY name ASC`,
        [tenant.id]
      );
      return rows;
    });

    return NextResponse.json({ success: true, modalities });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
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

    const parsed = await parseRequestBody(request, CreateModalitySchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;
    const name = body.name;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const modality = await withTenantDb(tenant.id, async (client) => {
      const { rows } = await client.query(
        `INSERT INTO public.modalities (tenant_id, name, description, is_active)
         VALUES ($1, $2, $3, TRUE)
         RETURNING *`,
        [tenant.id, name, body.description?.trim() || null]
      );
      return rows[0];
    });

    return NextResponse.json({ success: true, modality });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const access = checkFinancialAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 403 });
    }

    const parsed = await parseRequestBody(request, UpdateModalitySchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    const modality = await withTenantDb(tenant.id, async (client) => {
      const { rows } = await client.query(
        `UPDATE public.modalities
         SET name = COALESCE($3, name),
             description = COALESCE($4, description),
             is_active = COALESCE($5, is_active)
         WHERE id = $1 AND tenant_id = $2
         RETURNING *`,
        [
          body.id,
          tenant.id,
          body.name?.trim() || null,
          body.description !== undefined ? body.description?.trim() || null : null,
          body.isActive !== undefined ? Boolean(body.isActive) : null,
        ]
      );
      return rows[0];
    });

    return NextResponse.json({ success: true, modality });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
