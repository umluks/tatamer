import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { checkStudentAccess } from "@/lib/rbac";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const access = checkStudentAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json(
        { success: false, error: access.error || "Autenticação necessária para exportar dados (LGPD)." },
        { status: 401 }
      );
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase
      .from("tenants")
      .select("id, trade_name, slug")
      .eq("slug", slug)
      .maybeSingle();

    if (!tenant) {
      return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
    }

    const requestedStudentId = new URL(request.url).searchParams.get("studentId");

    let studentQuery = supabase
      .from("students")
      .select(
        `
        id, user_id, birth_date, gender, is_minor, status, emergency_contact, emergency_phone, medical_notes, created_at,
        app_users(id, full_name, email, phone, cpf)
      `
      )
      .eq("tenant_id", tenant.id);

    if (access.role === "student") {
      studentQuery = studentQuery.eq("user_id", access.userId);
    } else if (requestedStudentId) {
      studentQuery = studentQuery.eq("id", requestedStudentId);
    }

    const { data: student } = await studentQuery.maybeSingle();
    if (!student) {
      return NextResponse.json({ success: false, error: "Atleta não encontrado." }, { status: 404 });
    }

    if (access.role === "guardian") {
      const { data: link } = await supabase
        .from("student_guardians")
        .select("id, guardians!inner(user_id)")
        .eq("student_id", student.id)
        .eq("guardians.user_id", access.userId)
        .maybeSingle();

      if (!link) {
        return NextResponse.json(
          { success: false, error: "Acesso negado aos dados deste atleta." },
          { status: 403 }
        );
      }
    }

    const [attendancesRes, graduationsRes, invoicesRes, consentsRes] = await Promise.all([
      supabase
        .from("attendances")
        .select("id, class_id, check_in_date, checkin_method, status, created_at")
        .eq("tenant_id", tenant.id)
        .eq("student_id", student.id)
        .order("check_in_date", { ascending: false }),
      supabase
        .from("student_graduations")
        .select("id, modality_id, current_rank_id, current_stripes, graduation_date, notes")
        .eq("tenant_id", tenant.id)
        .eq("student_id", student.id)
        .order("graduation_date", { ascending: false }),
      supabase
        .from("invoices")
        .select("id, amount, discount_amount, due_date, paid_at, status, payment_method, notes")
        .eq("tenant_id", tenant.id)
        .eq("student_id", student.id)
        .order("due_date", { ascending: false }),
      supabase
        .from("legal_consents")
        .select("id, document_type, document_version, accepted_at")
        .eq("tenant_id", tenant.id)
        .eq("user_id", (student as any).user_id),
    ]);

    const payload = {
      exportedAt: new Date().toISOString(),
      lgpdNotice: "Exportação de dados pessoais conforme Art. 18 da Lei nº 13.709/2018 (LGPD).",
      academy: {
        tradeName: tenant.trade_name,
        slug: tenant.slug,
      },
      profile: student,
      attendances: attendancesRes.data || [],
      graduations: graduationsRes.data || [],
      invoices: invoicesRes.data || [],
      legalConsents: consentsRes.data || [],
    };

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="lgpd-dados-atleta-${slug}.json"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Erro ao exportar dados LGPD." },
      { status: 500 }
    );
  }
}
