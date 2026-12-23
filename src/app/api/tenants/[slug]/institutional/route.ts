import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { checkTenantAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const InstitutionalUpdateSchema = z
  .object({
    tradeName: z.string().trim().min(2).max(150).optional(),
    legalName: z.string().trim().max(200).optional(),
    slogan: z.string().trim().max(250).optional(),
    description: z.string().optional(),
    phone: z.string().trim().max(40).optional(),
    whatsapp: z.string().trim().max(40).optional(),
    email: z.string().trim().email("E-mail inválido.").optional().or(z.literal("")),
    address: z.record(z.string(), z.any()).optional(),
    socialLinks: z.record(z.string(), z.any()).optional(),
    visualIdentity: z
      .object({
        primaryColor: z.string().optional(),
        secondaryColor: z.string().optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const supabase = createAdminClient();

    const { data: tenant, error } = await supabase
      .from("tenants")
      .select("id, slug, trade_name, legal_name, description, slogan, contact_info, social_links, visual_identity")
      .eq("slug", slug)
      .maybeSingle();

    if (error || !tenant) {
      if (slug === "distrito-61") {
        return NextResponse.json({
          success: true,
          tenant: {
            trade_name: "DISTRITO 61",
            legal_name: "DISTRITO 61 — Academia de Lutas",
            slogan: "Disciplina, Técnica e Rendimento no Tatame",
            description: "A DISTRITO 61 — Academia de Lutas é um centro de excelência em artes marciais no Distrito Federal, dedicado à formação técnica de alto nível, disciplina e evolução pessoal através do Jiu-Jitsu Brasileiro.",
            contact_info: {
              phone: "(61) 99999-6161",
              whatsapp: "(61) 99999-6161",
              email: "contato@distrito61.com.br",
              address: {
                street: "SCLN 306 Bloco B",
                number: "Loja 12",
                neighborhood: "Asa Norte",
                city: "Brasília",
                state: "DF",
                zip: "70745-520",
              },
            },
            social_links: {
              instagram: "@distrito61bjj",
            },
            visual_identity: {
              primaryColor: "#C62828",
              secondaryColor: "#111111",
              backgroundColor: "#111111",
              textColor: "#F4F4F1",
              mutedColor: "#979BA6",
              logoUrl: "/tenants/distrito-61/logo.svg",
            },
          },
        });
      }
      return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
    }

    const { whatsapp_config: _wpp, pix_settings: _pix, ...publicContactInfo } =
      (tenant.contact_info as Record<string, any>) || {};

    return NextResponse.json({
      success: true,
      tenant: {
        ...tenant,
        contact_info: publicContactInfo,
      },
    });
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
        { success: false, error: access.error || "Apenas administradores podem atualizar os dados institucionais do tatame." },
        { status: 403 }
      );
    }

    const parsed = await parseRequestBody(request, InstitutionalUpdateSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data;
    const {
      tradeName,
      legalName,
      slogan,
      phone,
      whatsapp,
      email,
      address,
      socialLinks,
      visualIdentity,
    } = body;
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
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase
      .from("tenants")
      .select("id, contact_info, social_links, visual_identity")
      .eq("slug", slug)
      .maybeSingle();

    if (!tenant) {
      return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
    }

    const updates: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    if (tradeName !== undefined) updates.trade_name = tradeName.trim();
    if (legalName !== undefined) updates.legal_name = legalName.trim();
    if (slogan !== undefined) updates.slogan = slogan.trim();
    if (description !== undefined) updates.description = description || null;

    // Atualiza contact_info preservando campos existentes como pix_settings
    const currentContact = (tenant.contact_info as any) || {};
    const updatedContact = {
      ...currentContact,
      ...(phone !== undefined && { phone }),
      ...(whatsapp !== undefined && { whatsapp }),
      ...(email !== undefined && { email }),
      ...(address !== undefined && { address }),
    };
    updates.contact_info = updatedContact;

    // Atualiza social_links
    if (socialLinks !== undefined) {
      updates.social_links = {
        ...((tenant.social_links as any) || {}),
        ...socialLinks,
      };
    }

    // Atualiza visual_identity
    if (visualIdentity && typeof visualIdentity === "object") {
      const currentVisual = (tenant.visual_identity as any) || {};
      updates.visual_identity = {
        ...currentVisual,
        ...visualIdentity,
        primaryColor: visualIdentity.primaryColor ? visualIdentity.primaryColor.toUpperCase() : currentVisual.primaryColor,
        secondaryColor: visualIdentity.secondaryColor ? visualIdentity.secondaryColor.toUpperCase() : currentVisual.secondaryColor,
      };
    }

    const { error: updateError } = await supabase
      .from("tenants")
      .update(updates)
      .eq("id", tenant.id);

    if (updateError) {
      throw new Error(updateError.message);
    }

    return NextResponse.json({
      success: true,
      message: "Dados da academia atualizados com sucesso!",
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
