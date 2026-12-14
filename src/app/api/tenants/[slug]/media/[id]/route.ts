import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { withTenantDb } from "@/lib/db";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await params;
    if (!UUID_REGEX.test(id)) {
      return new NextResponse("Not found", { status: 404 });
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase
      .from("tenants")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    if (!tenant) {
      return new NextResponse("Not found", { status: 404 });
    }

    const media = await withTenantDb(tenant.id, async (client) => {
      const { rows } = await client.query(
        `SELECT mime_type, data, file_name
         FROM public.tenant_media
         WHERE id = $1 AND tenant_id = $2`,
        [id, tenant.id]
      );
      return rows[0] || null;
    });

    if (!media) {
      return new NextResponse("Not found", { status: 404 });
    }

    const headers: Record<string, string> = {
      "Content-Type": media.mime_type,
      "Cache-Control": "public, max-age=86400",
      "X-Content-Type-Options": "nosniff",
    };

    if (media.mime_type === "image/svg+xml") {
      headers["Content-Security-Policy"] = "sandbox; default-src 'none'; style-src 'unsafe-inline'";
    }

    return new NextResponse(media.data, {
      status: 200,
      headers,
    });
  } catch {
    return new NextResponse("Internal error", { status: 500 });
  }
}
