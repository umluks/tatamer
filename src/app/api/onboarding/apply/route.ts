import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AcademyService } from "@/core/services/academyService";
import { generatePixPayload } from "@/lib/pix";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

const PLAN_PRICES: Record<string, { name: string; price: number; formattedPrice: string }> = {
  starter: { name: "Plano Starter", price: 149.0, formattedPrice: "R$ 149,00" },
  pro: { name: "Plano Pro", price: 279.0, formattedPrice: "R$ 279,00" },
  business: { name: "Plano Business", price: 449.0, formattedPrice: "R$ 449,00" },
};

const OnboardingSchema = z.object({
  ownerFullName: z.string().min(3, "Nome do proprietário muito curto"),
  ownerCpf: z.string().min(11, "CPF inválido"),
  ownerEmail: z.string().email("E-mail inválido"),
  ownerPhone: z.string().optional(),
  ownerWhatsapp: z.string().min(8, "WhatsApp obrigatório"),
  ownerPassword: z.string().min(6, "Senha deve ter no mínimo 6 dígitos").optional(),

  academyName: z.string().min(2, "Razão social obrigatória"),
  tradeName: z.string().min(2, "Nome fantasia obrigatório"),
  description: z.string().optional(),
  foundationYear: z.string().optional(),
  estimatedStudentsCount: z.string().optional(),

  street: z.string().optional(),
  number: z.string().optional(),
  complement: z.string().optional(),
  neighborhood: z.string().optional(),
  city: z.string().min(2, "Cidade obrigatória"),
  state: z.string().min(2, "Estado obrigatório"),
  zipCode: z.string().min(8, "CEP obrigatório"),

  primaryColor: z.string().default("#0052FF"),
  secondaryColor: z.string().optional(),
  logoUrl: z.string().optional(),
  coverImageUrl: z.string().optional(),

  instagram: z.string().optional(),
  facebook: z.string().optional(),
  youtube: z.string().optional(),
  website: z.string().optional(),
  commercialWhatsapp: z.string().optional(),
  commercialPhone: z.string().optional(),

  modalities: z.array(z.string()).min(1, "Selecione ao menos uma modalidade"),
  ageGroups: z.array(z.string()).default(["Adulto"]),
  selectedPlan: z.string().default("pro"),
});

export async function POST(request: NextRequest) {
  const rl = checkRateLimit(`onboarding_apply:${getClientIp(request)}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { success: false, error: "Muitas solicitações. Aguarde um minuto e tente novamente." },
      { status: 429 }
    );
  }
  try {
    const body = await request.json();
    const validatedData = OnboardingSchema.parse(body);

    const application = await AcademyService.submitApplication({
      ownerFullName: validatedData.ownerFullName,
      ownerCpf: validatedData.ownerCpf,
      ownerEmail: validatedData.ownerEmail,
      ownerPhone: validatedData.ownerPhone || validatedData.ownerWhatsapp,
      ownerWhatsapp: validatedData.ownerWhatsapp,
      ownerPassword: validatedData.ownerPassword,

      academyName: validatedData.academyName,
      tradeName: validatedData.tradeName,
      description: validatedData.description || "",
      foundationYear: validatedData.foundationYear ? parseInt(validatedData.foundationYear) : undefined,
      estimatedStudentsCount: validatedData.estimatedStudentsCount,

      contactInfo: {
        phone: validatedData.commercialPhone || validatedData.ownerPhone || "",
        whatsapp: validatedData.commercialWhatsapp || validatedData.ownerWhatsapp,
        email: validatedData.ownerEmail,
        address: {
          street: validatedData.street || "",
          number: validatedData.number || "",
          complement: validatedData.complement,
          neighborhood: validatedData.neighborhood || "",
          city: validatedData.city,
          state: validatedData.state,
          zipCode: validatedData.zipCode,
          country: "Brasil",
        },
      },

      visualIdentity: {
        primaryColor: validatedData.primaryColor,
        secondaryColor: validatedData.secondaryColor,
        logoUrl: validatedData.logoUrl,
        coverImageUrl: validatedData.coverImageUrl,
      },

      socialLinks: {
        instagram: validatedData.instagram,
        facebook: validatedData.facebook,
        youtube: validatedData.youtube,
        website: validatedData.website,
      },

      modalities: validatedData.modalities,
      ageGroups: validatedData.ageGroups,
      selectedPlanId: validatedData.selectedPlan,
    });

    const planInfo = PLAN_PRICES[validatedData.selectedPlan.toLowerCase()] || PLAN_PRICES.pro;
    const pixReference = "***";

    const pixPayload = generatePixPayload({
      key: process.env.NEXT_PUBLIC_PIX_KEY || "financeiro@tatamer.com.br",
      receiverName: "TATAMER SaaS",
      city: "SAO PAULO",
      amount: planInfo.price,
      reference: pixReference,
    });

    return NextResponse.json({
      success: true,
      message: "Solicitação registrada com sucesso! Escaneie o QR Code para ativar o plano.",
      applicationId: application.id,
      slug: application.slug,
      plan: {
        id: validatedData.selectedPlan,
        name: planInfo.name,
        price: planInfo.price,
        formattedPrice: planInfo.formattedPrice,
      },
      pix: {
        payload: pixPayload,
        key: process.env.NEXT_PUBLIC_PIX_KEY || "financeiro@tatamer.com.br",
        receiverName: "TATAMER SaaS",
        city: "SAO PAULO",
        amount: planInfo.price,
        reference: pixReference,
      },
    });
  } catch (error: unknown) {
    console.error("Erro na rota de candidatura:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.issues.map((e) => e.message).join(", ") },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Erro interno no servidor." },
      { status: 500 }
    );
  }
}
