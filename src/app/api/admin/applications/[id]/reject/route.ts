import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AcademyService } from "@/core/services/academyService";
import { checkSuperAdminAccess } from "@/lib/rbac";
import { parseRequestBody } from "@/lib/validation";

const RejectApplicationSchema = z.object({
  reason: z.string().trim().max(1000).optional(),
  internalNotes: z.string().trim().max(2000).optional(),
});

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
    const parsed = await parseRequestBody(request, RejectApplicationSchema);
    if (!parsed.success) return parsed.response;
    const { reason, internalNotes } = parsed.data;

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
