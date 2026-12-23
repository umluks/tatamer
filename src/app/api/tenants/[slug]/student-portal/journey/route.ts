import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { checkStudentAccess } from "@/lib/rbac";
import { withTenantDb } from "@/lib/db";
import { parseRequestBody } from "@/lib/validation";

const AddJourneyGraduationSchema = z.object({
  studentId: z.string().uuid("studentId inválido.").optional(),
  rankId: z.string().uuid("rankId inválido."),
  stripes: z.coerce.number().int().min(0).max(10).optional().default(0),
  graduationDate: z.string().trim().min(8).optional(),
  certificateUrl: z.string().trim().max(500).optional().nullable(),
  instructorName: z.string().trim().max(150).optional().nullable(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const parsed = await parseRequestBody(req, AddJourneyGraduationSchema);
    if (!parsed.success) return parsed.response;
    const { studentId, rankId, stripes, graduationDate, certificateUrl, instructorName } = parsed.data;

    const access = checkStudentAccess(req, slug, studentId);
    if (!access.allowed) {
      return NextResponse.json({ error: access.error }, { status: 401 });
    }

    const targetStudentId = access.role === "student" ? access.studentId : studentId;
    if (!targetStudentId || !rankId) {
      return NextResponse.json({ error: "Aluno e Faixa são obrigatórios." }, { status: 400 });
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ error: "Academia não encontrada." }, { status: 404 });

    const { data: rank } = await supabase
      .from("ranks_config")
      .select("id, modality_id, rank_name, max_stripes")
      .eq("id", rankId)
      .eq("tenant_id", tenant.id)
      .single();

    if (!rank) return NextResponse.json({ error: "Faixa não encontrada nesta academia." }, { status: 404 });

    const maxAllowedStripes = typeof rank.max_stripes === "number" ? rank.max_stripes : 4;
    const clampedStripes = Math.min(Math.max(Number(stripes) || 0, 0), maxAllowedStripes);

    const graduation = await withTenantDb(tenant.id, async (client) => {
      const { rows } = await client.query(
        `INSERT INTO public.student_graduations (
           tenant_id, student_id, modality_id, rank_id, stripes,
           graduation_date, certificate_url, instructor_name
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id, stripes, graduation_date, certificate_url, instructor_name`,
        [
          tenant.id,
          targetStudentId,
          rank.modality_id,
          rank.id,
          clampedStripes,
          graduationDate || new Date().toISOString().split("T")[0],
          certificateUrl || null,
          instructorName?.trim() || null,
        ]
      );
      const inserted = rows[0];
      const { rows: fullRows } = await client.query(
        `SELECT sg.id, sg.stripes, sg.graduation_date, sg.certificate_url, sg.instructor_name,
                m.name AS modality_name, r.rank_name, r.belt_color
         FROM public.student_graduations sg
         LEFT JOIN public.modalities m ON m.id = sg.modality_id
         LEFT JOIN public.ranks_config r ON r.id = sg.rank_id
         WHERE sg.id = $1`,
        [inserted.id]
      );
      const g = fullRows[0];
      return {
        id: g.id,
        stripes: g.stripes,
        graduation_date: g.graduation_date,
        certificate_url: g.certificate_url,
        instructor_name: g.instructor_name,
        modalities: g.modality_name ? { name: g.modality_name } : null,
        ranks_config: g.rank_name ? { rank_name: g.rank_name, belt_color: g.belt_color } : null,
      };
    });

    return NextResponse.json({ success: true, graduation });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const { searchParams } = new URL(req.url);
    const graduationId = searchParams.get("id");
    const studentId = searchParams.get("studentId");

    const access = checkStudentAccess(req, slug, studentId);
    if (!access.allowed) {
      return NextResponse.json({ error: access.error }, { status: 401 });
    }

    if (!graduationId) {
      return NextResponse.json({ error: "ID da graduação é obrigatório." }, { status: 400 });
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ error: "Academia não encontrada." }, { status: 404 });

    const targetStudentId = access.role === "student" ? access.studentId : studentId;

    await withTenantDb(tenant.id, async (client) => {
      const paramsList: any[] = [graduationId, tenant.id];
      let filter = "";
      if (targetStudentId) {
        paramsList.push(targetStudentId);
        filter = ` AND student_id = $3`;
      }
      const { rowCount } = await client.query(
        `DELETE FROM public.student_graduations WHERE id = $1 AND tenant_id = $2 ${filter}`,
        paramsList
      );
      if (!rowCount) throw new Error("Registro de graduação não encontrado.");
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}
