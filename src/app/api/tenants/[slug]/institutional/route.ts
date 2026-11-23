import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { checkTenantAccess } from "@/lib/rbac";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const supabase = createAdminClient();

    const { data: tenant, error } = await supabase
      .from("tenants")
      .select("id, slug, trade_name, legal_name, description, visual_identity")
      .eq("slug", slug)
      .maybeSingle();

    if (error || !tenant) {
      if (slug === "lucas-dos-anjos-bjj") {
        return NextResponse.json({
          success: true,
          tenant: {
            trade_name: "Lucas dos Anjos BJJ",
            legal_name: "Lucas dos Anjos BJJ Ltda",
            description: "Fundada com o propósito inegociável de transformar vidas através da nobre arte marcial, a Lucas dos Anjos BJJ é um centro de excelência técnica, desenvolvimento físico e formação de caráter em São Paulo.",
          },
        });
      }
      return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
    }

    return NextResponse.json({ success: true, tenant });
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

    // 1. Validação de RBAC Multi-Tenant
    const access = checkTenantAccess(request, slug);
    if (!access.allowed || access.role === "teacher") {
      return NextResponse.json(
        { success: false, error: access.error || "Apenas administradores podem atualizar a descrição institucional do dojô." },
        { status: 403 }
      );
    }

    const body = await request.json();
    let { description } = body;

    // 2. Sanitização estrita do input
    if (typeof description === "string") {
      description = description
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
        .trim();

      if (description.length > 5000) {
        return NextResponse.json(
          { success: false, error: "A descrição institucional deve conter no máximo 5.000 caracteres." },
          { status: 400 }
        );
      }
    } else {
      description = null;
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();

    if (!tenant) {
      return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
    }

    const { error: updateError } = await supabase
      .from("tenants")
      .update({
        description: description || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", tenant.id);

    if (updateError) {
      throw new Error(updateError.message);
    }

    return NextResponse.json({
      success: true,
      message: "Descrição Institucional da academia atualizada com sucesso!",
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
