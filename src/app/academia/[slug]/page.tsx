import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AcademyService } from "@/core/services/academyService";
import { TenantLandingClient } from "./TenantLandingClient";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const tenant = await AcademyService.getPublicTenantBySlug(slug);
  if (!tenant) {
    return {
      title: "Academia não encontrada | TATAMER",
    };
  }

  const title = `${tenant.trade_name || tenant.legal_name} — Artes Marciais | TATAMER`;
  const description =
    tenant.description?.slice(0, 160) ||
    `Conheça as modalidades, horários de treino e agende sua aula experimental na ${tenant.trade_name}.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
    },
  };
}

export default async function TenantLandingPage({ params }: Props) {
  const { slug } = await params;
  const tenant = await AcademyService.getPublicTenantBySlug(slug);

  if (!tenant) {
    notFound();
  }

  return <TenantLandingClient tenant={tenant} slug={slug} />;
}
