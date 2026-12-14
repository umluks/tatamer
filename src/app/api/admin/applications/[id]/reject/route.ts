import { NextRequest, NextResponse } from "next/server";
import { AcademyService } from "@/core/services/academyService";
import { checkSuperAdminAccess } from "@/lib/rbac";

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
    const body = await request.json().catch(() => ({}));
    const { reason, internalNotes } = body;

    const result = await AcademyService.updateApplicationStatus(
      id,
      "rejected",
      reason || "Dados cadastrais inconsistentes.",
      internalNotes
    );

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
