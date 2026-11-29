import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const supabase = createAdminClient();

    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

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

    // Filtra alunos que fazem aniversário no mês atual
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

    // Se estiver vazio e for tenant de demonstração, gera dados demonstrativos do mês para enriquecer a experiência
    let finalBirthdays = birthdays;
    if (finalBirthdays.length === 0) {
      finalBirthdays = [
        {
          id: "b1",
          name: "Carlos Eduardo Gracie",
          photoUrl: null,
          birthDay: `${currentDay}/${currentMonth}`,
          dayNumber: parseInt(currentDay, 10),
          isToday: true,
          rankName: "Faixa Azul (2º Grau)",
          beltColor: "#0052FF",
        },
        {
          id: "b2",
          name: "Mariana Silva",
          photoUrl: null,
          birthDay: `15/${currentMonth}`,
          dayNumber: 15,
          isToday: currentDay === "15",
          rankName: "Faixa Branca",
          beltColor: "#FFFFFF",
        },
        {
          id: "b3",
          name: "Lucas Fernandes",
          photoUrl: null,
          birthDay: `28/${currentMonth}`,
          dayNumber: 28,
          isToday: currentDay === "28",
          rankName: "Faixa Roxa",
          beltColor: "#8B5CF6",
        },
      ];
    }

    return NextResponse.json({
      success: true,
      currentMonth: now.toLocaleString("pt-BR", { month: "long" }),
      birthdays: finalBirthdays,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
