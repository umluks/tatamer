export type TenantStatus = 
  | "pending_review"  // Em análise pelo Super Admin
  | "active"          // Aprovada e operando
  | "trial"           // Período de teste
  | "suspended"       // Suspensa administrativamente ou por inadimplência SaaS
  | "cancelled";      // Cancelada

export type ApplicationStatus =
  | "pending"         // Aguardando análise
  | "in_review"       // Em análise
  | "needs_correction"// Aguardando correções do proprietário
  | "approved"        // Aprovada e provisionada
  | "rejected";       // Rejeitada

export interface VisualIdentity {
  primaryColor: string;
  secondaryColor?: string;
  logoUrl?: string;
  coverImageUrl?: string;
  galleryImages?: string[];
  bannerText?: string;
  themeMode?: "default" | "custom" | "extracted";
  extractedPalette?: {
    primaryColor: string;
    secondaryColor: string;
    surfaceAccent?: string;
    allCandidates?: string[];
  };
}

export interface ContactInfo {
  phone: string;
  whatsapp: string;
  email: string;
  address: {
    street: string;
    number: string;
    complement?: string;
    neighborhood: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
}

export interface SocialLinks {
  instagram?: string; // @perfil ou URL completa
  facebook?: string;
  youtube?: string;
  tiktok?: string;
  website?: string;
}

export interface TenantApplicationInput {
  // Proprietário
  ownerFullName: string;
  ownerCpf: string;
  ownerEmail: string;
  ownerPhone: string;
  ownerWhatsapp: string;
  ownerPassword?: string;

  // Academia
  academyName: string;
  tradeName: string;
  slug?: string;
  description: string;
  foundationYear?: number;
  estimatedStudentsCount?: string;
  contactInfo: ContactInfo;

  // Identidade Visual
  visualIdentity: VisualIdentity;

  // Redes Sociais
  socialLinks: SocialLinks;

  // Configurações
  modalities: string[];
  ageGroups: string[];
  selectedPlanId: string;
}
