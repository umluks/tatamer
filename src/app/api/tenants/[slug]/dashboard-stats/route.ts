import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const supabase = createAdminClient();

    const { data: tenant } = await supabase
      .from("tenants")
      .select(`
        id,
        slug,
        trade_name,
        legal_name,
        description,
        contact_info,
        visual_identity,
        subscription_plan_id,
        subscription_plans (
          id,
          name,
          slug,
          monthly_price,
          max_students,
          max_teachers,
          features
        ),
        modalities(id, name, ranks_config(id, rank_name, belt_color, order_index))
      `)
      .eq("slug", slug)
      .single();

    let activeTenant: any = tenant;

    if (!activeTenant && slug === "lucas-dos-anjos-bjj") {
      activeTenant = {
        id: "lucas-dos-anjos-bjj",
        trade_name: "Lucas dos Anjos BJJ",
        legal_name: "Lucas dos Anjos BJJ Ltda",
        description: "Fundada com o propósito inegociável de transformar vidas através da nobre arte marcial, a Lucas dos Anjos BJJ é um centro de excelência técnica, desenvolvimento físico e formação de caráter em São Paulo.",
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
        subscription_plans: {
          id: "pro",
          name: "Plano Pro",
          slug: "pro",
          monthly_price: 279.0,
          max_students: 200,
          max_teachers: 8,
          features: ["Gestão Financeira & Mensalidades", "Emissão de Diplomas em PDF", "Biblioteca de Técnicas", "CRM de Aulas Experimentais"],
        },
        visual_identity: {
          logoUrl: "/tenants/lucas-dos-anjos-bjj/logo.png",
          primaryColor: "#FF2E4D",
          secondaryColor: "#FFFFFF",
          backgroundColor: "#09090B",
        },
        modalities: [
          { id: "mod-bjj", name: "Jiu-Jitsu Gi", ranks_config: [] },
          { id: "mod-nogi", name: "No-Gi", ranks_config: [] },
          { id: "mod-kids", name: "Kids", ranks_config: [] },
        ],
      };
    }

    if (!activeTenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    if (activeTenant.slug === "lucas-dos-anjos-bjj" || slug === "lucas-dos-anjos-bjj") {
      const vi = (activeTenant.visual_identity as any) || {};
      activeTenant.visual_identity = {
        ...vi,
        logoUrl: vi.logoUrl || "/tenants/lucas-dos-anjos-bjj/logo.png",
        primaryColor: vi.primaryColor || "#FF2E4D",
      };
    }

    // 1. Contagem de Alunos
    const { data: students } = await supabase
      .from("students")
      .select("id, status, birth_date, is_minor, app_users(full_name, email)")
      .eq("tenant_id", activeTenant.id);

    const totalStudents = students?.length || 0;
    const activeStudents = students?.filter((s) => s.status === "active").length || 0;
    const inactiveStudents = totalStudents - activeStudents;
    const minorStudents = students?.filter((s) => s.is_minor).length || 0;

    // 2. Aniversariantes do mês atual
    const currentMonth = new Date().getMonth() + 1; // 1-12
    const birthdaysThisMonth = (students || []).filter((s) => {
      if (!s.birth_date) return false;
      const bMonth = parseInt(s.birth_date.split("-")[1], 10);
      return bMonth === currentMonth;
    }).map((s) => ({
      id: s.id,
      fullName: (s as any).app_users?.full_name || "Aluno",
      birthDate: s.birth_date,
    }));

    // 3. Contagem de Professores e Turmas
    const { count: teachersCount } = await supabase
      .from("teachers")
      .select("id", { count: "exact", head: true })
      .eq("tenant_id", activeTenant.id)
      .eq("is_active", true);

    const { count: classesCount } = await supabase
      .from("classes")
      .select("id", { count: "exact", head: true })
      .eq("tenant_id", activeTenant.id)
      .eq("is_active", true);

    // 4. Presenças da semana
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
    const { count: weeklyAttendances } = await supabase
      .from("attendances")
      .select("id", { count: "exact", head: true })
      .eq("tenant_id", activeTenant.id)
      .gte("session_date", oneWeekAgo);

    const subscriptionPlan = activeTenant.subscription_plans || {
      id: "pro",
      name: "Plano Pro",
      slug: "pro",
      monthly_price: 279.0,
      max_students: 200,
      max_teachers: 8,
      status: "active",
    };

    return NextResponse.json({
      success: true,
      tenant: activeTenant,
      subscriptionPlan,
      stats: {
        totalStudents,
        activeStudents,
        inactiveStudents,
        minorStudents,
        teachersCount: teachersCount || 0,
        classesCount: classesCount || 0,
        weeklyAttendances: weeklyAttendances || 0,
        birthdaysThisMonth,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
