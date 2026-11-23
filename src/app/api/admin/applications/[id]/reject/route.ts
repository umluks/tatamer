import { NextResponse } from "next/server";
import { AcademyService } from "@/core/services/academyService";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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
