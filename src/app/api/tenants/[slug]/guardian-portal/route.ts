import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { checkGuardianAccess } from "@/lib/rbac";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const access = checkGuardianAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 401 });
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase
      .from("tenants")
      .select("id, trade_name, visual_identity")
      .eq("slug", slug)
      .single();

    if (!tenant) {
      return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
    }

    let dependentStudentIds: string[] | null = null;
    if (access.role === "guardian" && access.guardianId) {
      const { data: links } = await supabase
        .from("student_guardians")
        .select("student_id")
        .eq("tenant_id", tenant.id)
        .eq("guardian_id", access.guardianId);
      dependentStudentIds = (links || []).map((l: any) => l.student_id);
      if (dependentStudentIds.length === 0) {
        return NextResponse.json({ success: true, tenant, dependents: [] });
      }
    }

    let query = supabase
      .from("students")
      .select(`
        id,
        birth_date,
        emergency_contact,
        emergency_phone,
        medical_notes,
        photo_url,
        status,
        app_users!inner(full_name, email),
        student_graduations(
          stripes,
          graduation_date,
          modalities(name),
          ranks_config(rank_name, belt_color)
        ),
        student_guardians(
          can_pickup,
          financial_responsible,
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

    if (dependentStudentIds) {
      query = query.in("id", dependentStudentIds);
    } else if (access.role === "student" && access.studentId) {
      query = query.eq("id", access.studentId);
    }

    const { data: minorStudents, error } = await query;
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
