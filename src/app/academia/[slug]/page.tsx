import { notFound } from "next/navigation";
import { AcademyService } from "@/core/services/academyService";
import { TenantLandingClient } from "./TenantLandingClient";

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function TenantLandingPage({ params }: Props) {
  const { slug } = await params;
  const tenant = await AcademyService.getPublicTenantBySlug(slug);

  if (!tenant) {
    notFound();
  }

  return <TenantLandingClient tenant={tenant} slug={slug} />;
}
