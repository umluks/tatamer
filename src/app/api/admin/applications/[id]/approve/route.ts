import { NextRequest, NextResponse } from "next/server";
import { AcademyService } from "@/core/services/academyService";
import { checkSuperAdminAccess } from "@/lib/rbac";
import { verifyAdminToken } from "@/lib/authAdmin";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!checkSuperAdminAccess(request)) {
    return NextResponse.json(
      { success: false, error: "Acesso restrito ao Super Admin TATAMER." },
      { status: 403 }
    );
  }

  try {
    const { id } = await params;
    const token = request.cookies.get("fc_superadmin_token")?.value;
    const session = token ? verifyAdminToken(token) : null;
    const result = await AcademyService.approveAndProvisionTenant(id, session?.id);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Erro na aprovação do tenant:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Falha ao aprovar tenant." },
      { status: 500 }
    );
  }
}
