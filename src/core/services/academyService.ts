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
    const lucasDosAnjosFallback = {
      id: "lucas-dos-anjos-bjj",
      slug: "lucas-dos-anjos-bjj",
      trade_name: "Lucas dos Anjos BJJ",
      legal_name: "Lucas dos Anjos BJJ Ltda",
      description: "Fundada com o propósito inegociável de transformar vidas através da nobre arte marcial, a Lucas dos Anjos BJJ é um centro de excelência técnica, desenvolvimento físico e formação de caráter em São Paulo.\n\nNossa metodologia combina o refinamento milenar do Jiu-Jitsu Brasileiro tradicional com quimono, o dinamismo do No-Gi (Submission Grappling) e os fundamentos indispensáveis da Defesa Pessoal real. Acreditamos que o tatame é uma escola para a vida: ensinamos respeito, disciplina, resiliência e cooperação mútua para alunos a partir de 4 anos no programa Kids até veteranos e competidores de elite.\n\nTodo o nosso sistema de graduações, tempos mínimos de carência e critérios pedagógicos segue rigorosamente as diretrizes da CBJJ e IBJJF, garantindo uma evolução técnica sólida, transparente e respeitosa aos preceitos da Arte Suave.",
      visual_identity: {
        logoUrl: "/tenants/lucas-dos-anjos-bjj/logo.png",
        primaryColor: "#FF2E4D",
        secondaryColor: "#FFFFFF",
        backgroundColor: "#09090B",
      },
      contact_info: {
        phone: "(11) 98765-4321",
        email: "contato@lucasdosanjosbjj.com.br",
        address: {
          street: "Avenida Paulista",
          number: "1578",
          neighborhood: "Bela Vista",
          city: "São Paulo",
          state: "SP",
          zip: "01310-200",
        },
      },
      social_links: {
        instagram: "@lucasdosanjosbjj",
      },
      modalities: [
        {
          id: "mod-bjj-1",
          name: "Jiu-Jitsu Gi (Tradicional)",
          description: "Treinamento técnico tradicional com quimono, defesa pessoal, quedas e fundamentos da Arte Suave conforme regras oficiais da CBJJ/IBJJF.",
          summary: "Arte marcial milenar aperfeiçoada no Brasil, fundamentada no uso de alavancas e técnica para superar força bruta. Desenvolve raciocínio tático sob pressão, controle corporal e disciplina com quimono oficial.",
          focus: [
            "Alavancas articulares e estrangulamentos eficientes",
            "Passagem e controle de guarda no solo",
            "Defesa pessoal e quedas técnicas",
          ],
          governingBody: "CBJJ / IBJJF",
        },
        {
          id: "mod-nogi-2",
          name: "No-Gi (Submission Grappling)",
          description: "Luta agarrada sem quimono focada em wrestling, transições rápidas, controle posicional e finalizações dinâmicas.",
          summary: "Combate veloz sem tecido de quimono praticado com rashguard. Prioriza wrestling, entradas explosivas de queda, controle corporal com pegadas anatômicas e sistema moderno de ataques a pernas e pés.",
          focus: [
            "Wrestling e scrambles de alta intensidade",
            "Ataques rápidos a pernas (Leg Locks)",
            "Transições fluidas de solo",
          ],
          governingBody: "ADCC & Divisão No-Gi IBJJF",
        },
        {
          id: "mod-kids-3",
          name: "Kids (4 a 15 anos)",
          description: "Metodologia lúdica e disciplinar para desenvolvimento psicomotor, respeito mútuo, autoconfiança e sistema oficial de faixas infantis.",
          summary: "Programa pedagógico exclusivo para crianças e adolescentes. Ensina defesa pessoal não violenta anti-bullying, coordenação motora, foco nos estudos e respeito com o sistema oficial de faixas infantis da CBJJ.",
          focus: [
            "Coordenação motora e amortecimento de quedas",
            "Defesa pessoal inteligente e postura anti-bullying",
            "Disciplina, respeito e espírito de equipe",
          ],
          governingBody: "Normas Infantojuvenis CBJJ / IBJJF",
        },
      ],
      classes: [
        {
          id: "cls-1",
          name: "Jiu-Jitsu Matinal (Adulto)",
          age_group: "Adulto",
          skill_level: "Todos os Níveis",
          teachers: { id: "tch-1", app_users: { full_name: "Professor Lucas dos Anjos" } },
          class_schedules: [
            { day_of_week: 1, start_time: "07:00", end_time: "08:15" },
            { day_of_week: 3, start_time: "07:00", end_time: "08:15" },
            { day_of_week: 5, start_time: "07:00", end_time: "08:15" },
          ],
        },
        {
          id: "cls-2",
          name: "Jiu-Jitsu Kids & Juvenil",
          age_group: "Kids",
          skill_level: "Iniciante / Intermediário",
          teachers: { id: "tch-1", app_users: { full_name: "Professor Lucas dos Anjos" } },
          class_schedules: [
            { day_of_week: 2, start_time: "17:30", end_time: "18:30" },
            { day_of_week: 4, start_time: "17:30", end_time: "18:30" },
          ],
        },
        {
          id: "cls-3",
          name: "Jiu-Jitsu Noturno & Sparring Avançado",
          age_group: "Adulto",
          skill_level: "Graduados & Competição",
          teachers: { id: "tch-1", app_users: { full_name: "Professor Lucas dos Anjos" } },
          class_schedules: [
            { day_of_week: 1, start_time: "19:30", end_time: "21:00" },
            { day_of_week: 2, start_time: "19:30", end_time: "21:00" },
            { day_of_week: 3, start_time: "19:30", end_time: "21:00" },
            { day_of_week: 4, start_time: "19:30", end_time: "21:00" },
            { day_of_week: 5, start_time: "19:30", end_time: "21:00" },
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
        if (slug === "lucas-dos-anjos-bjj") {
          return lucasDosAnjosFallback;
        }
        return null;
      }

      // Se for Lucas dos Anjos BJJ, garante a identidade visual oficial do projeto gráfico
      if (slug === "lucas-dos-anjos-bjj") {
        const vi = (tenant.visual_identity as any) || {};
        tenant.visual_identity = {
          ...vi,
          logoUrl: vi.logoUrl || vi.logo_url || "/tenants/lucas-dos-anjos-bjj/logo.png",
          primaryColor: vi.primaryColor || "#FF2E4D",
          secondaryColor: vi.secondaryColor || "#FFFFFF",
          backgroundColor: vi.backgroundColor || "#09090B",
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
      if (slug === "lucas-dos-anjos-bjj") {
        return lucasDosAnjosFallback;
      }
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

        let logoUrl = visualIdentity.logoUrl || visualIdentity.logo_url || "";
        if (!logoUrl && t.slug === "lucas-dos-anjos-bjj") {
          logoUrl = "/tenants/lucas-dos-anjos-bjj/logo.png";
        }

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
          primaryColor: visualIdentity.primaryColor || "#FF334B",
          isOfficial: t.slug === "lucas-dos-anjos-bjj",
        };
      });
    } catch (e) {
      console.warn("Erro ao buscar tenants ativos:", e);
      return [];
    }
  }
}
