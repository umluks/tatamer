import { createAdminClient } from "@/lib/supabase/server";
import { TenantApplicationInput, ApplicationStatus } from "@/types/tenant.types";
import { DEFAULT_MODALITIES } from "./modalityDefaults";
import { slugify } from "@/lib/utils";
import { EmailService } from "./emailService";
import { hashPassword } from "@/lib/authAdmin";

export class AcademyService {
  /**
   * Registra uma nova solicitação de cadastro vinda da Landing Page comercial.
   */
  static async submitApplication(input: TenantApplicationInput) {
    const supabase = createAdminClient();
    const baseSlug = input.slug || slugify(input.tradeName || input.academyName);

    // Garante unicidade do slug
    let finalSlug = baseSlug;
    const { data: existingApp } = await supabase
      .from("tenant_applications")
      .select("id")
      .eq("slug", finalSlug)
      .maybeSingle();

    if (existingApp) {
      finalSlug = `${baseSlug}-${Math.floor(1000 + Math.random() * 9000)}`;
    }

    // Resolve o ID do plano (aceita slug 'starter', 'pro' ou UUID direto)
    let finalPlanId: string | null = null;
    if (input.selectedPlanId) {
      const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.selectedPlanId);
      if (isUUID) {
        finalPlanId = input.selectedPlanId;
      } else {
        const { data: planData } = await supabase
          .from("subscription_plans")
          .select("id")
          .eq("slug", input.selectedPlanId.toLowerCase())
          .maybeSingle();

        if (planData) {
          finalPlanId = planData.id;
        }
      }
    }

    // Fallback: se não resolveu, busca o plano padrão 'starter'
    if (!finalPlanId) {
      const { data: defaultPlan } = await supabase
        .from("subscription_plans")
        .select("id")
        .eq("slug", "starter")
        .maybeSingle();
      if (defaultPlan) finalPlanId = defaultPlan.id;
    }

    const ownerPassword = input.ownerPassword ? input.ownerPassword.trim() : "Brasil123";
    const passwordHash = hashPassword(ownerPassword);

    const { data, error } = await supabase
      .from("tenant_applications")
      .insert({
        owner_name: input.ownerFullName,
        owner_cpf: input.ownerCpf.replace(/\D/g, ""),
        owner_email: input.ownerEmail.toLowerCase().trim(),
        owner_phone: input.ownerPhone,
        owner_whatsapp: input.ownerWhatsapp,
        password_hash: passwordHash,
        academy_name: input.academyName,
        trade_name: input.tradeName,
        slug: finalSlug,
        description: input.description,
        foundation_year: input.foundationYear || null,
        estimated_students: input.estimatedStudentsCount || null,
        address: input.contactInfo.address,
        contact_info: {
          phone: input.contactInfo.phone,
          whatsapp: input.contactInfo.whatsapp,
          email: input.contactInfo.email,
        },
        visual_identity: input.visualIdentity,
        social_links: input.socialLinks,
        modalities: input.modalities,
        age_groups: input.ageGroups,
        selected_plan_id: finalPlanId,
        status: "pending" as ApplicationStatus,
      })
      .select()
      .single();

    if (error) {
      console.error("Erro ao registrar solicitação de academia:", error);
      throw new Error(`Falha ao registrar candidatura: ${error.message}`);
    }

    // Dispara e-mail de confirmação de cadastro recebido
    try {
      await EmailService.sendApplicationReceivedEmail({
        ownerName: input.ownerFullName,
        ownerEmail: input.ownerEmail,
        tradeName: input.tradeName || input.academyName,
        academyName: input.academyName,
        slug: data.slug,
        modalities: input.modalities,
        planName: input.selectedPlanId ? `Plano ${input.selectedPlanId.toUpperCase()}` : undefined,
      });
    } catch (emailErr) {
      console.warn("[AcademyService] Aviso ao enviar e-mail de cadastro recebido:", emailErr);
    }

