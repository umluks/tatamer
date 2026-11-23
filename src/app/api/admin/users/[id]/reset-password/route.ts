import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { verifyAdminToken, hashPassword } from "@/lib/authAdmin";

export const dynamic = "force-dynamic";

/**
 * POST /api/admin/users/[id]/reset-password
 * Redefine a senha de acesso de um administrador da plataforma.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = req.cookies.get("fc_superadmin_token")?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
    }

    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: "ID do administrador não fornecido." }, { status: 400 });
    }

    const body = await req.json();
    const { newPassword } = body;

    if (!newPassword || newPassword.length < 6) {
      return NextResponse.json(
        { error: "A nova senha deve ter no mínimo 6 caracteres." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // Verifica se o admin existe
    const { data: admin, error: findError } = await supabase
      .from("platform_admins")
      .select("id, email, full_name")
      .eq("id", id)
      .maybeSingle();

    if (findError || !admin) {
      return NextResponse.json({ error: "Administrador não encontrado." }, { status: 404 });
    }

    const newHash = hashPassword(newPassword);

    const { error: updateError } = await supabase
      .from("platform_admins")
      .update({ password_hash: newHash })
      .eq("id", id);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: `Senha de ${admin.full_name} redefinida com sucesso!`,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Erro interno ao redefinir senha.", details: err.message },
      { status: 500 }
    );
  }
}
