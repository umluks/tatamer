import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { checkTenantReadAccess } from "@/lib/rbac";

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
    if (!tenant) {
      return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
    }

    const now = new Date();
    const currentMonth = String(now.getMonth() + 1).padStart(2, "0");
    const currentDay = String(now.getDate()).padStart(2, "0");

    const { data: students, error } = await supabase
      .from("students")
      .select(`
        id,
        birth_date,
        photo_url,
        status,
        app_users!inner(full_name),
        student_graduations(
          stripes,
          ranks_config(rank_name, belt_color)
        )
      `)
      .eq("tenant_id", tenant.id)
      .eq("status", "active");

    if (error) {
      console.warn("[Birthdays] Erro ao buscar alunos:", error.message);
    }

    const birthdays = (students || [])
      .filter((s: any) => {
        if (!s.birth_date) return false;
        const parts = s.birth_date.split("-");
        return parts[1] === currentMonth;
      })
      .map((s: any) => {
        const parts = s.birth_date.split("-");
        const day = parts[2];
        const isToday = day === currentDay;
        const grad = s.student_graduations?.[0];

        return {
          id: s.id,
          name: s.app_users?.full_name || "Atleta",
          photoUrl: s.photo_url || null,
          birthDay: `${day}/${currentMonth}`,
          dayNumber: parseInt(day, 10),
          isToday,
          rankName: grad?.ranks_config?.rank_name || "Atleta",
          beltColor: grad?.ranks_config?.belt_color || "#FFFFFF",
        };
      })
      .sort((a, b) => a.dayNumber - b.dayNumber);

    return NextResponse.json({
      success: true,
      currentMonth: now.toLocaleString("pt-BR", { month: "long" }),
      birthdays,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
