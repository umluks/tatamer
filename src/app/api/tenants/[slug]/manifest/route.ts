import { NextResponse } from "next/server";
import { AcademyService } from "@/core/services/academyService";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const tenant = await AcademyService.getPublicTenantBySlug(slug);

  const tradeName = tenant?.trade_name || "Fight Academy";
  const primaryColor = (tenant?.visual_identity as any)?.primaryColor || "#FF2E4D";

  const manifest = {
    name: tradeName,
    short_name: tradeName.substring(0, 15),
    description: tenant?.description || `Aplicativo oficial da academia ${tradeName}`,
    start_url: `/academia/${slug}`,
    display: "standalone",
    background_color: "#09090B",
    theme_color: primaryColor,
    orientation: "portrait",
    icons: [
      {
        src: (tenant?.visual_identity as any)?.logoUrl || "/favicon.ico",
        sizes: "192x192",
        type: "image/png",
        purpose: "any maskable",
      },
      {
        src: (tenant?.visual_identity as any)?.logoUrl || "/favicon.ico",
        sizes: "512x512",
        type: "image/png",
        purpose: "any maskable",
      },
    ],
  };

  return NextResponse.json(manifest, {
    headers: {
      "Content-Type": "application/manifest+json",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
