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
  Loader2,
  ExternalLink,
  RefreshCw
} from "lucide-react";
import { formatCpf, maskCpf, maskPhone, maskCep, maskEmail, slugify } from "@/lib/utils";
import { QRCodeDisplay } from "@/components/ui/QRCodeDisplay";
import { generatePixPayload } from "@/lib/pix";
import { TermsAndPrivacyModal } from "@/components/legal/TermsAndPrivacyModal";
import { VisualIdentityManager } from "@/components/tatame/VisualIdentityManager";
import { DEFAULT_THEME_TOKENS } from "@/lib/themeTokens";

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
  const [customPixKey, setCustomPixKey] = useState("");
  const [showKeyEditor, setShowKeyEditor] = useState(false);
  const [isActivating, setIsActivating] = useState(false);
  const [isActivated, setIsActivated] = useState(false);
  const [activatedSlug, setActivatedSlug] = useState("");
  const [onboardingResponse, setOnboardingResponse] = useState<{
    applicationId?: string;
    slug?: string;
    plan?: { id: string; name: string; price: number; formattedPrice: string };
    pix?: { payload: string; key: string; receiverName: string; city: string; amount: number; reference: string };
  } | null>(null);

  const handleActivateNow = async () => {
    const appId = onboardingResponse?.applicationId;
    if (!appId) return;
    setIsActivating(true);
    try {
      const res = await fetch(`/api/admin/applications/${appId}/approve`, {
        method: "POST",
      });
      const data = await res.json();
      if (data.success || data.tenant) {
        setIsActivated(true);
        setActivatedSlug(data.tenant?.slug || onboardingResponse?.slug || "");
      } else {
        alert(data.error || "Não foi possível ativar automaticamente.");
      }
    } catch (err) {
      console.error("Erro na ativação:", err);
      alert("Erro ao conectar com o servidor para ativação.");
    } finally {
      setIsActivating(false);
    }
  };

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

    // Etapa 3: Identidade Visual (Padrão Institucional Obsidian + Electric Lime)
    primaryColor: DEFAULT_THEME_TOKENS.colorPrimary,
    secondaryColor: DEFAULT_THEME_TOKENS.colorBackgroundSecondary,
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
      label: "Jiu-Jitsu (BJJ)",
      summary: "Arte suave focada em controle posicional, passagens, alavancas e finalizações com quimono.",
      governingBody: "CBJJ / IBJJF",
    },
    {
      id: "judo",
      label: "Judô",
      summary: "Arte marcial japonesa focada em projeções arquetípicas, amortecimento de quedas e solo.",
      governingBody: "CBJ / IJF",
    },
    {
      id: "muay-thai",
      label: "Muay Thai",
      summary: "Arte das Oito Armas com socos, cotoveladas, joelhadas, chutes com tíbia e clinch tailandês.",
      governingBody: "CBKB / WMC",
    },
    {
      id: "boxe",
      label: "Boxe (Nobre Arte)",
      summary: "Controle refinado de distância, footwork veloz, pêndulos defensivos e golpes precisos com os punhos.",
      governingBody: "CBBoxe / IBA",
    },
    {
      id: "karate",
      label: "Karatê",
      summary: "Caminho das mãos vazias: golpes rápidos e secos, katas tradicionais e kumite disciplinado.",
      governingBody: "CBK / WKF",
    },
    {
      id: "mma",
      label: "MMA (Artes Marciais Mistas)",
      summary: "Integração completa de trocação em pé, wrestling na grade e submissões com Ground and Pound no solo.",
      governingBody: "CABMMA / IMMAF",
    },
    {
      id: "taekwondo",
      label: "Taekwondo",
      summary: "Chutes aéreos velozes e dinâmicos, poomsae tradicional e pontuação eletrônica olímpica.",
      governingBody: "CBTKD / World Taekwondo",
    },
    {
      id: "wrestling",
      label: "Wrestling (Luta Olímpica)",
      summary: "Domínio biomecânico corpo a corpo: takedowns explosivos (Double/Single leg), sprawls e tapete.",
      governingBody: "CBW / UWW",
    },
    {
      id: "kickboxing",
      label: "Kickboxing (K-1 & Low Kicks)",
      summary: "Trocação em pé de alta intensidade combinando socos do boxe inglês e chutes de canela.",
      governingBody: "CBKB / WAKO",
    },
    {
      id: "no-gi",
      label: "No-Gi (Submission Grappling)",
      summary: "Luta agarrada sem quimono com leg locks rápidos, guilhotinas e scrambles de alta velocidade.",
      governingBody: "ADCC / IBJJF No-Gi",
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
    <div className="min-h-screen bg-[#1C1C1C] text-slate-100 flex flex-col justify-between selection:bg-[#FFC107] selection:text-white">
      {/* Top Header */}
      <header className="border-b border-[#414141] bg-[#1C1C1C]/85 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-2 text-zinc-300 hover:text-white transition-colors">
            <ArrowLeft className="w-4 h-4 text-[#FFC107]" />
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
            const effectiveKey = (customPixKey || onboardingResponse?.pix?.key || process.env.NEXT_PUBLIC_PIX_KEY || "financeiro@fightcore.com.br").trim();
            const currentPixPayload = generatePixPayload({
              key: effectiveKey,
              receiverName: "FightCore SaaS",
              city: "SAO PAULO",
              amount: currentPlan.price,
              reference: "***",
            });

            const currentSlug = activatedSlug || onboardingResponse?.slug || slugify(formData.tradeName || formData.academyName) || "minha-academia";

            if (isActivated) {
              return (
                <div className="bg-[#292929] border border-emerald-500/50 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden backdrop-blur-xl animate-in fade-in duration-300">
                  <div className="text-center mb-6">
                    <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-emerald-950/80 border border-emerald-500/60 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-3">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>Plano Ativado com Sucesso</span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-black text-white">
                      Seu Dojô Está Pronto!
                    </h1>
                    <p className="mt-2 text-zinc-300 text-xs sm:text-sm max-w-md mx-auto">
                      A academia <strong className="text-white">{formData.tradeName || formData.academyName}</strong> foi aprovada e provisionada com o <strong className="text-[#FFC107]">{currentPlan.name}</strong>.
                    </p>
                  </div>

                  {/* Resumo de Acesso */}
                  <div className="mb-6 p-4 rounded-2xl bg-[#191919] border border-[#414141] text-xs space-y-2">
                    <p className="font-semibold text-white flex items-center justify-between border-b border-[#414141]/60 pb-2">
                      <span>Credenciais do Gestor / Mestre:</span>
                      <span className="text-[10px] text-emerald-400 font-mono">STATUS: ATIVA</span>
                    </p>
                    <p className="text-zinc-300">
                      E-mail: <strong className="text-white font-mono">{formData.ownerEmail}</strong>
                    </p>
                    <p className="text-zinc-300">
                      Senha: <span className="text-zinc-400">A mesma cadastrada no formulário</span>
                    </p>
                    <p className="text-zinc-400 text-[11px] pt-1">
                      Link do Painel: <span className="text-[#FFC107] font-mono">/academia/{currentSlug}/admin</span>
                    </p>
                  </div>

                  {/* Botões de Acesso */}
                  <div className="space-y-3">
                    <Link
                      href={`/academia/${currentSlug}/admin`}
                      className="inline-flex items-center justify-center w-full px-6 py-3.5 rounded-xl bg-[#FFC107] hover:bg-[#E5A900] active:scale-[0.98] text-[#191919] font-black text-sm shadow-lg transition-all space-x-2 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Acessar Painel da Academia</span>
                    </Link>

                    <Link
                      href={`/academia/${currentSlug}`}
                      target="_blank"
                      className="inline-flex items-center justify-center w-full px-6 py-3 rounded-xl bg-[#333333] hover:bg-[#414141] text-zinc-200 border border-[#414141] font-bold text-xs transition-colors space-x-2"
                    >
                      <ExternalLink className="w-4 h-4 text-zinc-400" />
                      <span>Visualizar Landing Page Pública</span>
                    </Link>
                  </div>
                </div>
              );
            }

            return (
              <div className="bg-[#292929] border border-[#FFC107]/40 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden backdrop-blur-xl">
                {/* Efeito luminoso de fundo */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-[#FFC107]/10 rounded-full blur-3xl pointer-events-none" />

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
                    {formData.tradeName || formData.academyName} • <strong className="text-[#FFC107]">{currentPlan.name}</strong>
                  </p>
                </div>

                {/* Destaque do Valor Exato do Plano Escolhido */}
                <div className="mb-6 p-4 rounded-2xl bg-[#191919] border border-[#414141] text-center flex items-center justify-between px-6">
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
                <div className="bg-[#191919] border border-[#FFC107]/20 rounded-2xl p-5 sm:p-6 flex flex-col items-center">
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

                {/* Área de Teste com Chave Própria */}
                <div className="mt-4 p-3 rounded-xl bg-[#191919] border border-[#414141]/80 text-center">
                  {!showKeyEditor ? (
                    <button
                      type="button"
                      onClick={() => setShowKeyEditor(true)}
                      className="text-xs text-[#FFC107] hover:text-[#E5A900] underline font-semibold cursor-pointer transition-colors"
                    >
                      Deseja testar com sua chave PIX pessoal no banco? Clique aqui
                    </button>
                  ) : (
                    <div className="space-y-2 text-left">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold text-zinc-300">
                          Sua Chave PIX Real (CPF, CNPJ, Celular ou E-mail):
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setCustomPixKey("");
                            setShowKeyEditor(false);
                          }}
                          className="text-[10px] text-zinc-400 hover:text-white"
                        >
                          Restaurar padrão
                        </button>
                      </div>
                      <input
                        type="text"
                        placeholder="Ex: 01334314001 ou seu@email.com"
                        value={customPixKey}
                        onChange={(e) => setCustomPixKey(e.target.value)}
                        className="w-full bg-[#292929] border border-[#414141] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FFC107]"
                      />
                      <p className="text-[10px] text-zinc-500">
                        O QR Code acima se atualiza instantaneamente para você testar a leitura no aplicativo do seu banco.
                      </p>
                    </div>
                  )}
                </div>

                {/* Botões de Ação */}
                <div className="mt-6 space-y-3">
                  {/* Botão de Simulação e Ativação Instantânea */}
                  <button
                    type="button"
                    onClick={handleActivateNow}
                    disabled={isActivating}
                    className="w-full py-3.5 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-black text-xs sm:text-sm shadow-lg shadow-emerald-900/30 flex items-center justify-center space-x-2 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isActivating ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Confirmando e Ativando Dojô...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                        <span>Simular Pagamento e Ativar Academia Agora</span>
                      </>
                    )}
                  </button>

                  <Link
                    href="/"
                    className="inline-flex items-center justify-center w-full px-6 py-2.5 rounded-xl bg-transparent hover:bg-[#333333] text-zinc-400 hover:text-white text-xs font-semibold transition-colors"
                  >
                    <span>Voltar ao Início</span>
                  </Link>
                </div>
              </div>
            );
          })()
        ) : (
          <div className="bg-[#292929] border border-[#414141] rounded-3xl p-6 sm:p-10 shadow-xl">
            {/* Header do Stepper Elegante */}
            <div className="mb-8 pb-6 border-b border-[#414141]">
              <div className="flex items-center justify-between text-xs text-zinc-400 font-bold uppercase tracking-wider mb-3">
                <span className="text-[#FFC107] flex items-center space-x-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Credenciamento de Academia &bull; Etapa {currentStep} de 6</span>
                </span>
                <span className="text-white">
                  {currentStep === 1 && "1. Mestre / Responsável"}
                  {currentStep === 2 && "2. Tatame & Endereço"}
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
                  { n: 2, label: "Tatame" },
                  { n: 3, label: "Visual" },
                  { n: 4, label: "Contatos" },
                  { n: 5, label: "Modalidades" },
                  { n: 6, label: "Plano" },
                ].map((s) => (
                  <div
                    key={s.n}
                    className={`flex items-center space-x-2 p-2 rounded-xl border text-xs font-bold transition-all ${
                      currentStep === s.n
                        ? "bg-[#FFC107]/15 border-[#FFC107] text-white"
                        : currentStep > s.n
                        ? "bg-emerald-950/40 border-emerald-800 text-emerald-400"
                        : "bg-[#191919] border-[#414141] text-zinc-500"
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                        currentStep === s.n
                          ? "bg-[#FFC107] text-white"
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
                  className="h-full bg-gradient-to-r from-[#FFC107] to-[#E5A900] transition-all duration-300 shadow-sm"
                  style={{ width: `${(currentStep / 6) * 100}%` }}
                />
              </div>
            </div>

            {errorMessage && (
              <div className="mb-6 p-4 rounded-xl bg-red-950/40 border border-[#FFC107]/50 flex items-center space-x-3 text-red-200 text-xs">
                <AlertCircle className="w-5 h-5 shrink-0 text-red-400" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* ETAPA 1: PROPRIETÁRIO */}
              {currentStep === 1 && (
                <div className="space-y-4">
                  <div className="mb-2">
                    <div className="flex items-center space-x-2 text-[#FFC107] mb-1">
                      <User className="w-5 h-5" />
                      <h2 className="text-lg font-bold text-white">Dados do Mestre ou Responsável pelo Tatame</h2>
                    </div>
                    <p className="text-xs text-zinc-400">
                      Você será o administrador principal do tatame com acesso seguro e irrestrito ao painel de gestão.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">Nome Completo *</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Carlos Silva Gracie"
                      className="w-full bg-[#191919] border border-[#414141] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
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
                        className="w-full bg-[#191919] border border-[#414141] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FFC107]"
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
                        className="w-full bg-[#191919] border border-[#414141] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FFC107]"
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
                        className="w-full bg-[#191919] border border-[#414141] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FFC107]"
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
                        className="w-full bg-[#191919] border border-[#414141] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FFC107]"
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
                        className="w-full bg-[#191919] border border-[#414141] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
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
                        className="w-full bg-[#191919] border border-[#414141] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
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
                    <div className="flex items-center space-x-2 text-[#FFC107] mb-1">
                      <Building2 className="w-5 h-5" />
                      <h2 className="text-lg font-bold text-white">Estrutura & Localização do Tatame</h2>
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
                        className="w-full bg-[#191919] border border-[#414141] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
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
                        className="w-full bg-[#191919] border border-[#414141] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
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
                      className="w-full bg-[#191919] border border-[#414141] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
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
                        className="w-full bg-[#191919] border border-[#414141] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                        value={formData.foundationYear}
                        onChange={(e) => setFormData({ ...formData, foundationYear: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Quantidade Estimada de Alunos</label>
                      <select
                        className="w-full bg-[#191919] border border-[#414141] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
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
                  <div className="pt-2 border-t border-[#414141]/80">
                    <div className="flex items-center space-x-2 text-[#FFC107] mb-3">
                      <MapPin className="w-4 h-4 text-[#FFC107]" />
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                        Localização & Endereço do Tatame
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                      <div className="sm:col-span-1">
                        <label className="block text-xs font-semibold text-zinc-300 mb-1 flex items-center justify-between">
                          <span>CEP *</span>
                          {isLoadingCep && (
                            <span className="text-[10px] text-[#FFC107] flex items-center space-x-1">
                              <Loader2 className="w-3 h-3 animate-spin" />
                              <span>Buscando...</span>
                            </span>
                          )}
                        </label>
                        <input
                          type="text"
                          placeholder="00000-000"
                          maxLength={9}
                          className="w-full bg-[#191919] border border-[#414141] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FFC107] font-mono"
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
                          className="w-full bg-[#191919] border border-[#414141] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FFC107]"
                          value={formData.street}
                          onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                        />
                      </div>

                      <div className="sm:col-span-1">
                        <label className="block text-xs font-semibold text-zinc-300 mb-1">Número</label>
                        <input
                          type="text"
                          placeholder="Ex: 500"
                          className="w-full bg-[#191919] border border-[#414141] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FFC107]"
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
                          className="w-full bg-[#191919] border border-[#414141] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FFC107]"
                          value={formData.neighborhood}
                          onChange={(e) => setFormData({ ...formData, neighborhood: e.target.value })}
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-zinc-300 mb-1">Complemento / Sala (Opcional)</label>
                        <input
                          type="text"
                          placeholder="Ex: Galpão 2, Sala 101"
                          className="w-full bg-[#191919] border border-[#414141] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FFC107]"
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
                          className="w-full bg-[#191919] border border-[#414141] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FFC107]"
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
                          className="w-full bg-[#191919] border border-[#414141] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FFC107] uppercase font-mono"
                          value={formData.state}
                          onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ETAPA 3: IDENTIDADE VISUAL & WHITE-LABEL */}
              {currentStep === 3 && (
                <div className="space-y-4">
                  <VisualIdentityManager
                    initialPrimaryColor={formData.primaryColor}
                    initialSecondaryColor={formData.secondaryColor}
                    initialLogoUrl={formData.logoUrl}
                    onChange={({ primaryColor, secondaryColor, logoUrl }) => {
                      setFormData((prev) => ({
                        ...prev,
                        primaryColor,
                        secondaryColor,
                        logoUrl,
                      }));
                    }}
                  />
                </div>
              )}

              {/* ETAPA 4: REDES SOCIAIS & CONTATO */}
              {currentStep === 4 && (
                <div className="space-y-4">
                  <div className="mb-2">
                    <div className="flex items-center space-x-2 text-[#FFC107] mb-1">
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
                      className="w-full bg-[#191919] border border-[#414141] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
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
                        className="w-full bg-[#191919] border border-[#414141] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FFC107]"
                        value={formData.commercialWhatsapp}
                        onChange={(e) => setFormData({ ...formData, commercialWhatsapp: maskPhone(e.target.value) })}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Website Atual (Opcional)</label>
                      <input
                        type="url"
                        placeholder="https://alphafight.com.br"
                        className="w-full bg-[#191919] border border-[#414141] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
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
                    <div className="flex items-center space-x-2 text-[#FFC107] mb-1">
                      <ShieldCheck className="w-5 h-5" />
                      <h2 className="text-lg font-bold text-white">Modalidades & Artes Marciais</h2>
                    </div>
                    <p className="text-xs text-zinc-400">
                      Selecione todas as modalidades ensinadas no seu tatame. O FightCore ativará automaticamente as regras e o sistema de graduações oficiais de cada uma:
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
                              ? "bg-[#FFC107]/15 border-[#FFC107] text-white shadow-xl"
                              : "bg-[#191919] border-[#414141] text-zinc-400 hover:border-[#414141] hover:text-slate-200"
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#292929] border border-[#414141] text-zinc-300">
                                {mod.governingBody}
                              </span>
                              {isSelected ? (
                                <CheckCircle2 className="w-5 h-5 text-[#FFC107]" />
                              ) : (
                                <div className="w-5 h-5 rounded-full border border-[#414141]" />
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
                    <div className="flex items-center space-x-2 text-[#FFC107] mb-1">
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
                            ? "bg-[#333333] border-[#FFC107] text-white shadow-xl"
                            : "bg-[#191919] border-[#414141] text-zinc-400"
                        }`}
                      >
                        <h4 className="font-bold text-base text-white">{p.name}</h4>
                        <p className="text-[#FFC107] font-black text-sm mt-1">{p.price}</p>
                        <p className="text-xs text-zinc-400 mt-2">{p.limit}</p>
                      </button>
                    ))}
                  </div>

                  <div className="mt-8 pt-4 border-t border-[#414141] space-y-3">
                    <label className="flex items-start space-x-3 text-xs text-zinc-300 cursor-pointer">
                      <input
                        type="checkbox"
                        required
                        className="mt-0.5 rounded border-[#414141] bg-[#191919] text-[#FFC107] accent-[#FFC107] focus:ring-0"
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
                          className="font-bold text-white underline hover:text-[#FFC107] transition-colors cursor-pointer"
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
                        className="mt-0.5 rounded border-[#414141] bg-[#191919] text-[#FFC107] accent-[#FFC107] focus:ring-0"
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
              <div className="pt-6 border-t border-[#414141] flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
                {currentStep > 1 ? (
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="w-full sm:w-auto justify-center px-6 py-3 rounded-xl border border-[#414141] hover:bg-slate-800 text-white font-semibold text-sm transition-all text-center cursor-pointer"
                  >
                    Voltar
                  </button>
                ) : <div className="hidden sm:block" />}

                {currentStep < 6 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="w-full sm:w-auto justify-center inline-flex items-center space-x-2 px-8 py-3 rounded-xl bg-[#FFC107] hover:bg-[#E5A900] active:scale-[0.98] text-[#191919] font-black text-sm shadow-sm transition-all cursor-pointer"
                  >
                    <span>Próximo Passo</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full sm:w-auto justify-center px-8 py-3.5 rounded-xl bg-[#FFC107] hover:bg-[#E5A900] active:scale-[0.98] text-[#191919] font-black text-sm shadow-sm transition-all disabled:opacity-50 cursor-pointer"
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
