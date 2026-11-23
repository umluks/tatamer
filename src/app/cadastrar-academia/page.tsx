"use client";

import { useState } from "react";
import Link from "next/link";
import { FightCoreLogo } from "@/components/ui/FightCoreLogo";
import { 
  ArrowLeft, 
  ArrowRight, 
  CheckCircle2, 
  Building2, 
  User, 
  Palette, 
  Share2, 
  CreditCard,
  AlertCircle,
  Upload,
  Image as ImageIcon,
  Trash2,
  Link2,
  QrCode,
  ShieldCheck,
  Sparkles,
  Copy,
  Check,
  MapPin,
  Loader2
} from "lucide-react";
import { formatCpf, maskCpf, maskPhone, maskCep, maskEmail } from "@/lib/utils";
import { QRCodeDisplay } from "@/components/ui/QRCodeDisplay";
import { generatePixPayload } from "@/lib/pix";
import { TermsAndPrivacyModal } from "@/components/legal/TermsAndPrivacyModal";

export default function CadastrarAcademiaPage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isLegalModalOpen, setIsLegalModalOpen] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<"terms" | "privacy">("terms");
  const [errorMessage, setErrorMessage] = useState("");
  const [logoMode, setLogoMode] = useState<"upload" | "url">("upload");
  const [logoFileName, setLogoFileName] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [onboardingResponse, setOnboardingResponse] = useState<{
    applicationId?: string;
    slug?: string;
    plan?: { id: string; name: string; price: number; formattedPrice: string };
    pix?: { payload: string; key: string; receiverName: string; city: string; amount: number; reference: string };
  } | null>(null);

  const handleLogoFileUpload = (file: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrorMessage("Por favor, selecione um arquivo de imagem válido (PNG, SVG, WEBP ou JPEG).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage("O arquivo do logotipo deve ter no máximo 5MB.");
      return;
    }
    setErrorMessage("");
    setLogoFileName(file.name);

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setFormData((prev) => ({ ...prev, logoUrl: dataUrl }));
    };
    reader.readAsDataURL(file);
  };

  // Estados e Consulta Automática de Endereço via CEP
  const [isLoadingCep, setIsLoadingCep] = useState(false);
  const [cepFeedback, setCepFeedback] = useState<string | null>(null);

  const handleCepChange = async (value: string) => {
    const masked = maskCep(value);
    setFormData((prev) => ({ ...prev, zipCode: masked }));

    const cleanCep = masked.replace(/\D/g, "");
    if (cleanCep.length === 8) {
      setIsLoadingCep(true);
      setCepFeedback("Buscando endereço pelo CEP...");
      try {
        const res = await fetch(`/api/cep/${cleanCep}`);
        const data = await res.json();
        if (data.success) {
          setFormData((prev) => ({
            ...prev,
            street: data.street || prev.street,
            neighborhood: data.neighborhood || prev.neighborhood,
            city: data.city || prev.city,
            state: data.state || prev.state,
            complement: data.complement || prev.complement,
          }));
          setCepFeedback("✓ Endereço preenchido automaticamente!");
          setTimeout(() => setCepFeedback(null), 4000);
        } else {
          setCepFeedback("CEP não localizado. Por favor, preencha manualmente.");
        }
      } catch {
        setCepFeedback("Não foi possível autocompletar. Preencha manualmente.");
      } finally {
        setIsLoadingCep(false);
      }
    } else {
      setCepFeedback(null);
    }
  };

  // Formulário State
  const [formData, setFormData] = useState({
    // Etapa 1: Proprietário
    ownerFullName: "",
    ownerCpf: "",
    ownerEmail: "",
    ownerPhone: "",
    ownerWhatsapp: "",
    ownerPassword: "",
    ownerPasswordConfirm: "",

    // Etapa 2: Academia
    academyName: "",
    tradeName: "",
    description: "",
    foundationYear: "",
    estimatedStudentsCount: "Até 50 alunos",
    street: "",
    number: "",
    complement: "",
    neighborhood: "",
    city: "",
    state: "SP",
    zipCode: "",

    // Etapa 3: Identidade Visual
    primaryColor: "#0052FF",
    secondaryColor: "#00D2FF",
    logoUrl: "",
    coverImageUrl: "",

    // Etapa 4: Redes Sociais & Contato
    instagram: "",
    facebook: "",
    youtube: "",
    website: "",
    commercialWhatsapp: "",
    commercialPhone: "",

    // Etapa 5: Modalidades e Faixas Etárias
    modalities: ["jiu-jitsu"] as string[],
    ageGroups: ["Adulto", "Kids"] as string[],

    // Etapa 6: Plano
    selectedPlan: "pro",
    termsAccepted: false,
    privacyAccepted: false,
  });

  const availableModalities = [
    {
      id: "jiu-jitsu",
      label: "Jiu-Jitsu Brasileiro (BJJ)",
      summary: "Arte suave focada em luta de chão, alavancas, transições de guarda e finalizações com quimono.",
      governingBody: "CBJJ / IBJJF",
    },
    {
      id: "no-gi",
      label: "No-Gi (Submission Grappling)",
      summary: "Luta agarrada veloz sem quimono (rashguard), com ênfase em wrestling, scrambles e leg locks modernos.",
      governingBody: "ADCC & Divisão No-Gi IBJJF",
    },
    {
      id: "kids",
      label: "Jiu-Jitsu Kids & Juvenil",
      summary: "Metodologia lúdico-pedagógica de 4 a 15 anos com defesa pessoal anti-bullying e faixas infantis oficiais.",
      governingBody: "Normas Infantojuvenis CBJJ",
    },
    {
      id: "muay-thai",
      label: "Muay Thai Tradicional",
      summary: "Arte das 8 armas: trocação contundente com punhos, cotovelos, joelhos, caneladas e clinch tailandês.",
      governingBody: "CBKB & WMC",
    },
    {
      id: "judo",
      label: "Judô Olímpico",
      summary: "Caminho suave: projeções cinematográficas, pegadas de kumi-kata e controle de imobilização no solo.",
      governingBody: "CBJ / IJF",
    },
    {
      id: "boxe",
      label: "Boxe Tradicional",
      summary: "Nobre arte: jogo de pernas refinado, esquivas, controle milimétrico de distância e socos precisos.",
      governingBody: "CBBoxe & IBA",
    },
    {
      id: "karate",
      label: "Karatê Tradicional",
      summary: "Caminho das mãos vazias: golpes rápidos e secos, katas formais rigorosos e formação moral e honra.",
      governingBody: "CBK / WKF",
    },
    {
      id: "mma",
      label: "MMA (Mixed Martial Arts)",
      summary: "Artes marciais mistas: integração tática completa de striking, wrestling na grade e grappling no solo.",
      governingBody: "CABMMA / IMMAF",
    },
    {
      id: "taekwondo",
      label: "Taekwondo Olímpico (WT)",
      summary: "Caminho dos pés e das mãos: chutes giratórios, pontuação eletrônica, agilidade e flexibilidade.",
      governingBody: "CBTKD & World Taekwondo (WT)",
    },
    {
      id: "kickboxing",
      label: "Kickboxing (K-1 & Low Kicks)",
      summary: "Fusão de boxe inglês com chutes velozes de karatê e muay thai, combinações rítmicas e explosivas.",
      governingBody: "CBKB & WAKO",
    },
    {
      id: "wrestling",
      label: "Wrestling (Luta Olímpica)",
      summary: "Domínio de quedas, takedowns explosivos (Double Leg, Single Leg) e controle no tapete.",
      governingBody: "CBW & United World Wrestling (UWW)",
    },
    {
      id: "capoeira",
      label: "Capoeira (Regional & Angola)",
      summary: "Patrimônio marcial brasileiro com ginga, golpes circulares imprevisíveis, acrobacias e musicalidade.",
      governingBody: "CBC & Entidades Tradicionais",
    },
    {
      id: "kung-fu",
      label: "Kung Fu / Wushu & Sanda",
      summary: "Tradição milenar chinesa de formas animais, armas tradicionais e combate esportivo chinês (Sanda).",
      governingBody: "CBKW & IWUF",
    },
    {
      id: "luta-livre",
      label: "Luta Livre Esportiva Brasileira",
      summary: "Grappling nacional veloz sem quimono, guilhotinas agressivas, chaves de perna e pressão corporal.",
      governingBody: "CBLLE",
    },
    {
      id: "krav-maga",
      label: "Krav Maga & Defesa Pessoal",
      summary: "Sistema israelense focado em sobrevivência urbana, neutralização rápida, desarmes e fuga de perigo.",
      governingBody: "Federações Oficiais de Krav Maga",
    },
    {
      id: "aikido",
      label: "Aikido Tradicional (Aikikai)",
      summary: "Harmonia da energia: redirecionamento de força, torções articulares suaves e rolamentos seguros.",
      governingBody: "Confederação Brasileira de Aikido & Aikikai",
    },
  ];

  const handleNext = () => {
    setErrorMessage("");

    // Validações básicas por etapa
    if (currentStep === 1) {
      if (!formData.ownerFullName || !formData.ownerCpf || !formData.ownerEmail || !formData.ownerWhatsapp) {
        setErrorMessage("Por favor, preencha todos os campos obrigatórios do proprietário.");
        return;
      }
      if (formData.ownerPassword && formData.ownerPassword !== formData.ownerPasswordConfirm) {
        setErrorMessage("As senhas informadas não coincidem.");
        return;
      }
    }

    if (currentStep === 2) {
      if (!formData.academyName || !formData.tradeName || !formData.city || !formData.zipCode) {
        setErrorMessage("Preencha o nome da academia, cidade e CEP.");
        return;
      }
    }

    if (currentStep === 5) {
      if (formData.modalities.length === 0) {
        setErrorMessage("Selecione ao menos uma modalidade oferecida pela sua academia.");
        return;
      }
    }

    if (currentStep < 6) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const toggleModality = (id: string) => {
    setFormData((prev) => ({
      ...prev,
      modalities: prev.modalities.includes(id)
        ? prev.modalities.filter((m) => m !== id)
        : [...prev.modalities, id],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!formData.termsAccepted || !formData.privacyAccepted) {
      setErrorMessage("É necessário aceitar os Termos de Uso e a Política de Privacidade para continuar.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/onboarding/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Ocorreu um erro ao processar sua solicitação.");
      }

      setOnboardingResponse(result);
      setIsSuccess(true);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Erro desconhecido ao enviar cadastro.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-slate-100 flex flex-col justify-between selection:bg-[#FF2E4D] selection:text-white">
      {/* Top Header */}
      <header className="border-b border-[#24242F] bg-[#09090B]/85 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-2 text-zinc-300 hover:text-white transition-colors">
            <ArrowLeft className="w-4 h-4 text-red-500" />
            <span className="text-sm font-semibold">Voltar para o início</span>
          </Link>
          <Link href="/" title="Voltar para a página inicial" className="hover:opacity-90 transition-opacity">
            <FightCoreLogo variant="horizontal" size="sm" showTagline={false} />
          </Link>
        </div>
      </header>

      {/* Conteúdo Central */}
      <main className={`${isSuccess ? "max-w-xl" : "max-w-3xl"} w-full mx-auto px-4 py-8 sm:py-10 flex-1`}>
        {isSuccess ? (
          (() => {
            const planDetails: Record<string, { name: string; price: number; formattedPrice: string; limit: string }> = {
              starter: { name: "Plano Starter", price: 149.0, formattedPrice: "R$ 149,00", limit: "Até 60 alunos" },
              pro: { name: "Plano Pro", price: 279.0, formattedPrice: "R$ 279,00", limit: "Até 200 alunos" },
              business: { name: "Plano Business", price: 449.0, formattedPrice: "R$ 449,00", limit: "Até 500 alunos" },
            };
            const currentPlan = onboardingResponse?.plan || planDetails[formData.selectedPlan] || planDetails.pro;
            const currentPixPayload =
              onboardingResponse?.pix?.payload ||
              generatePixPayload({
                key: process.env.NEXT_PUBLIC_PIX_KEY || "financeiro@fightcore.com.br",
                receiverName: "FightCore SaaS",
                city: "SAO PAULO",
                amount: currentPlan.price,
                reference: `FC${(formData.tradeName || "ONBOARD").replace(/[^a-zA-Z0-9]/g, "").slice(0, 8).toUpperCase()}`,
              });

            return (
              <div className="bg-[#14141A] border border-red-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden backdrop-blur-xl">
                {/* Efeito luminoso de fundo */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-[#FF2E4D]/10 rounded-full blur-3xl pointer-events-none" />

                {/* Header Enxuto de Pagamento */}
                <div className="text-center mb-6">
                  <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-950/60 border border-emerald-500/40 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-3">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Cadastro Concluído</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black text-white">
                    Pague via PIX para Ativar
                  </h1>
                  <p className="mt-1 text-zinc-300 text-xs sm:text-sm">
                    {formData.tradeName || formData.academyName} • <strong className="text-cyan-400">{currentPlan.name}</strong>
                  </p>
                </div>

                {/* Destaque do Valor Exato do Plano Escolhido */}
                <div className="mb-6 p-4 rounded-2xl bg-[#0D0D11] border border-[#24242F] text-center flex items-center justify-between px-6">
                  <div className="text-left">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Plano Selecionado</p>
                    <p className="text-sm font-bold text-white">{currentPlan.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Valor do PIX</p>
                    <p className="text-2xl font-black text-emerald-400">{currentPlan.formattedPrice}</p>
                  </div>
                </div>

                {/* Exibição Central do QR Code e Copia e Cola com Valor do Plano */}
                <div className="bg-[#0D0D11] border border-red-500/20 rounded-2xl p-5 sm:p-6 flex flex-col items-center">
                  <QRCodeDisplay
                    value={currentPixPayload}
                    size={240}
                    title="QR Code PIX com Valor Definido"
                    subtitle="Aponte a câmera do aplicativo do seu banco para escanear"
                  />
                  <p className="mt-4 text-[11px] text-zinc-400 text-center">
                    O valor de <strong className="text-emerald-400">{currentPlan.formattedPrice}</strong> já está embutido no QR Code.
                  </p>
                </div>

                {/* Botão de Conclusão / Voltar */}
                <div className="mt-6 text-center">
                  <Link
                    href="/"
                    className="inline-flex items-center justify-center w-full px-6 py-3 rounded-xl bg-[#FF2E4D] hover:bg-[#E02442] active:bg-red-700 text-white font-bold text-sm shadow-sm transition-all active:scale-[0.98]"
                  >
                    <span>Concluir e Voltar ao Início</span>
                  </Link>
                </div>
              </div>
            );
          })()
        ) : (
          <div className="bg-[#14141A] border border-[#24242F] rounded-3xl p-6 sm:p-10 shadow-xl">
            {/* Header do Stepper Elegante */}
            <div className="mb-8 pb-6 border-b border-[#24242F]">
              <div className="flex items-center justify-between text-xs text-zinc-400 font-bold uppercase tracking-wider mb-3">
                <span className="text-[#FF2E4D] flex items-center space-x-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Credenciamento de Academia &bull; Etapa {currentStep} de 6</span>
                </span>
                <span className="text-white">
                  {currentStep === 1 && "1. Mestre / Responsável"}
                  {currentStep === 2 && "2. Dojô & Endereço"}
                  {currentStep === 3 && "3. Identidade Visual & Cores"}
                  {currentStep === 4 && "4. Redes & Atendimento"}
                  {currentStep === 5 && "5. Modalidades & Tatame"}
                  {currentStep === 6 && "6. Plano & Ativação"}
                </span>
              </div>

              {/* Steps pills no desktop */}
              <div className="hidden sm:grid grid-cols-6 gap-2 mb-3">
                {[
                  { n: 1, label: "Mestre" },
                  { n: 2, label: "Dojô" },
                  { n: 3, label: "Visual" },
                  { n: 4, label: "Contatos" },
                  { n: 5, label: "Modalidades" },
                  { n: 6, label: "Plano" },
                ].map((s) => (
                  <div
                    key={s.n}
                    className={`flex items-center space-x-2 p-2 rounded-xl border text-xs font-bold transition-all ${
                      currentStep === s.n
                        ? "bg-[#FF2E4D]/15 border-[#FF2E4D] text-white"
                        : currentStep > s.n
                        ? "bg-emerald-950/40 border-emerald-800 text-emerald-400"
                        : "bg-[#0D0D11] border-[#24242F] text-zinc-500"
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                        currentStep === s.n
                          ? "bg-[#FF2E4D] text-white"
                          : currentStep > s.n
                          ? "bg-emerald-500 text-black"
                          : "bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {currentStep > s.n ? "✓" : s.n}
                    </span>
                    <span className="truncate">{s.label}</span>
                  </div>
                ))}
              </div>

              <div className="w-full h-2 bg-zinc-800/80 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#FF2E4D] to-[#E02442] transition-all duration-300 shadow-sm"
                  style={{ width: `${(currentStep / 6) * 100}%` }}
                />
              </div>
            </div>

            {errorMessage && (
              <div className="mb-6 p-4 rounded-xl bg-red-950/40 border border-red-500/50 flex items-center space-x-3 text-red-200 text-xs">
                <AlertCircle className="w-5 h-5 shrink-0 text-red-400" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* ETAPA 1: PROPRIETÁRIO */}
              {currentStep === 1 && (
                <div className="space-y-4">
                  <div className="mb-2">
                    <div className="flex items-center space-x-2 text-[#FF2E4D] mb-1">
                      <User className="w-5 h-5" />
                      <h2 className="text-lg font-bold text-white">Dados do Mestre ou Responsável pelo Dojô</h2>
                    </div>
                    <p className="text-xs text-zinc-400">
                      Você será o administrador principal do dojô com acesso seguro e irrestrito ao painel de gestão.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">Nome Completo *</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Carlos Silva Gracie"
                      className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                      value={formData.ownerFullName}
                      onChange={(e) => setFormData({ ...formData, ownerFullName: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">CPF *</label>
                      <input
                        type="text"
                        required
                        placeholder="000.000.000-00"
                        maxLength={14}
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-red-500"
                        value={formData.ownerCpf}
                        onChange={(e) => setFormData({ ...formData, ownerCpf: maskCpf(e.target.value) })}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">E-mail Profissional *</label>
                      <input
                        type="email"
                        required
                        placeholder="carlos@academia.com.br"
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-red-500"
                        value={formData.ownerEmail}
                        onChange={(e) => setFormData({ ...formData, ownerEmail: maskEmail(e.target.value) })}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">WhatsApp para Contato *</label>
                      <input
                        type="tel"
                        required
                        placeholder="(11) 99999-9999"
                        maxLength={15}
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-red-500"
                        value={formData.ownerWhatsapp}
                        onChange={(e) => setFormData({ ...formData, ownerWhatsapp: maskPhone(e.target.value) })}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Telefone Fixo (Opcional)</label>
                      <input
                        type="tel"
                        placeholder="(11) 3333-3333"
                        maxLength={15}
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-red-500"
                        value={formData.ownerPhone}
                        onChange={(e) => setFormData({ ...formData, ownerPhone: maskPhone(e.target.value) })}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Senha de Acesso *</label>
                      <input
                        type="password"
                        required
                        placeholder="Mínimo 8 caracteres"
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                        value={formData.ownerPassword}
                        onChange={(e) => setFormData({ ...formData, ownerPassword: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Confirmar Senha *</label>
                      <input
                        type="password"
                        required
                        placeholder="Repita sua senha"
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                        value={formData.ownerPasswordConfirm}
                        onChange={(e) => setFormData({ ...formData, ownerPasswordConfirm: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* ETAPA 2: ACADEMIA */}
              {currentStep === 2 && (
                <div className="space-y-4">
                  <div className="mb-2">
                    <div className="flex items-center space-x-2 text-[#FF2E4D] mb-1">
                      <Building2 className="w-5 h-5" />
                      <h2 className="text-lg font-bold text-white">Estrutura & Localização do Dojô</h2>
                    </div>
                    <p className="text-xs text-zinc-400">
                      Essas informações serão exibidas na sua Landing Page pública para novos alunos do seu bairro.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Razão Social / Nome Oficial *</label>
                      <input
                        type="text"
                        required
                        placeholder="Alpha Fight Academy LTDA"
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                        value={formData.academyName}
                        onChange={(e) => setFormData({ ...formData, academyName: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Nome Fantasia Comercial *</label>
                      <input
                        type="text"
                        required
                        placeholder="Alpha Fight Team"
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                        value={formData.tradeName}
                        onChange={(e) => setFormData({ ...formData, tradeName: e.target.value })}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">Descrição Institucional</label>
                    <textarea
                      rows={3}
                      placeholder="Conte um pouco sobre a história, valores e metodologia da sua academia..."
                      className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Ano de Fundação (Opcional)</label>
                      <input
                        type="number"
                        placeholder="2018"
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                        value={formData.foundationYear}
                        onChange={(e) => setFormData({ ...formData, foundationYear: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Quantidade Estimada de Alunos</label>
                      <select
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                        value={formData.estimatedStudentsCount}
                        onChange={(e) => setFormData({ ...formData, estimatedStudentsCount: e.target.value })}
                      >
                        <option>Até 50 alunos</option>
                        <option>51 a 150 alunos</option>
                        <option>151 a 300 alunos</option>
                        <option>Mais de 300 alunos</option>
                      </select>
                    </div>
                  </div>

                  {/* Seção de Endereço com Busca Automática por CEP */}
                  <div className="pt-2 border-t border-[#24242F]/80">
                    <div className="flex items-center space-x-2 text-red-400 mb-3">
                      <MapPin className="w-4 h-4 text-red-500" />
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                        Localização & Endereço do Dojo
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                      <div className="sm:col-span-1">
                        <label className="block text-xs font-semibold text-zinc-300 mb-1 flex items-center justify-between">
                          <span>CEP *</span>
                          {isLoadingCep && (
                            <span className="text-[10px] text-red-400 flex items-center space-x-1">
                              <Loader2 className="w-3 h-3 animate-spin" />
                              <span>Buscando...</span>
                            </span>
                          )}
                        </label>
                        <input
                          type="text"
                          placeholder="00000-000"
                          maxLength={9}
                          className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-red-500 font-mono"
                          value={formData.zipCode}
                          onChange={(e) => handleCepChange(e.target.value)}
                        />
                      </div>

                      <div className="sm:col-span-2 flex items-end">
                        {cepFeedback && (
                          <p
                            className={`text-xs pb-3 font-medium ${
                              cepFeedback.includes("✓") ? "text-emerald-400" : "text-amber-400"
                            }`}
                          >
                            {cepFeedback}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-4">
                      <div className="sm:col-span-3">
                        <label className="block text-xs font-semibold text-zinc-300 mb-1">Logradouro / Rua / Avenida</label>
                        <input
                          type="text"
                          placeholder="Ex: Avenida do Tatame"
                          className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-red-500"
                          value={formData.street}
                          onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                        />
                      </div>

                      <div className="sm:col-span-1">
                        <label className="block text-xs font-semibold text-zinc-300 mb-1">Número</label>
                        <input
                          type="text"
                          placeholder="Ex: 500"
                          className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-red-500"
                          value={formData.number}
                          onChange={(e) => setFormData({ ...formData, number: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-4">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-zinc-300 mb-1">Bairro</label>
                        <input
                          type="text"
                          placeholder="Ex: Vila Olímpia"
                          className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-red-500"
                          value={formData.neighborhood}
                          onChange={(e) => setFormData({ ...formData, neighborhood: e.target.value })}
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-zinc-300 mb-1">Complemento / Sala (Opcional)</label>
                        <input
                          type="text"
                          placeholder="Ex: Galpão 2, Sala 101"
                          className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-red-500"
                          value={formData.complement}
                          onChange={(e) => setFormData({ ...formData, complement: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div className="col-span-3">
                        <label className="block text-xs font-semibold text-zinc-300 mb-1">Cidade *</label>
                        <input
                          type="text"
                          placeholder="São Paulo"
                          className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-red-500"
                          value={formData.city}
                          onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        />
                      </div>

                      <div className="col-span-1">
                        <label className="block text-xs font-semibold text-zinc-300 mb-1">Estado (UF)</label>
                        <input
                          type="text"
                          maxLength={2}
                          placeholder="SP"
                          className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-red-500 uppercase font-mono"
                          value={formData.state}
                          onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ETAPA 3: IDENTIDADE VISUAL */}
              {currentStep === 3 && (
                <div className="space-y-4">
                  <div className="mb-2">
                    <div className="flex items-center space-x-2 text-[#FF2E4D] mb-1">
                      <Palette className="w-5 h-5" />
                      <h2 className="text-lg font-bold text-white">Identidade Visual & Cores do Tatame</h2>
                    </div>
                    <p className="text-xs text-zinc-400">
                      Personalize as cores e o logotipo da sua academia. O aplicativo PWA dos seus alunos adotará essa identidade visual automaticamente.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Cor Principal (Primária)</label>
                      <div className="flex items-center space-x-3">
                        <input
                          type="color"
                          className="w-12 h-12 rounded-xl border border-[#24242F] bg-transparent cursor-pointer"
                          value={formData.primaryColor}
                          onChange={(e) => setFormData({ ...formData, primaryColor: e.target.value })}
                        />
                        <input
                          type="text"
                          className="flex-1 bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white uppercase focus:outline-none"
                          value={formData.primaryColor}
                          onChange={(e) => setFormData({ ...formData, primaryColor: e.target.value })}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Cor Secundária (Opcional)</label>
                      <div className="flex items-center space-x-3">
                        <input
                          type="color"
                          className="w-12 h-12 rounded-xl border border-[#24242F] bg-transparent cursor-pointer"
                          value={formData.secondaryColor}
                          onChange={(e) => setFormData({ ...formData, secondaryColor: e.target.value })}
                        />
                        <input
                          type="text"
                          className="flex-1 bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white uppercase focus:outline-none"
                          value={formData.secondaryColor}
                          onChange={(e) => setFormData({ ...formData, secondaryColor: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>

                  {/* SEÇÃO DE LOGOTIPO: UPLOAD OU LINK EXTERNO */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-xs font-semibold text-zinc-300">
                        Logotipo da Academia (PNG / SVG com fundo transparente)
                      </label>
                      <div className="flex items-center space-x-2 text-xs">
                        <button
                          type="button"
                          onClick={() => setLogoMode("upload")}
                          className={`px-2.5 py-1 rounded-lg font-medium transition-all flex items-center space-x-1 ${
                            logoMode === "upload"
                              ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30"
                              : "text-zinc-400 hover:text-white"
                          }`}
                        >
                          <Upload className="w-3 h-3" />
                          <span>Fazer Upload</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setLogoMode("url")}
                          className={`px-2.5 py-1 rounded-lg font-medium transition-all flex items-center space-x-1 ${
                            logoMode === "url"
                              ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30"
                              : "text-zinc-400 hover:text-white"
                          }`}
                        >
                          <Link2 className="w-3 h-3" />
                          <span>Digitar URL</span>
                        </button>
                      </div>
                    </div>

                    {logoMode === "upload" ? (
                      <div>
                        {formData.logoUrl ? (
                          <div className="p-4 rounded-2xl bg-[#0D0D11] border border-[#24242F] flex items-center justify-between">
                            <div className="flex items-center space-x-4">
                              {/* Container para demonstrar logotipo */}
                              <div 
                                className="w-16 h-16 rounded-xl border border-[#2E2E3C] bg-[#0D0D11] flex items-center justify-center p-2 overflow-hidden shadow-inner"
                              >
                                <img
                                  src={formData.logoUrl}
                                  alt="Preview do Logotipo"
                                  className="max-h-full max-w-full object-contain"
                                />
                              </div>
                              <div>
                                <p className="text-xs font-bold text-white truncate max-w-xs">
                                  {logoFileName || "Logotipo carregado com sucesso"}
                                </p>
                                <p className="text-[11px] text-emerald-400 flex items-center mt-0.5">
                                  ✓ Imagem pronta para uso na Landing Page e PWA
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setFormData({ ...formData, logoUrl: "" });
                                setLogoFileName("");
                              }}
                              className="p-2 rounded-xl bg-red-950/40 border border-red-800/40 text-red-400 hover:bg-red-900/50 transition-colors"
                              title="Remover logotipo"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div
                            onDragOver={(e) => {
                              e.preventDefault();
                              setIsDragging(true);
                            }}
                            onDragLeave={() => setIsDragging(false)}
                            onDrop={(e) => {
                              e.preventDefault();
                              setIsDragging(false);
                              if (e.dataTransfer.files?.[0]) {
                                handleLogoFileUpload(e.dataTransfer.files[0]);
                              }
                            }}
                            className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                              isDragging
                                ? "border-cyan-400 bg-cyan-950/20"
                                : "border-[#24242F] hover:border-[#2E2E3C] bg-[#0D0D11]/50"
                            }`}
                            onClick={() => {
                              const input = document.getElementById("logoFileInput") as HTMLInputElement;
                              input?.click();
                            }}
                          >
                            <input
                              id="logoFileInput"
                              type="file"
                              accept="image/png,image/svg+xml,image/webp,image/jpeg"
                              className="hidden"
                              onChange={(e) => {
                                if (e.target.files?.[0]) {
                                  handleLogoFileUpload(e.target.files[0]);
                                }
                              }}
                            />
                            <div className="w-12 h-12 rounded-2xl bg-cyan-950/50 border border-cyan-800/50 text-cyan-400 flex items-center justify-center mx-auto mb-3">
                              <Upload className="w-6 h-6" />
                            </div>
                            <p className="text-xs font-semibold text-white">
                              Clique para selecionar o arquivo ou arraste a imagem aqui
                            </p>
                            <p className="text-[11px] text-zinc-400 mt-1">
                              Recomendado: PNG ou SVG com fundo transparente (máx. 5MB)
                            </p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div>
                        <input
                          type="url"
                          placeholder="https://sua-academia.com/logo.png"
                          className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                          value={formData.logoUrl}
                          onChange={(e) => setFormData({ ...formData, logoUrl: e.target.value })}
                        />
                        {formData.logoUrl && (
                          <div className="mt-3 flex items-center space-x-3 p-3 rounded-xl bg-[#0D0D11] border border-[#24242F]">
                            <div 
                              className="w-12 h-12 rounded-lg border border-[#2E2E3C] bg-[#0D0D11] flex items-center justify-center p-1.5 overflow-hidden shadow-inner"
                            >
                              <img
                                src={formData.logoUrl}
                                alt="Preview"
                                className="max-h-full max-w-full object-contain"
                                onError={(e) => {
                                  (e.target as HTMLElement).style.display = "none";
                                }}
                              />
                            </div>
                            <span className="text-xs text-zinc-300 truncate">Prévia do link informado</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Preview do tema */}
                  <div className="mt-6 p-4 rounded-2xl bg-[#0D0D11] border border-[#24242F] text-center">
                    <p className="text-xs text-zinc-400 mb-3">Prévia das cores aplicadas em botões e destaques:</p>
                    <div className="inline-flex items-center space-x-3">
                      <button
                        type="button"
                        style={{ backgroundColor: formData.primaryColor }}
                        className="px-5 py-2.5 rounded-xl font-bold text-xs text-white shadow-lg"
                      >
                        Botão Principal
                      </button>
                      <button
                        type="button"
                        style={{ borderColor: formData.primaryColor, color: formData.primaryColor }}
                        className="px-5 py-2.5 rounded-xl font-bold text-xs border"
                      >
                        Contorno Primário
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* ETAPA 4: REDES SOCIAIS & CONTATO */}
              {currentStep === 4 && (
                <div className="space-y-4">
                  <div className="mb-2">
                    <div className="flex items-center space-x-2 text-[#FF2E4D] mb-1">
                      <Share2 className="w-5 h-5" />
                      <h2 className="text-lg font-bold text-white">Redes Sociais & Canais de Atendimento</h2>
                    </div>
                    <p className="text-xs text-zinc-400">
                      Facilite o contato de interessados diretamente pelo seu WhatsApp comercial e perfil do Instagram.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">
                      Instagram Oficial da Academia (@perfil ou link)
                    </label>
                    <input
                      type="text"
                      placeholder="@alphafightteam ou https://instagram.com/alphafightteam"
                      className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                      value={formData.instagram}
                      onChange={(e) => setFormData({ ...formData, instagram: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">WhatsApp Comercial</label>
                      <input
                        type="tel"
                        placeholder="(11) 99999-9999"
                        maxLength={15}
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-red-500"
                        value={formData.commercialWhatsapp}
                        onChange={(e) => setFormData({ ...formData, commercialWhatsapp: maskPhone(e.target.value) })}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Website Atual (Opcional)</label>
                      <input
                        type="url"
                        placeholder="https://alphafight.com.br"
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                        value={formData.website}
                        onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* ETAPA 5: MODALIDADES */}
              {currentStep === 5 && (
                <div className="space-y-4">
                  <div className="mb-2">
                    <div className="flex items-center space-x-2 text-[#FF2E4D] mb-1">
                      <ShieldCheck className="w-5 h-5" />
                      <h2 className="text-lg font-bold text-white">Modalidades & Artes Marciais</h2>
                    </div>
                    <p className="text-xs text-zinc-400">
                      Selecione todas as modalidades ensinadas no seu dojô. O FightCore ativará automaticamente as regras e o sistema de graduações oficiais de cada uma:
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-4">
                    {availableModalities.map((mod) => {
                      const isSelected = formData.modalities.includes(mod.id);
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          onClick={() => toggleModality(mod.id)}
                          className={`p-4 rounded-2xl text-left border flex flex-col justify-between transition-all cursor-pointer ${
                            isSelected
                              ? "bg-red-950/40 border-red-500 text-white shadow-xl"
                              : "bg-[#0D0D11] border-[#24242F] text-zinc-400 hover:border-[#2E2E3C] hover:text-slate-200"
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#14141A] border border-[#24242F] text-zinc-300">
                                {mod.governingBody}
                              </span>
                              {isSelected ? (
                                <CheckCircle2 className="w-5 h-5 text-red-500" />
                              ) : (
                                <div className="w-5 h-5 rounded-full border border-[#2E2E3C]" />
                              )}
                            </div>
                            <h4 className="text-sm font-bold text-white mb-1.5">{mod.label}</h4>
                            <p className="text-xs text-zinc-400 leading-relaxed">{mod.summary}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ETAPA 6: PLANO COMERCIAL & TERMOS */}
              {currentStep === 6 && (
                <div className="space-y-4">
                  <div className="mb-2">
                    <div className="flex items-center space-x-2 text-[#FF2E4D] mb-1">
                      <CreditCard className="w-5 h-5" />
                      <h2 className="text-lg font-bold text-white">Escolha do Plano & Ativação</h2>
                    </div>
                    <p className="text-xs text-zinc-400">
                      Sem taxa de matrícula ou contrato de fidelidade. Mude ou cancele seu plano quando quiser.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { id: "starter", name: "Starter", price: "R$ 149/mês", limit: "Até 60 alunos" },
                      { id: "pro", name: "Pro", price: "R$ 279/mês", limit: "Até 200 alunos" },
                      { id: "business", name: "Business", price: "R$ 449/mês", limit: "Até 500 alunos" },
                    ].map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setFormData({ ...formData, selectedPlan: p.id })}
                        className={`p-4 rounded-2xl border text-left transition-all ${
                          formData.selectedPlan === p.id
                            ? "bg-blue-950/80 border-cyan-400 text-white shadow-xl"
                            : "bg-[#0D0D11] border-[#24242F] text-zinc-400"
                        }`}
                      >
                        <h4 className="font-bold text-base text-white">{p.name}</h4>
                        <p className="text-cyan-400 font-bold text-sm mt-1">{p.price}</p>
                        <p className="text-xs text-zinc-400 mt-2">{p.limit}</p>
                      </button>
                    ))}
                  </div>

                  <div className="mt-8 pt-4 border-t border-[#24242F] space-y-3">
                    <label className="flex items-start space-x-3 text-xs text-zinc-300 cursor-pointer">
                      <input
                        type="checkbox"
                        required
                        className="mt-0.5 rounded border-[#2E2E3C] bg-[#0D0D11] text-blue-600 focus:ring-0"
                        checked={formData.termsAccepted}
                        onChange={(e) => setFormData({ ...formData, termsAccepted: e.target.checked })}
                      />
                      <span>
                        Li e concordo com os{" "}
                        <button
                          type="button"
                          onClick={() => {
                            setLegalModalTab("terms");
                            setIsLegalModalOpen(true);
                          }}
                          className="font-bold text-white underline hover:text-[#FF2E4D] transition-colors cursor-pointer"
                        >
                          Termos de Uso da Plataforma FightCore
                        </button>
                        .
                      </span>
                    </label>

                    <label className="flex items-start space-x-3 text-xs text-zinc-300 cursor-pointer">
                      <input
                        type="checkbox"
                        required
                        className="mt-0.5 rounded border-[#2E2E3C] bg-[#0D0D11] text-blue-600 focus:ring-0"
                        checked={formData.privacyAccepted}
                        onChange={(e) => setFormData({ ...formData, privacyAccepted: e.target.checked })}
                      />
                      <span>
                        Concordo com a{" "}
                        <button
                          type="button"
                          onClick={() => {
                            setLegalModalTab("privacy");
                            setIsLegalModalOpen(true);
                          }}
                          className="font-bold text-white underline hover:text-cyan-400 transition-colors cursor-pointer"
                        >
                          Política de Privacidade (LGPD)
                        </button>{" "}
                        para tratamento dos dados da academia.
                      </span>
                    </label>
                  </div>
                </div>
              )}

              {/* Controles de Navegação */}
              <div className="pt-6 border-t border-[#24242F] flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
                {currentStep > 1 ? (
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="w-full sm:w-auto justify-center px-6 py-3 rounded-xl border border-[#2E2E3C] hover:bg-slate-800 text-white font-semibold text-sm transition-all text-center cursor-pointer"
                  >
                    Voltar
                  </button>
                ) : <div className="hidden sm:block" />}

                {currentStep < 6 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="w-full sm:w-auto justify-center inline-flex items-center space-x-2 px-8 py-3 rounded-xl bg-[#FF2E4D] hover:bg-[#E02442] active:bg-red-700 text-white font-bold text-sm shadow-sm transition-all active:scale-[0.98] cursor-pointer"
                  >
                    <span>Próximo Passo</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full sm:w-auto justify-center px-8 py-3.5 rounded-xl bg-[#FF2E4D] hover:bg-[#E02442] active:bg-red-700 text-white font-black text-sm shadow-sm transition-all disabled:opacity-50 active:scale-[0.98] cursor-pointer"
                  >
                    {isSubmitting ? "Enviando Candidatura..." : "Finalizar Solicitação de Cadastro"}
                  </button>
                )}
              </div>
            </form>
          </div>
        )}
      </main>

      {/* Modal de Termos de Uso e Política de Privacidade */}
      <TermsAndPrivacyModal
        isOpen={isLegalModalOpen}
        onClose={() => setIsLegalModalOpen(false)}
        defaultTab={legalModalTab}
      />
    </div>
  );
}
