import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { verifyAdminToken, hashPassword, generateTempPassword } from "@/lib/authAdmin";
import { DEFAULT_MODALITIES } from "@/core/services/modalityDefaults";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/tenants/[id]
 * Retorna os detalhes completos da academia para edição no Super Admin:
 * - Dados cadastrais, endereço e identidade visual
 * - Dados do proprietário / administrador principal
 * - Modalidades cadastradas e seus status
 * - Plano de assinatura atual e catálogo de planos disponíveis
 * - Catálogo de modalidades padrão disponíveis
 * Requer autenticação obrigatória de Super Admin.
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = req.cookies.get("fc_superadmin_token")?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: "Acesso não autorizado. É necessário privilégio de Super Admin." }, { status: 401 });
    }

    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: "ID da academia não informado." }, { status: 400 });
    }

    const supabase = createAdminClient();

    // 1. Busca dados da academia com plano de assinatura
    const { data: tenant, error: tenantError } = await supabase
      .from("tenants")
      .select(`
        id,
        slug,
        legal_name,
        trade_name,
        status,
        subscription_plan_id,
        visual_identity,
        contact_info,
        social_links,
        description,
        created_at,
        updated_at,
        subscription_plans (
          id,
          name,
          slug,
          monthly_price,
          max_students,
          max_teachers,
          max_units,
          features
        )
      `)
      .eq("id", id)
      .maybeSingle();

    if (tenantError || !tenant) {
      return NextResponse.json({ error: "Academia não encontrada." }, { status: 404 });
    }

    // 2. Busca o proprietário / administradores da academia
    const { data: userRoles } = await supabase
      .from("user_roles")
      .select(`
        role,
        created_at,
        app_users!inner (
          id,
          full_name,
          email,
          phone,
          cpf,
          status,
          created_at
        )
      `)
      .eq("tenant_id", id)
      .eq("role", "tenant_admin")
      .order("created_at", { ascending: true });

    const admins = (userRoles || []).map((ur: any) => ({
      id: ur.app_users.id,
      fullName: ur.app_users.full_name,
      email: ur.app_users.email,
      phone: ur.app_users.phone || "",
      cpf: ur.app_users.cpf || "",
      status: ur.app_users.status,
      role: ur.role,
      createdAt: ur.app_users.created_at,
    }));

    const primaryOwner = admins[0] || null;

    // 3. Busca modalidades da academia
    const { data: modalitiesList } = await supabase
      .from("modalities")
      .select("id, name, description, is_active, created_at")
      .eq("tenant_id", id)
      .order("name", { ascending: true });

    // 4. Busca todos os planos de assinatura disponíveis
    const { data: availablePlans } = await supabase
      .from("subscription_plans")
      .select("id, name, slug, monthly_price, max_students, max_teachers, max_units, is_active")
      .order("monthly_price", { ascending: true });

    // 5. Catálogo de modalidades padrão
    const defaultModalityCatalog = Object.entries(DEFAULT_MODALITIES).map(([key, item]) => ({
      key,
      name: item.name,
      governingBody: item.governingBody,
      description: item.description,
    }));

    return NextResponse.json({
      success: true,
      tenant,
      owner: primaryOwner,
      admins,
      modalities: modalitiesList || [],
      plans: availablePlans || [],
      defaultModalityCatalog,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Erro interno ao buscar detalhes da academia.", details: err.message },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/admin/tenants/[id]
 * Edita de forma completa a academia:
 * - Dados cadastrais da academia (nome fantasia, razão social, slug, status, descrição)
 * - Plano de assinatura da TATAMER (subscription_plan_id)
 * - Identidade visual (cores, logotipo)
 * - Contatos e endereço completo
 * - Redes sociais
 * - Dados do proprietário (nome, e-mail, telefone, CPF, status e redefinição de senha)
 * - Modalidades oferecidas pela academia (ativação, inclusão e configuração)
 * Requer autorização de Super Admin.
 */
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = req.cookies.get("fc_superadmin_token")?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: "Acesso não autorizado. É necessário privilégio de Super Admin." }, { status: 401 });
    }

    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: "ID da academia não informado." }, { status: 400 });
    }

    const body = await req.json();
    const supabase = createAdminClient();

    // 1. Busca os dados atuais da academia
    const { data: currentTenant, error: findError } = await supabase
      .from("tenants")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (findError || !currentTenant) {
      return NextResponse.json({ error: "Academia não encontrada." }, { status: 404 });
    }

    // 2. Monta payload de atualização da tabela tenants
    const updates: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    // Status da Academia
    if (body.status !== undefined) {
      updates.status = body.status; // 'active' | 'suspended' | 'trial' | 'cancelled'
    }

    // Plano de Assinatura TATAMER
    if (body.subscriptionPlanId !== undefined) {
      updates.subscription_plan_id = body.subscriptionPlanId || null;
    }

    // Dados Cadastrais
    if (body.tradeName !== undefined) updates.trade_name = body.tradeName.trim();
    if (body.legalName !== undefined) updates.legal_name = body.legalName.trim();
    if (body.description !== undefined) updates.description = body.description;

    // Atualização de Slug (com validação de unicidade)
    if (body.slug && body.slug !== currentTenant.slug) {
      const cleanSlug = body.slug.toLowerCase().replace(/[^a-z0-9-]/g, "");
      const { data: existingSlug } = await supabase
        .from("tenants")
        .select("id")
        .eq("slug", cleanSlug)
        .neq("id", id)
        .maybeSingle();

      if (existingSlug) {
        return NextResponse.json(
          { error: "O slug informado já está em uso por outra academia." },
          { status: 409 }
        );
      }
      updates.slug = cleanSlug;
    }

    // Identidade Visual
    if (body.visualIdentity || body.primaryColor || body.secondaryColor || body.logoUrl) {
      const currentVisual = currentTenant.visual_identity || {};
      updates.visual_identity = {
        ...currentVisual,
        ...(body.visualIdentity || {}),
        ...(body.primaryColor ? { primaryColor: body.primaryColor } : {}),
        ...(body.secondaryColor ? { secondaryColor: body.secondaryColor } : {}),
        ...(body.logoUrl !== undefined ? { logoUrl: body.logoUrl } : {}),
      };
    }

    // Contatos e Endereço
    if (
      body.contactInfo ||
      body.phone ||
      body.whatsapp ||
      body.email ||
      body.taxId ||
      body.city ||
      body.state ||
      body.street ||
      body.number ||
      body.neighborhood ||
      body.zipCode
    ) {
      const currentContact = currentTenant.contact_info || {};
      const currentAddress = currentContact.address || {};

      updates.contact_info = {
        ...currentContact,
        ...(body.contactInfo || {}),
        ...(body.phone !== undefined ? { phone: body.phone } : {}),
        ...(body.whatsapp !== undefined ? { whatsapp: body.whatsapp } : {}),
        ...(body.email !== undefined ? { email: body.email } : {}),
        ...(body.taxId !== undefined ? { taxId: body.taxId } : {}),
        address: {
          ...currentAddress,
          ...((body.contactInfo && body.contactInfo.address) || {}),
          ...(body.street !== undefined ? { street: body.street } : {}),
          ...(body.number !== undefined ? { number: body.number } : {}),
          ...(body.complement !== undefined ? { complement: body.complement } : {}),
          ...(body.neighborhood !== undefined ? { neighborhood: body.neighborhood } : {}),
          ...(body.city !== undefined ? { city: body.city } : {}),
          ...(body.state !== undefined ? { state: body.state } : {}),
          ...(body.zipCode !== undefined ? { zipCode: body.zipCode } : {}),
        },
      };
    }

    // Redes Sociais
    if (body.socialLinks || body.instagram || body.facebook || body.website) {
      const currentSocial = currentTenant.social_links || {};
      updates.social_links = {
        ...currentSocial,
        ...(body.socialLinks || {}),
        ...(body.instagram !== undefined ? { instagram: body.instagram } : {}),
        ...(body.facebook !== undefined ? { facebook: body.facebook } : {}),
        ...(body.website !== undefined ? { website: body.website } : {}),
      };
    }

    // 3. Executa o UPDATE no Supabase para a tabela tenants
    const { data: updatedTenant, error: updateError } = await supabase
      .from("tenants")
      .update(updates)
      .eq("id", id)
      .select(`
        *,
        subscription_plans (
          id,
          name,
          slug,
          monthly_price
        )
      `)
      .single();

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    // 4. Edição dos Dados do Proprietário (se fornecido no body)
    let updatedOwner: any = null;
    if (body.owner) {
      const {
        id: ownerId,
        fullName,
        email: ownerEmail,
        phone: ownerPhone,
        cpf: ownerCpf,
        status: ownerStatus,
        password: newPassword,
      } = body.owner;

      const userUpdates: Record<string, any> = {};
      if (fullName) userUpdates.full_name = fullName.trim();
      if (ownerEmail) {
        const cleanEmail = ownerEmail.toLowerCase().trim();
        userUpdates.email = cleanEmail;
      }
      if (ownerPhone !== undefined) userUpdates.phone = ownerPhone ? ownerPhone.trim() : null;
      if (ownerCpf !== undefined) userUpdates.cpf = ownerCpf ? ownerCpf.replace(/\D/g, "") : null;
      if (ownerStatus) userUpdates.status = ownerStatus;
      if (newPassword && newPassword.trim().length >= 6) {
        userUpdates.password_hash = hashPassword(newPassword.trim());
      }

      // Se temos o ID do proprietário, atualizamos diretamente
      if (ownerId) {
        const { data: userSaved, error: userError } = await supabase
          .from("app_users")
          .update(userUpdates)
          .eq("id", ownerId)
          .eq("tenant_id", id)
          .select("id, full_name, email, phone, cpf, status")
          .maybeSingle();

        if (userError) {
          console.error("Erro ao atualizar proprietário:", userError);
        } else {
          updatedOwner = userSaved;
        }
      } else {
        // Se não veio o ID, busca o primeiro administrador cadastrado da academia
        const { data: existingAdminRole } = await supabase
          .from("user_roles")
          .select("user_id")
          .eq("tenant_id", id)
          .eq("role", "tenant_admin")
          .limit(1)
          .maybeSingle();

        if (existingAdminRole?.user_id) {
          const { data: userSaved } = await supabase
            .from("app_users")
            .update(userUpdates)
            .eq("id", existingAdminRole.user_id)
            .select("id, full_name, email, phone, cpf, status")
            .maybeSingle();
          updatedOwner = userSaved;
        } else if (fullName && ownerEmail) {
          // Cria novo administrador caso a academia não possuísse nenhum
          const initialPassword = newPassword && newPassword.trim().length >= 6 ? newPassword.trim() : generateTempPassword(12);
          const { data: createdUser } = await supabase
            .from("app_users")
            .insert({
              tenant_id: id,
              full_name: fullName.trim(),
              email: ownerEmail.toLowerCase().trim(),
              phone: ownerPhone || null,
              cpf: ownerCpf ? ownerCpf.replace(/\D/g, "") : null,
              status: ownerStatus || "active",
              password_hash: hashPassword(initialPassword),
            })
            .select("id, full_name, email, phone, cpf, status")
            .single();

          if (createdUser) {
            await supabase.from("user_roles").insert({
              tenant_id: id,
              user_id: createdUser.id,
              role: "tenant_admin",
            });
            updatedOwner = createdUser;
          }
        }
      }
    }

    // 5. Edição / Sincronização de Modalidades da Academia
    if (Array.isArray(body.modalities)) {
      // body.modalities pode ser uma lista de nomes ou de objetos { name: string, is_active: boolean }
      const incomingList = body.modalities.map((item: any) => {
        if (typeof item === "string") {
          return { name: item.trim(), isActive: true };
        }
        return {
          name: (item.name || "").trim(),
          isActive: item.isActive !== undefined ? item.isActive : item.is_active !== undefined ? item.is_active : true,
          description: item.description,
        };
      }).filter((m: any) => Boolean(m.name));

      // Busca as modalidades atualmente cadastradas no banco
      const { data: currentDbModalities } = await supabase
        .from("modalities")
        .select("id, name, is_active")
        .eq("tenant_id", id);

      const dbMap = new Map((currentDbModalities || []).map((m: any) => [m.name.toLowerCase(), m]));

      for (const item of incomingList) {
        const lowerName = item.name.toLowerCase();
        const existing = dbMap.get(lowerName);

        if (existing) {
          // Atualiza status ativo/inativo se alterado
          if (existing.is_active !== item.isActive) {
            await supabase
              .from("modalities")
              .update({ is_active: item.isActive })
              .eq("id", existing.id);
          }
        } else if (item.isActive) {
          // Modalidade nova: localiza se corresponde a algum padrão do DEFAULT_MODALITIES
          const matchedKey = Object.keys(DEFAULT_MODALITIES).find(
            (k) =>
              DEFAULT_MODALITIES[k].name.toLowerCase() === lowerName ||
              k.toLowerCase() === lowerName ||
              lowerName.includes(k)
          );

          const defaultInfo = matchedKey ? DEFAULT_MODALITIES[matchedKey] : null;
          const modName = defaultInfo ? defaultInfo.name : item.name;
          const modDesc = defaultInfo ? defaultInfo.description : item.description || "Modalidade de artes marciais";

          const { data: newMod } = await supabase
            .from("modalities")
            .insert({
              tenant_id: id,
              name: modName,
              description: modDesc,
              is_active: true,
            })
            .select()
            .single();

          // Provisiona faixas de graduação oficiais se aplicável
          if (newMod && defaultInfo?.ranks) {
            const ranksPayload = defaultInfo.ranks.map((r) => ({
              tenant_id: id,
              modality_id: newMod.id,
              rank_name: r.rankName,
              belt_color: r.beltColor,
              order_index: r.orderIndex,
              min_classes_required: r.minClassesRequired,
              min_months_required: r.minMonthsRequired,
              max_stripes: r.maxStripes,
              is_active: true,
            }));

            await supabase.from("ranks_config").insert(ranksPayload);
          }
        }
      }
    }

    // 6. Retorna resposta completa de sucesso
    return NextResponse.json({
      success: true,
      message: "Academia, proprietário, plano e modalidades atualizados com sucesso!",
      tenant: updatedTenant,
      owner: updatedOwner,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Erro interno ao atualizar academia.", details: err.message },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/tenants/[id]
 * Exclui permanentemente uma academia do sistema e limpa dados associados.
 * Requer autorização de Super Admin.
 */
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = req.cookies.get("fc_superadmin_token")?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: "Acesso não autorizado. É necessário privilégio de Super Admin." }, { status: 401 });
    }

    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: "ID da academia não informado." }, { status: 400 });
    }

    const supabase = createAdminClient();

    // 1. Busca os dados do tenant para saber seu slug
    const { data: tenant, error: findError } = await supabase
      .from("tenants")
      .select("id, slug, trade_name")
      .eq("id", id)
      .maybeSingle();

    if (findError || !tenant) {
      return NextResponse.json({ error: "Academia não encontrada." }, { status: 404 });
    }

    // 2. Remove o tenant da tabela tenants (o ON DELETE CASCADE remove dependências relacionais)
    const { error: deleteError } = await supabase
      .from("tenants")
      .delete()
      .eq("id", id);

    if (deleteError) {
      return NextResponse.json(
        { error: `Erro ao excluir academia: ${deleteError.message}` },
        { status: 500 }
      );
    }

    // 3. Atualiza ou remove também a respectiva candidatura se existir para liberar o slug
    await supabase
      .from("tenant_applications")
      .delete()
      .eq("slug", tenant.slug);

    return NextResponse.json({
      success: true,
      message: `A academia "${tenant.trade_name}" foi excluída permanentemente.`,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Erro interno ao excluir academia.", details: err.message },
      { status: 500 }
    );
  }
}
