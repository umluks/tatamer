import { NextRequest, NextResponse } from "next/server";
import { verifyAdminToken } from "@/lib/authAdmin";
import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get("fc_superadmin_token")?.value;

    if (!token) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    const session = verifyAdminToken(token);
    if (!session) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    let avatarUrl = session.avatarUrl || null;
    try {
      const supabase = createAdminClient();
      const { data: adminRecord } = await supabase
        .from("platform_admins")
        .select("avatar_url, full_name, email")
        .eq("id", session.id)
        .maybeSingle();

      if (adminRecord?.avatar_url) {
        avatarUrl = adminRecord.avatar_url;
      }
    } catch {
      // Fallback gracioso para a sessão
    }

    return NextResponse.json({
      authenticated: true,
      admin: {
        id: session.id,
        email: session.email,
        fullName: session.fullName,
        avatarUrl,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ authenticated: false, error: err.message }, { status: 500 });
  }
}
