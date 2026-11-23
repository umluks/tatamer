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
      .select("id, trade_name, visual_identity")
      .eq("slug", slug)
      .single();

    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    // Busca todos os alunos menores de idade com seus responsáveis e graduações
    const { data: minorStudents, error } = await supabase
      .from("students")
      .select(`
        id,
        birth_date,
        emergency_contact,
        emergency_phone,
        medical_notes,
        status,
        app_users!inner(full_name, email),
        student_graduations(
          stripes,
          graduation_date,
          modalities(name),
          ranks_config(rank_name, belt_color)
        ),
        student_guardians(
          relationship_type,
          guardians(
            id,
            relationship_type,
            app_users(full_name, phone, email)
          )
        ),
        attendances(
          id,
          session_date,
          checked_in_at,
          classes(name)
        ),
        invoices(
          id,
          amount,
          due_date,
          status,
          notes
        )
      `)
      .eq("tenant_id", tenant.id)
      .eq("is_minor", true);

    if (error) throw new Error(error.message);

    return NextResponse.json({
      success: true,
      tenant,
      dependents: minorStudents || [],
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