    return data;
  }

  /**
   * Lista solicitações para o painel do Super Admin.
   * Executa autocura e sincronização: se houver solicitação 'pending' cujo tenant já esteja ativo, sincroniza como 'approved'.
   */
  static async listApplications(status?: ApplicationStatus) {
    const supabase = createAdminClient();

    // Sincronização automática com tenants já existentes e ativos
    try {
      const { data: activeTenants } = await supabase
        .from("tenants")
        .select("slug, status")
        .eq("status", "active");

      if (activeTenants && activeTenants.length > 0) {
        const activeSlugs = activeTenants.map((t) => t.slug);
        await supabase
          .from("tenant_applications")
          .update({
            status: "approved",
            reviewed_at: new Date().toISOString(),
          })
          .in("slug", activeSlugs)
          .eq("status", "pending");
      }
    } catch (syncErr) {
      console.warn("Aviso na sincronização de candidaturas ativas:", syncErr);
    }

    let query = supabase
      .from("tenant_applications")
      .select("*, subscription_plans(name, monthly_price)")
      .order("created_at", { ascending: false });

    if (status) {
      query = query.eq("status", status);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return data || [];
  }

  /**
   * Aprovação e Provisionamento Idempotente do Tenant.
   */
  static async approveAndProvisionTenant(applicationId: string, reviewedByAdminId?: string) {
    const supabase = createAdminClient();

    // 1. Busca a solicitação
    const { data: app, error: appError } = await supabase
      .from("tenant_applications")
      .select("*")
      .eq("id", applicationId)
      .single();

    if (appError || !app) {
      throw new Error("Solicitação não encontrada.");
    }

    if (app.status === "approved") {
      // Idempotência: Se já foi aprovada, retorna o tenant existente
      const { data: existingTenant } = await supabase
        .from("tenants")
        .select("*")
        .eq("slug", app.slug)
        .maybeSingle();

      return { success: true, message: "Academia já provisionada anteriormente.", tenant: existingTenant };
    }

    // 2. Criação ou recuperação idempotente do Tenant
    let tenant: any = null;
    const { data: existingTenant } = await supabase
      .from("tenants")
      .select("*")
      .eq("slug", app.slug)
      .maybeSingle();

    if (existingTenant) {
      tenant = existingTenant;
    } else {
      const { data: newTenant, error: tenantError } = await supabase
        .from("tenants")
        .insert({
          slug: app.slug,
          legal_name: app.academy_name,
          trade_name: app.trade_name,
          status: "active",
          subscription_plan_id: app.selected_plan_id,
          visual_identity: app.visual_identity,
          contact_info: {
            address: app.address,
            ...app.contact_info,
          },
          social_links: app.social_links,
          description: app.description,
        })
        .select()
        .single();

      if (tenantError || !newTenant) {
        throw new Error(`Erro ao criar tenant: ${tenantError?.message}`);
      }
      tenant = newTenant;
    }

    // 3. Criação ou recuperação idempotente do Usuário Administrador da Academia
    let adminUser: any = null;
    const { data: existingUser } = await supabase
      .from("app_users")
      .select("*")
      .eq("tenant_id", tenant.id)
      .eq("email", app.owner_email)
      .maybeSingle();

    const targetPasswordHash = (app as any).password_hash || hashPassword("Brasil123");

    if (existingUser) {
      adminUser = existingUser;
      if (!adminUser.password_hash) {
        await supabase
          .from("app_users")
          .update({ password_hash: targetPasswordHash })
          .eq("id", adminUser.id);
      }
    } else {
      const { data: newUser, error: userError } = await supabase
        .from("app_users")
        .insert({
          tenant_id: tenant.id,
          email: app.owner_email,
          full_name: app.owner_name,
          cpf: app.owner_cpf,
          phone: app.owner_whatsapp || app.owner_phone,
          password_hash: targetPasswordHash,
          status: "active",
        })
        .select()
        .single();

      if (userError || !newUser) {
        throw new Error(`Erro ao criar administrador do tenant: ${userError?.message}`);
      }
      adminUser = newUser;
    }

    // 4. Atribuição de Perfil Tenant Admin (Idempotente)
    const { data: existingRole } = await supabase
      .from("user_roles")
      .select("id")
      .eq("tenant_id", tenant.id)
      .eq("user_id", adminUser.id)
      .eq("role", "tenant_admin")
      .maybeSingle();

    if (!existingRole) {
      await supabase.from("user_roles").insert({
        tenant_id: tenant.id,
        user_id: adminUser.id,
        role: "tenant_admin",
      });
    }

    // 5. Provisionamento das Modalidades e Faixas Pré-configuradas
    const selectedModalities = (app.modalities as string[]) || ["jiu-jitsu"];

    for (const modKey of selectedModalities) {
      const defaultMod = DEFAULT_MODALITIES[modKey] || {
        name: modKey.toUpperCase(),
        description: "Modalidade de artes marciais",
        ranks: [
          { rankName: "Iniciante", beltColor: "#FFFFFF", orderIndex: 1, minClassesRequired: 30, minMonthsRequired: 3, maxStripes: 0 },
          { rankName: "Avançado", beltColor: "#000000", orderIndex: 2, minClassesRequired: 100, minMonthsRequired: 12, maxStripes: 0 },
        ],
      };

      // Verifica se a modalidade já foi provisionada (idempotência)
      let createdMod: any = null;
      const { data: existingMod } = await supabase
        .from("modalities")
        .select("id")
        .eq("tenant_id", tenant.id)
        .eq("name", defaultMod.name)
        .maybeSingle();

      if (existingMod) {
        createdMod = existingMod;
      } else {
        const { data: newMod } = await supabase
          .from("modalities")
          .insert({
            tenant_id: tenant.id,
            name: defaultMod.name,
            description: defaultMod.description,
            is_active: true,
          })
          .select()
          .single();
        createdMod = newMod;
      }

      if (createdMod && defaultMod.ranks) {
        const { count } = await supabase
          .from("ranks_config")
          .select("id", { count: "exact", head: true })
          .eq("tenant_id", tenant.id)
          .eq("modality_id", createdMod.id);

        if (!count || count === 0) {
          const ranksPayload = defaultMod.ranks.map((r) => ({
            tenant_id: tenant.id,
            modality_id: createdMod.id,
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

    // 6. Atualiza o status da candidatura para 'approved'
    await supabase
      .from("tenant_applications")
      .update({
        status: "approved",
        reviewed_by: reviewedByAdminId || null,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", applicationId);

    // 7. Registro de Auditoria
    await supabase.from("audit_logs").insert({
      tenant_id: tenant.id,
      user_id: adminUser.id,
      action: "TENANT_PROVISIONED",
      resource: "tenants",
      payload: {
        tenantId: tenant.id,
        applicationId,
        ownerEmail: app.owner_email,
        slug: tenant.slug,
      },
    });

    // 8. Dispara e-mail informando que a academia está aprovada e ativa
    try {
      await EmailService.sendAcademyApprovedEmail({
        ownerName: app.owner_name,
        ownerEmail: app.owner_email,
        tradeName: tenant.trade_name || app.trade_name,
        academyName: tenant.legal_name || app.academy_name,
        slug: tenant.slug,
        tenantId: tenant.id,
      });
    } catch (emailErr) {
      console.warn("[AcademyService] Aviso ao enviar e-mail de academia aprovada:", emailErr);
    }

    return {
      success: true,
      message: "Academia provisionada com sucesso!",
      tenant,
      adminUser,
    };
  }

  /**
   * Rejeita ou solicita correções em uma solicitação.
   */
  static async updateApplicationStatus(
    applicationId: string,
    status: "rejected" | "needs_correction" | "in_review",
    reason?: string,
    internalNotes?: string
  ) {
    const supabase = createAdminClient();

    const { error } = await supabase
      .from("tenant_applications")
      .update({
        status,
        rejection_reason: reason || null,
        internal_notes: internalNotes || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", applicationId);

    if (error) throw new Error(error.message);
    return { success: true };
  }

  /**
   * Busca dados públicos de um tenant pelo slug (para a Landing Page pública da academia).
   */
  static async getPublicTenantBySlug(slug: string) {
    const distrito61Fallback = {
      id: "distrito-61",
      slug: "distrito-61",
      trade_name: "DISTRITO 61",
      legal_name: "DISTRITO 61 — Academia de Lutas",
      description: "A DISTRITO 61 — Academia de Lutas é um centro de excelência em artes marciais no Distrito Federal, dedicado à formação técnica de alto nível, disciplina e evolução pessoal através do Jiu-Jitsu Brasileiro.\n\nNossa metodologia combina o rigor técnico da Arte Suave com preparação física moderna e acompanhamento próximo dos atletas, desde o primeiro dia de treino na faixa branca até a faixa preta. O tatame é nosso espaço de superação diária, onde cultivamos respeito mútuo, consistência e mentalidade vencedora.",
      visual_identity: {
        logoUrl: "/tenants/distrito-61/logo.svg",
        primaryColor: "#C62828",
        secondaryColor: "#111111",
        backgroundColor: "#111111",
        textColor: "#F5F5F5",
        mutedColor: "#777777",
      },
      contact_info: {
        phone: "(61) 98158-0353",
        whatsapp: "61981580353",
        email: "contato@distrito61.com.br",
        address: {
          street: "SCLS 410 Bloco C",
          number: "32",
          neighborhood: "Asa Sul",
          city: "Brasília",
          state: "DF",
          zip: "70276-530",
        },
      },
      social_links: {
        instagram: "@distrito61lutas",
        whatsapp: "https://wa.me/5561981580353",
      },
      modalities: [
        {
          id: "mod-d61-bjj",
          name: "Jiu-Jitsu",
          description: "Arte suave com quimono, defesa pessoal, quedas, alavancas e finalizações com o Professor Rafael Martins (Faixa Preta 2º Grau).",
          summary: "Metodologia estruturada para todos os níveis, da faixa branca à faixa preta. Foco em técnica refinada, controle corporal e disciplina no tatame.",
          focus: [
            "Defesa pessoal e quedas técnicas",
            "Controle de solo e transições",
            "Finalizações e alavancas articulares eficientes",
            "Condicionamento físico e disciplina marcial",
          ],
          governingBody: "CBJJ / IBJJF",
        },
      ],
      classes: [
        {
          id: "cls-d61-principal",
          name: "Jiu-Jitsu — Turma Principal",
          age_group: "Adulto",
          skill_level: "Todos os Níveis",
          teachers: { id: "tch-rafael-martins", app_users: { full_name: "Professor Rafael Martins (Faixa Preta 2º Grau)" } },
          class_schedules: [
            { day_of_week: 1, start_time: "19:30", end_time: "21:00" },
            { day_of_week: 2, start_time: "19:30", end_time: "21:00" },
            { day_of_week: 3, start_time: "19:30", end_time: "21:00" },
            { day_of_week: 4, start_time: "19:30", end_time: "21:00" },
            { day_of_week: 5, start_time: "19:30", end_time: "21:00" },
            { day_of_week: 6, start_time: "10:00", end_time: "11:30" },
          ],
        },
      ],
    };

    try {
      const supabase = createAdminClient();

      const { data: tenant, error } = await supabase
        .from("tenants")
        .select(`
          id,
          slug,
          trade_name,
          legal_name,
          description,
          visual_identity,
          contact_info,
          social_links,
          modalities(id, name, description),
          classes(
            id,
            name,
            age_group,
            skill_level,
            teachers(id, app_users(full_name)),
            class_schedules(day_of_week, start_time, end_time)
          )
        `)
        .eq("slug", slug)
        .eq("status", "active")
        .single();

      if (error || !tenant) {
        if (slug === "distrito-61") {
          return distrito61Fallback;
        }
        return null;
      }

      // Se for Distrito 61, assegura a identidade visual Black + Red + White e logo oficial
      if (slug === "distrito-61") {
        const vi = (tenant.visual_identity as any) || {};
        tenant.visual_identity = {
          ...vi,
          logoUrl: vi.logoUrl || vi.logo_url || "/tenants/distrito-61/logo.svg",
          primaryColor: vi.primaryColor || "#C62828",
          secondaryColor: vi.secondaryColor || "#111111",
          backgroundColor: vi.backgroundColor || "#111111",
          textColor: vi.textColor || "#F5F5F5",
          mutedColor: vi.mutedColor || "#777777",
        };
      }

      // Garante que o telefone do proprietário esteja presente em contact_info
      const ci = (tenant.contact_info as any) || {};
      if (!ci.whatsapp && !ci.phone) {
        const { data: adminUser } = await supabase
          .from("app_users")
          .select("phone")
          .eq("tenant_id", tenant.id)
          .not("phone", "is", null)
          .order("created_at", { ascending: true })
          .limit(1)
          .maybeSingle();

        if (adminUser?.phone) {
          tenant.contact_info = {
            ...ci,
            whatsapp: adminUser.phone,
            phone: adminUser.phone,
          };
        }
      }

      return tenant;
    } catch {
      return null;
    }
  }

  /**
   * Busca lista de academias ativas cadastradas para a vitrine/slide público da Home.
   * Retorna única e exclusivamente as academias reais cadastradas no sistema com status 'active'.
   */
  static async getPublicActiveTenants() {
    try {
      const supabase = createAdminClient();
      const { data, error } = await supabase
        .from("tenants")
        .select(`
          id,
          slug,
          trade_name,
          legal_name,
          description,
          visual_identity,
          contact_info,
          modalities(name)
        `)
        .eq("status", "active")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Erro ao buscar tenants ativos no banco:", error);
        return [];
      }

      if (!data || data.length === 0) {
        return [];
      }

      return data.map((t: any) => {
        const visualIdentity = (t.visual_identity as any) || {};
        const contactInfo = (t.contact_info as any) || {};
        const address = contactInfo.address || {};
        const modalitiesList = Array.isArray(t.modalities)
          ? t.modalities.map((m: any) => m.name).filter(Boolean)
          : [];

        const logoUrl = visualIdentity.logoUrl || visualIdentity.logo_url || "";

        return {
          id: t.id,
          slug: t.slug,
          trade_name: t.trade_name || t.legal_name,
          legal_name: t.legal_name,
          description: t.description || "Academia credenciada à plataforma FightCore.",
          modalities: modalitiesList.length > 0 ? modalitiesList : ["Artes Marciais"],
          city: address.city || contactInfo.city || "Brasil",
          state: address.state || contactInfo.state || "BR",
          logoUrl,
          primaryColor: visualIdentity.primaryColor || "#FFC107",
          isOfficial: false,
        };
      });
    } catch (e) {
      console.warn("Erro ao buscar tenants ativos:", e);
      return [];
    }
  }
}
