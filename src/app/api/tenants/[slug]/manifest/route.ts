import { NextResponse } from "next/server";
import { AcademyService } from "@/core/services/academyService";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const tenant = await AcademyService.getPublicTenantBySlug(slug);

  const tradeName = tenant?.trade_name || "TATAMER";
  const primaryColor = (tenant?.visual_identity as any)?.primaryColor || "#D9232E";
  const logoUrl = (tenant?.visual_identity as any)?.logoUrl || "/tatamer-icon.svg";
  const iconType = logoUrl.endsWith(".svg") ? "image/svg+xml" : "image/png";

  const manifest = {
    name: tradeName,
    short_name: tradeName.substring(0, 15),
    description: tenant?.description || `Aplicativo oficial da academia ${tradeName}`,
    start_url: `/academia/${slug}`,
    display: "standalone",
    background_color: "#18191C",
    theme_color: primaryColor,
    orientation: "portrait",
    icons: [
      {
        src: logoUrl,
        sizes: "192x192",
        type: iconType,
        purpose: "any maskable",
      },
      {
        src: logoUrl,
        sizes: "512x512",
        type: iconType,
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
