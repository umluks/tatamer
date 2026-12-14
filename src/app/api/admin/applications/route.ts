import { NextRequest, NextResponse } from "next/server";
import { AcademyService } from "@/core/services/academyService";
import { checkSuperAdminAccess } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  if (!checkSuperAdminAccess(request)) {
    return NextResponse.json(
      { success: false, error: "Acesso restrito ao Super Admin TATAMER." },
      { status: 403 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") as any;

    const applications = await AcademyService.listApplications(status || undefined);
    return NextResponse.json({ success: true, applications });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
