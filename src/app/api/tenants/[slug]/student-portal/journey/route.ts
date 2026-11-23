import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const body = await req.json();
    const { studentId, rankId, stripes, graduationDate, certificateUrl } = body;

    if (!studentId || !rankId) {
      return NextResponse.json({ error: "Aluno e Faixa são obrigatórios." }, { status: 400 });
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).single();
    if (!tenant) return NextResponse.json({ error: "Academia não encontrada." }, { status: 404 });

    // Busca a modalidade correspondente ao rank
    const { data: rank } = await supabase
      .from("ranks_config")
      .select("id, modality_id, rank_name")
      .eq("id", rankId)
      .single();

    if (!rank) return NextResponse.json({ error: "Faixa não encontrada." }, { status: 404 });

    // Registra a nova graduação da jornada do aluno
    const { data: graduation, error } = await supabase
      .from("student_graduations")
      .insert({
        tenant_id: tenant.id,
        student_id: studentId,
        modality_id: rank.modality_id,
        rank_id: rank.id,
        stripes: Math.min(Math.max(Number(stripes) || 0, 0), 6),
        graduation_date: graduationDate || new Date().toISOString().split("T")[0],
        certificate_url: certificateUrl || null,
      })
      .select(`
        id,
        stripes,
        graduation_date,
        certificate_url,
        modalities(name),
        ranks_config(rank_name, belt_color)
      `)
      .single();

    if (error) {
      return NextResponse.json({ error: `Erro ao salvar graduação: ${error.message}` }, { status: 400 });
    }

    return NextResponse.json({ success: true, graduation });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
