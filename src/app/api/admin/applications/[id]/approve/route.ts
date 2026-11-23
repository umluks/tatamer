import { NextResponse } from "next/server";
import { AcademyService } from "@/core/services/academyService";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const result = await AcademyService.approveAndProvisionTenant(id);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Erro na aprovação do tenant:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Falha ao aprovar tenant." },
      { status: 500 }
    );
  }
}
