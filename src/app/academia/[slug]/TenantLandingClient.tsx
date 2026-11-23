"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { maskPhone, maskEmail, getContrastTextColor } from "@/lib/utils";
import { IBJJFRulesSection } from "@/components/landing/IBJJFRulesSection";
import { WhatsAppButton } from "@/components/ui/WhatsAppButton";
import { TermsAndPrivacyModal } from "@/components/legal/TermsAndPrivacyModal";
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Phone, 
  CheckCircle2, 
  Send, 
  Download, 
  Flame,
  ArrowRight,
  ShieldCheck,
  Menu,
  X,
  Award,
  BookOpen,
  Sparkles,
  Quote,
  Building2,
  Navigation,
  Copy,
  ExternalLink,
  Car
} from "lucide-react";

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
    </svg>
  );
}

interface TenantLandingClientProps {
  tenant: any;
  slug: string;
}

export function TenantLandingClient({ tenant, slug }: TenantLandingClientProps) {
  const [leadForm, setLeadForm] = useState({
    name: "",
    whatsapp: "",
    email: "",
    requestedModality: tenant.modalities?.[0]?.name || "Geral",
    ageGroup: "Adulto",
    preferredSchedule: "Noite",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [selectedModalityModal, setSelectedModalityModal] = useState<any>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [isLegalModalOpen, setIsLegalModalOpen] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<"terms" | "privacy">("privacy");

  // Tratamento e Formatação do Endereço do Dojô
  const rawAddress = tenant.contact_info?.address || tenant.address || {};
  const street = rawAddress.street || rawAddress.logradouro || "";
  const number = rawAddress.number || rawAddress.numero || "";
  const complement = rawAddress.complement || rawAddress.complemento || "";
  const neighborhood = rawAddress.neighborhood || rawAddress.bairro || "";
  const city = rawAddress.city || rawAddress.cidade || "São Paulo";
  const state = rawAddress.state || rawAddress.estado || rawAddress.uf || "SP";
  const zipCode = rawAddress.zip || rawAddress.zipCode || rawAddress.cep || "";

  const addressLine1 = street ? `${street}${number ? `, ${number}` : ""}${complement ? ` - ${complement}` : ""}` : "";
  const addressLine2 = neighborhood ? `${neighborhood}, ${city} - ${state}` : `${city} - ${state}`;
  const addressLine3 = zipCode ? `CEP: ${zipCode}` : "";

  const fullAddressText = [addressLine1, addressLine2, addressLine3].filter(Boolean).join(" - ");
  const addressQuery = street 
    ? `${street}, ${number || ""}, ${neighborhood || ""}, ${city} - ${state}, Brasil`
    : `${tenant.trade_name}, ${city} - ${state}, Brasil`;

  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressQuery)}`;
  const wazeUrl = `https://www.waze.com/ul?q=${encodeURIComponent(addressQuery)}&navigate=yes`;
  const mapsEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(addressQuery)}&t=&z=16&ie=UTF8&iwloc=&output=embed`;

  const handleCopyAddress = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(fullAddressText || `${tenant.trade_name}, ${city} - ${state}`);
      setCopiedAddress(true);
      setTimeout(() => setCopiedAddress(false), 3000);
    }
  };

  // Efeito de retração ao rolar a página (Sticky Shrink on Scroll)
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Bloqueio do scroll do body quando o menu lateral estiver aberto & ESC
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMobileMenuOpen]);

  const primaryColor = tenant.visual_identity?.primaryColor || "#FF334B";
  const secondaryColor = tenant.visual_identity?.secondaryColor || "#FFFFFF";
  const textColorOnPrimary = getContrastTextColor(primaryColor);
  const textColorOnSecondary = getContrastTextColor(secondaryColor);
  const academySlogan = tenant.slogan || "A essência da luta. A gestão da sua academia.";
  const logoUrl = tenant.visual_identity?.logoUrl || (slug === "lucas-dos-anjos-bjj" ? "/tenants/lucas-dos-anjos-bjj/logo.png" : "");
  const instagram = tenant.social_links?.instagram;
  const instagramUrl = instagram
    ? instagram.startsWith("http")
      ? instagram
      : `https://instagram.com/${instagram.replace("@", "")}`
    : null;

  const ownerPhone =
    tenant.contact_info?.whatsapp ||
    tenant.contact_info?.phone ||
    tenant.owner_phone ||
    tenant.contact_info?.commercialWhatsapp ||
    "";

  // Validação: Exibe regras e normas oficiais se a academia possuir modalidades
  const hasModalities = (tenant.modalities || []).length > 0;
  const hasJiuJitsu = (tenant.modalities || []).some((mod: any) => {
    const name = typeof mod === "string" ? mod : (mod?.name || "");
    const normalized = name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return normalized.includes("jiu") || normalized.includes("bjj") || normalized.includes("gracie");
  });

  const handleSubmitLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const res = await fetch(`/api/tenants/${slug}/leads`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(leadForm),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erro ao agendar aula.");
      }

      setSubmitted(true);
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const daysOfWeek = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

  return (
    <div 
      style={{ "--tenant-primary": primaryColor } as React.CSSProperties}
      className="min-h-screen bg-[#09090B] text-zinc-100 selection:bg-[var(--tenant-primary)] selection:text-white"
    >
      {/* Dynamic PWA Manifest Link */}
      <link rel="manifest" href={`/api/tenants/${slug}/manifest`} />

      {/* Top Navbar Personalizada com Auto-Compressão no Scroll */}
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          isScrolled
            ? "h-16 bg-[#09090B]/95 backdrop-blur-md border-b border-[#24242F] shadow-2xl"
            : "h-20 bg-[#09090B]/85 backdrop-blur-sm border-b border-[#1E1E26]"
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 h-full flex items-center justify-between">
          <div className="flex items-center space-x-3 min-w-0">
            {logoUrl ? (
              <div 
                style={{ borderColor: primaryColor }}
                className={`${isScrolled ? "w-10 h-10 sm:w-11 sm:h-11" : "w-12 h-12 sm:w-14 sm:h-14"} rounded-full p-0.5 border-2 shadow-lg bg-black flex items-center justify-center shrink-0 transition-all`}
              >
                <img
                  src={logoUrl}
                  alt={tenant.trade_name}
                  className="w-full h-full rounded-full object-contain"
                />
              </div>
            ) : (
              <div
                style={{ backgroundColor: primaryColor }}
                className={`${isScrolled ? "w-9 h-9 sm:w-10 sm:h-10 text-base" : "w-10 h-10 sm:w-12 sm:h-12 text-lg sm:text-xl"} rounded-2xl flex items-center justify-center font-black text-white shadow-lg shrink-0 transition-all`}
              >
                {tenant.trade_name.substring(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="text-sm sm:text-lg font-black tracking-wide text-white truncate">
                {tenant.trade_name}
              </h1>
              <p className="text-[9px] sm:text-[10px] tracking-widest text-zinc-400 uppercase font-semibold truncate">
                Plataforma FightCore
              </p>
            </div>
          </div>

          {/* Links Desktop (lg+) */}
          <div className="hidden lg:flex items-center space-x-2 xl:space-x-3 text-xs font-semibold text-zinc-300">
            <a
              href="#sobre"
              className="py-1.5 px-2.5 rounded-lg hover:text-white hover:bg-[#16161D] transition-colors"
            >
              Sobre o Dojô
            </a>
            <Link
              href={`/academia/${slug}/aluno`}
              className="py-1.5 px-2.5 rounded-lg hover:text-white hover:bg-[#16161D] transition-colors"
            >
              Portal do Aluno
            </Link>
            <a
              href="#grade-horarios"
              className="py-1.5 px-2.5 rounded-lg hover:text-white hover:bg-[#16161D] transition-colors"
            >
              Horários
            </a>
            {hasModalities && (
              <a
                href="#regras-ibjjf"
                className="py-1.5 px-2.5 rounded-lg hover:text-white hover:bg-[#16161D] transition-colors"
              >
                Regras & Normas
              </a>
            )}
            <a
              href="#localizacao"
              className="py-1.5 px-2.5 rounded-lg hover:text-white hover:bg-[#16161D] transition-colors"
            >
              Localização
            </a>
            <Link
              href={`/academia/${slug}/admin`}
              style={{ borderColor: `${primaryColor}60`, color: primaryColor, backgroundColor: `${primaryColor}15` }}
              className="font-bold transition-all px-3 py-1.5 rounded-lg border hover:brightness-125"
            >
              Área da Academia
            </Link>

            {ownerPhone && (
              <WhatsAppButton
                phoneNumber={ownerPhone}
                academyName={tenant.trade_name}
                label="Chame no Tatame"
                variant="button"
                className="py-1.5 px-3 text-xs"
              />
            )}

            {instagramUrl && (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1.5 py-1.5 px-2 rounded-lg hover:text-white hover:bg-[#16161D] transition-colors"
              >
                <InstagramIcon className="w-4 h-4 text-pink-400" />
                <span className="hidden xl:inline">Instagram</span>
              </a>
            )}

            <a
              href="#aula-experimental"
              style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
              className="px-4 xl:px-5 py-2 xl:py-2.5 rounded-xl font-bold shadow-lg hover:brightness-110 active:scale-95 transition-all text-xs cursor-pointer"
            >
              Aula Experimental
            </a>
          </div>

          {/* Botões Mobile (Menu Hambúrguer + Acesso Rápido ao Check-in) */}
          <div className="flex lg:hidden items-center space-x-2">
            <Link
              href={`/academia/${slug}/aluno`}
              style={{ backgroundColor: `${primaryColor}20`, color: primaryColor, borderColor: `${primaryColor}60` }}
              className="px-3 py-1.5 rounded-xl text-[11px] font-bold border flex items-center space-x-1"
            >
              <span>Check-in</span>
            </Link>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="p-2 rounded-xl bg-[#14141A] border border-[#24242F] text-zinc-300 hover:text-white cursor-pointer transition-colors"
              aria-label="Abrir menu de navegação"
            >
              <Menu className="w-5 h-5 text-white" />
            </button>
          </div>
        </div>
      </header>

      {/* Drawer / Menu Retrátil Lateral Completo */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          {/* Overlay escuro com clique para fechar */}
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
            onClick={() => setIsMobileMenuOpen(false)}
          />

          {/* Painel Retrátil Deslizante */}
          <aside className="fixed inset-y-0 right-0 w-full max-w-xs sm:max-w-sm bg-[#0E0E12] border-l border-[#24242F] p-6 flex flex-col justify-between shadow-2xl z-50 overflow-y-auto">
            <div>
              {/* Header do Drawer */}
              <div className="flex items-center justify-between pb-5 border-b border-[#24242F]">
                <div className="flex items-center space-x-2.5 min-w-0">
                  {logoUrl ? (
                    <div 
                      style={{ borderColor: primaryColor }}
                      className="w-10 h-10 rounded-full p-0.5 border-2 bg-black flex items-center justify-center shrink-0"
                    >
                      <img src={logoUrl} alt={tenant.trade_name} className="w-full h-full rounded-full object-contain" />
                    </div>
                  ) : (
                    <div
                      style={{ backgroundColor: primaryColor }}
                      className="w-9 h-9 rounded-xl flex items-center justify-center font-black text-white text-xs shrink-0"
                    >
                      {tenant.trade_name.substring(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-black text-white truncate">{tenant.trade_name}</p>
                    <p className="text-[9px] uppercase tracking-wider text-zinc-400">Menu do Dojô</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-2 rounded-xl bg-[#14141A] border border-[#24242F] text-zinc-400 hover:text-white cursor-pointer transition-colors"
                  aria-label="Fechar menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Seção 1: Portais do Aluno e Gestão */}
              <div className="py-5 border-b border-[#24242F]">
                <p className="text-[10px] uppercase font-black tracking-widest text-zinc-500 mb-3">
                  Portais & Tatame
                </p>
                <div className="grid grid-cols-1 gap-2">
                  <Link
                    href={`/academia/${slug}/aluno`}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center space-x-3 p-3 rounded-xl bg-[#14141A] border border-[#24242F] text-left hover:border-emerald-500/50 transition-colors"
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
                    <div>
                      <span className="text-xs font-bold text-white block">Portal do Aluno</span>
                      <span className="text-[10px] text-zinc-400">Atletas Kids & Adultos &bull; Check-in e Anamnese</span>
                    </div>
                  </Link>

                  <Link
                    href={`/academia/${slug}/admin`}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center space-x-3 p-3 rounded-xl bg-[#14141A] border border-[#24242F] text-left hover:border-blue-500/50 transition-colors"
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-400 shrink-0" />
                    <div>
                      <span className="text-xs font-bold text-white block">Área da Academia</span>
                      <span className="text-[10px] text-zinc-400">Administradores e Professores (com chamada)</span>
                    </div>
                  </Link>
                </div>
              </div>

              {/* Seção 2: Links e Conteúdo da Academia */}
              <div className="py-5 space-y-1">
                <p className="text-[10px] uppercase font-black tracking-widest text-zinc-500 mb-3">
                  Informações
                </p>
                <a
                  href="#sobre"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center justify-between p-2.5 rounded-xl text-xs font-bold text-zinc-200 hover:bg-[#16161D] transition-colors"
                >
                  <span>🏛️ Sobre o Dojô & História</span>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-600" />
                </a>
                {hasModalities && (
                  <a
                    href="#regras-ibjjf"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-xl text-xs font-bold text-zinc-200 hover:bg-[#16161D] transition-colors"
                  >
                    <span>📜 Regras & Normas Oficiais</span>
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-600" />
                  </a>
                )}
                <a
                  href="#grade-horarios"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center justify-between p-2.5 rounded-xl text-xs font-bold text-zinc-200 hover:bg-[#16161D] transition-colors"
                >
                  <span>⏰ Grade de Turmas & Horários</span>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-600" />
                </a>
                <a
                  href="#modalidades"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center justify-between p-2.5 rounded-xl text-xs font-bold text-zinc-200 hover:bg-[#16161D] transition-colors"
                >
                  <span>🥊 Modalidades & Disciplinas</span>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-600" />
                </a>
                <a
                  href="#localizacao"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center justify-between p-2.5 rounded-xl text-xs font-bold text-zinc-200 hover:bg-[#16161D] transition-colors"
                >
                  <span>📍 Localização & Mapa do Dojô</span>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-600" />
                </a>
                {instagramUrl && (
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center space-x-2 p-2.5 rounded-xl text-xs font-bold text-pink-400 hover:bg-[#16161D] transition-colors"
                  >
                    <InstagramIcon className="w-4 h-4" />
                    <span>Instagram Oficial</span>
                  </a>
                )}
                <div className="pt-2 border-t border-[#24242F]/60 mt-2 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      setLegalModalTab("privacy");
                      setIsLegalModalOpen(true);
                    }}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl text-xs font-bold text-cyan-400 hover:text-cyan-300 hover:bg-[#16161D] transition-colors text-left cursor-pointer"
                  >
                    <span>🛡️ Privacidade & LGPD</span>
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-600" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      setLegalModalTab("terms");
                      setIsLegalModalOpen(true);
                    }}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl text-xs font-bold text-zinc-400 hover:text-white hover:bg-[#16161D] transition-colors text-left cursor-pointer"
                  >
                    <span>📜 Termos de Uso</span>
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-600" />
                  </button>
                </div>
              </div>
            </div>

            {/* Rodapé do Drawer com CTA */}
            <div className="pt-4 border-t border-[#24242F] space-y-3">
              {ownerPhone && (
                <WhatsAppButton
                  phoneNumber={ownerPhone}
                  academyName={tenant.trade_name}
                  label="Falar no WhatsApp"
                  variant="button"
                  className="w-full py-3"
                />
              )}

              <a
                href="#aula-experimental"
                onClick={() => setIsMobileMenuOpen(false)}
                style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                className="block w-full py-3.5 rounded-xl text-center font-bold text-xs shadow-xl hover:brightness-110 active:scale-95 transition-all cursor-pointer"
              >
                Agendar Minha Primeira Aula Grátis
              </a>
              <p className="text-[10px] text-zinc-500 text-center">
                FightCore &bull; Multi-Tenant Tatame
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* Hero da Academia */}
      <section className="relative py-20 overflow-hidden border-b border-[#24242F] bg-[#09090B]">
        <div className="max-w-5xl mx-auto px-4 relative z-10 text-center">
          {logoUrl && (
            <div className="flex justify-center mb-6">
              <div 
                style={{ borderColor: primaryColor }}
                className="relative w-36 h-36 sm:w-44 sm:h-44 rounded-full p-1 bg-black border-4 shadow-2xl flex items-center justify-center hover:scale-105 transition-transform"
              >
                <img
                  src={logoUrl}
                  alt={tenant.trade_name}
                  className="w-full h-full rounded-full object-contain"
                />
              </div>
            </div>
          )}
          <div className="flex flex-col items-center justify-center gap-2 mb-6">
            <span
              style={{ color: primaryColor, borderColor: `${primaryColor}40`, backgroundColor: `${primaryColor}10` }}
              className="inline-block px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider border shadow-sm"
            >
              Artes Marciais de Alta Performance
            </span>
            <p
              className="text-xs sm:text-sm font-bold tracking-widest uppercase flex items-center justify-center gap-2 mt-1"
              style={{ color: secondaryColor }}
            >
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: primaryColor }} />
              <span>{academySlogan}</span>
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: primaryColor }} />
            </p>
          </div>

          <h1 className="text-4xl sm:text-6xl font-black text-white tracking-tight">
            Evolua no tatame da <br />
            <span style={{ color: primaryColor }}>{tenant.trade_name}</span>
          </h1>

          <p className="mt-6 text-base sm:text-lg text-zinc-300 max-w-2xl mx-auto leading-relaxed">
            {tenant.description || "Treinamento técnico de alto nível, disciplina, condicionamento físico e respeito mútuo para todas as idades."}
          </p>

          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <a
              href="#aula-experimental"
              style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
              className="px-8 py-3.5 rounded-xl font-bold text-sm shadow-xl hover:brightness-110 active:scale-95 transition-all flex items-center space-x-2 cursor-pointer"
            >
              <span>Agendar Minha Primeira Aula Grátis</span>
              <ArrowRight className="w-4 h-4" />
            </a>
            <a
              href="#grade-horarios"
              style={{ borderColor: `${secondaryColor}40`, color: secondaryColor }}
              className="px-8 py-3.5 rounded-xl font-semibold text-sm border bg-[#14141A]/80 hover:bg-[#1A1A22] transition-all cursor-pointer shadow-sm"
            >
              Consultar Horários
            </a>
          </div>
        </div>
      </section>

      {/* Seção Institucional: Sobre o Dojô, História & Filosofia */}
      <section id="sobre" className="py-20 sm:py-28 bg-[#0B0B0F] border-b border-[#24242F] relative overflow-hidden">
        {/* Glow de ambientação no fundo */}
        <div 
          style={{ backgroundColor: primaryColor }}
          className="absolute -top-40 left-1/2 -translate-x-1/2 w-[600px] h-[300px] rounded-full blur-[140px] opacity-10 pointer-events-none"
        />

        <div className="max-w-5xl mx-auto px-4 relative z-10">
          {/* Cabeçalho da Seção Institucional */}
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span
              style={{ color: primaryColor, borderColor: `${primaryColor}40`, backgroundColor: `${primaryColor}10` }}
              className="inline-flex items-center space-x-1.5 px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border mb-3 shadow-sm"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>História & Propósito Institucional</span>
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              A Essência do Tatame na <span style={{ color: primaryColor }}>{tenant.trade_name}</span>
            </h2>
            <p className="mt-4 text-xs sm:text-base text-zinc-400 leading-relaxed">
              Mais do que um centro de treinamento, uma escola para a vida fundamentada na tradição marcial, disciplina, respeito e superação contínua.
            </p>
          </div>

          {/* Card Principal: Descrição Institucional Oficial */}
          <div className="p-7 sm:p-10 rounded-3xl bg-[#14141A] border border-[#24242F] shadow-2xl relative overflow-hidden mb-10">
            {/* Aspas decorativas e selo */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#24242F] mb-6">
              <div className="flex items-center space-x-3.5">
                <div 
                  style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}
                  className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border border-current shadow-inner"
                >
                  <Quote className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-black text-white">
                    Manifesto Institucional
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Palavra oficial da direção e corpo técnico da {tenant.trade_name}
                  </p>
                </div>
              </div>

              {tenant.legal_name && (
                <div className="self-start sm:self-auto px-3 py-1.5 rounded-xl bg-[#0D0D11] border border-[#24242F] text-[11px] text-zinc-400 font-mono">
                  Registro: <span className="text-zinc-200 font-semibold">{tenant.legal_name}</span>
                </div>
              )}
            </div>

            {/* Texto da Descrição Institucional */}
            <div className="space-y-4 text-sm sm:text-base text-zinc-200 leading-relaxed font-normal">
              {(tenant.description ? tenant.description.split("\n").filter((p: string) => p.trim().length > 0) : [
                "Fundada com o propósito inegociável de transformar vidas através da nobre arte marcial, nossa academia é referência em excelência técnica, desenvolvimento físico e formação de caráter.",
                "Nossa metodologia pedagógica combina a tradição milenar da arte suave com técnicas modernas e a eficácia da defesa pessoal, garantindo um ambiente acolhedor, disciplinado e de evolução constante para todas as idades.",
              ]).map((paragraph: string, pIdx: number) => (
                <p key={pIdx} className="text-zinc-200/90 leading-relaxed">
                  {paragraph}
                </p>
              ))}
            </div>

            {/* Slogan ou Lema em destaque */}
            {academySlogan && (
              <div className="mt-8 pt-6 border-t border-[#24242F] flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center space-x-2 text-xs sm:text-sm font-semibold text-zinc-400">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Lema do Tatame: <strong className="text-white italic">&ldquo;{academySlogan}&rdquo;</strong></span>
                </div>

                <a
                  href="#aula-experimental"
                  style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold shadow-lg hover:brightness-110 transition-all flex items-center space-x-1.5 cursor-pointer shrink-0"
                >
                  <span>Vivenciar na Prática</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </div>

          {/* 4 Pilares Institucionais do Dojô */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-[#121217] border border-[#24242F] hover:border-[#2E2E3C] transition-all">
              <div 
                style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}
                className="w-10 h-10 rounded-xl flex items-center justify-center font-bold mb-3"
              >
                <Award className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-bold text-white mb-1.5">Linhagem & Respeito</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Preservação fiel dos valores marciais, honrando a hierarquia, a humildade e a disciplina dentro e fora do tatame.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#121217] border border-[#24242F] hover:border-[#2E2E3C] transition-all">
              <div 
                style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}
                className="w-10 h-10 rounded-xl flex items-center justify-center font-bold mb-3"
              >
                <BookOpen className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-bold text-white mb-1.5">Metodologia Estruturada</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Progressão pedagógica planejada para iniciantes sem intimidação, programa infantil lúdico e treinos avançados.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#121217] border border-[#24242F] hover:border-[#2E2E3C] transition-all">
              <div 
                style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}
                className="w-10 h-10 rounded-xl flex items-center justify-center font-bold mb-3"
              >
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-bold text-white mb-1.5">Ambiente Seguro</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Tatames profissionais de alta absorção de impacto com higienização estrita diária e clima familiar acolhedor.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#121217] border border-[#24242F] hover:border-[#2E2E3C] transition-all">
              <div 
                style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}
                className="w-10 h-10 rounded-xl flex items-center justify-center font-bold mb-3"
              >
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-bold text-white mb-1.5">Certificação Oficial</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Graduações fundamentadas nas normas oficiais federativas, com carência legítima e emissão de certificados autenticados.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Modalidades Oferecidas */}
      <section id="modalidades" className="py-20 bg-[#0E0E12] border-b border-[#24242F]">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span
              style={{ color: primaryColor, borderColor: `${primaryColor}40`, backgroundColor: `${primaryColor}10` }}
              className="inline-block px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border mb-3"
            >
              Nossas Disciplinas
            </span>
            <h3 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              A Arte Marcial como Filosofia e Performance
            </h3>
            <p className="mt-4 text-xs sm:text-sm text-zinc-400 leading-relaxed">
              O Jiu-Jitsu Brasileiro — a consagrada <em>Arte Suave</em> — é uma arte marcial e sistema de autodefesa fundamentado na física, biomecânica e alavancas. Sua essência permite que qualquer pessoa, independente de peso, altura ou força física, seja capaz de neutralizar adversários através do controle posicional e finalizações. Em nosso tatame, o treinamento alia tradição, disciplina, respeito mútuo e metodologia pedagógica estruturada para todas as idades.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(tenant.modalities || []).map((mod: any) => {
              const summaryText = mod.summary || mod.description || "Instrução técnica com foco em fundamentos, alavancas, defesa pessoal e evolução graduada de acordo com as normas da federação.";
              const focusItems = Array.isArray(mod.focus) ? mod.focus : [
                "Fundamentos técnicos e domínio posicional",
                "Defesa pessoal e alavancas mecânicas",
                "Graduação estruturada por tempo e assiduidade",
              ];
              const governingBody = mod.governingBody || (mod.name?.toLowerCase().includes("jiu") ? "CBJJ / IBJJF" : "Federação Oficial");

              return (
                <div
                  key={mod.id}
                  className="group relative p-7 rounded-3xl bg-[#14141A] border border-[#24242F] hover:border-[#2E2E3C] transition-all flex flex-col justify-between shadow-xl"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div
                        style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}
                        className="w-11 h-11 rounded-xl flex items-center justify-center font-bold shadow-inner"
                      >
                        <Flame className="w-5 h-5 group-hover:scale-110 transition-transform" />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-[#0D0D11] text-zinc-300 border border-[#24242F]">
                        {governingBody}
                      </span>
                    </div>

                    <h4 className="text-xl font-bold text-white group-hover:text-white transition-colors">
                      {mod.name}
                    </h4>

                    {/* Resumo da Modalidade */}
                    <div className="mt-3.5 p-3.5 rounded-xl bg-[#0D0D11] border border-[#24242F]">
                      <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400 block mb-1">
                        Resumo da Modalidade
                      </span>
                      <p className="text-xs text-zinc-300 leading-relaxed line-clamp-3">
                        {summaryText}
                      </p>
                    </div>

                    {/* Foco Técnico */}
                    <div className="mt-4 space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                        Pilares do Treino:
                      </span>
                      {focusItems.slice(0, 3).map((f: string, fIdx: number) => (
                        <div key={fIdx} className="flex items-start space-x-1.5 text-[11px] text-zinc-300">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-[#24242F] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedModalityModal({ ...mod, summaryText, focusItems, governingBody })}
                      className="text-xs font-semibold text-zinc-300 hover:text-white underline cursor-pointer"
                    >
                      Ver Resumo Completo
                    </button>

                    <a
                      href="#aula-experimental"
                      onClick={() => setLeadForm((prev) => ({ ...prev, requestedModality: mod.name }))}
                      style={{ backgroundColor: primaryColor }}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white shadow-md hover:brightness-110 transition-all flex items-center space-x-1 cursor-pointer"
                    >
                      <span>Agendar Aula</span>
                      <ArrowRight className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Grade de Horários */}
      <section id="grade-horarios" className="py-20 bg-[#09090B] border-b border-[#24242F]">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Grade Semanal</h2>
            <h3 className="text-2xl font-black text-white">Turmas & Horários</h3>
            <p className="text-xs text-zinc-400 mt-2">
              Os horários e professores são atualizados em tempo real pela coordenação da academia.
            </p>
          </div>

          <div className="bg-[#14141A] border border-[#24242F] rounded-3xl p-6 overflow-hidden shadow-xl">
            {(tenant.classes || []).length === 0 ? (
              <div className="p-8 text-center text-zinc-400 text-sm">
                Nenhuma turma cadastrada na grade pública no momento.
              </div>
            ) : (
              <div className="space-y-4">
                {tenant.classes.map((cls: any) => (
                  <div
                    key={cls.id}
                    className="p-4 rounded-2xl bg-[#0D0D11] border border-[#24242F] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <span
                        style={{ backgroundColor: `${primaryColor}15`, color: primaryColor, borderColor: `${primaryColor}40` }}
                        className="text-[10px] font-bold uppercase px-2 py-0.5 rounded border"
                      >
                        {cls.age_group} &bull; {cls.skill_level}
                      </span>
                      <h4 className="text-base font-bold text-white mt-1.5">{cls.name}</h4>
                      {cls.teachers?.app_users?.full_name && (
                        <p className="text-xs text-zinc-400 mt-1">
                          Professor: <strong className="text-zinc-200">{cls.teachers.app_users.full_name}</strong>
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {(cls.class_schedules || []).map((sch: any, sIdx: number) => (
                        <span
                          key={sIdx}
                          className="px-3 py-1 rounded-xl text-xs font-semibold bg-[#14141A] border border-[#24242F] text-zinc-300"
                        >
                          {daysOfWeek[sch.day_of_week]}: {sch.start_time.substring(0, 5)} - {sch.end_time.substring(0, 5)}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Regras e Normas Oficiais por Modalidade da Academia */}
      {hasModalities && (
        <IBJJFRulesSection
          primaryColor={primaryColor}
          academyName={tenant.trade_name}
          allowedModalities={tenant.modalities}
        />
      )}

      {/* Seção: Localização & Endereço do Dojô com Mapa Interativo */}
      <section id="localizacao" className="py-20 sm:py-28 bg-[#09090B] border-t border-[#24242F] relative overflow-hidden">
        {/* Glow de ambientação no fundo */}
        <div 
          style={{ backgroundColor: primaryColor }}
          className="absolute -bottom-32 right-10 w-[500px] h-[300px] rounded-full blur-[140px] opacity-10 pointer-events-none"
        />

        <div className="max-w-6xl mx-auto px-4 relative z-10">
          {/* Cabeçalho da Seção */}
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span
              style={{ color: primaryColor, borderColor: `${primaryColor}40`, backgroundColor: `${primaryColor}10` }}
              className="inline-flex items-center space-x-1.5 px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border mb-3 shadow-sm"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Onde Treinar & Como Chegar</span>
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Localização & Endereço do Dojô
            </h2>
            <p className="mt-4 text-xs sm:text-base text-zinc-400 leading-relaxed">
              Estrutura de ponta, fácil acesso e ambiente seguro planejado para a sua evolução técnica e bem-estar.
            </p>
          </div>

          {/* Grid de 2 Colunas: Informações e Mapa Interativo */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Coluna 1: Informações de Endereço e Acesso (5 colunas) */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
              <div className="p-7 sm:p-8 rounded-3xl bg-[#14141A] border border-[#24242F] shadow-xl flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between pb-5 border-b border-[#24242F] mb-6">
                    <div className="flex items-center space-x-3">
                      <div 
                        style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}
                        className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border border-current shadow-inner"
                      >
                        <MapPin className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-base sm:text-lg font-black text-white">
                          Tatame Principal
                        </h3>
                        <p className="text-[11px] text-zinc-400">
                          {tenant.trade_name}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-2.5 py-1 rounded-full font-semibold">
                      Sede Oficial
                    </span>
                  </div>

                  {/* Endereço em Destaque */}
                  <div className="p-5 rounded-2xl bg-[#0D0D11] border border-[#24242F] space-y-2 mb-6">
                    <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                      Endereço Completo:
                    </p>
                    <p className="text-base sm:text-lg font-bold text-white leading-snug">
                      {addressLine1 || `${tenant.trade_name}`}
                    </p>
                    <p className="text-xs sm:text-sm text-zinc-300">
                      {addressLine2 || `${city} - ${state}`}
                    </p>
                    {addressLine3 && (
                      <p className="text-xs text-zinc-400 font-mono pt-1">
                        {addressLine3}
                      </p>
                    )}
                  </div>

                  {/* Facilidades de Acesso e Estrutura */}
                  <div className="space-y-3.5 mb-6">
                    <div className="flex items-start space-x-3 text-xs text-zinc-300">
                      <div 
                        style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}
                        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                      >
                        <Car className="w-4 h-4" />
                      </div>
                      <div>
                        <strong className="text-white block font-semibold">Fácil Acesso & Estacionamento</strong>
                        <span className="text-zinc-400">Região de tráfego fluido com facilidade para embarque, desembarque e estacionamento.</span>
                      </div>
                    </div>

                    <div className="flex items-start space-x-3 text-xs text-zinc-300">
                      <div 
                        style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}
                        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                      >
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                      <div>
                        <strong className="text-white block font-semibold">Vestiários Completos</strong>
                        <span className="text-zinc-400">Ambientes masculino e feminino com armários, sanitários e duchas quentes.</span>
                      </div>
                    </div>

                    <div className="flex items-start space-x-3 text-xs text-zinc-300">
                      <div 
                        style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}
                        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                      >
                        <Clock className="w-4 h-4" />
                      </div>
                      <div>
                        <strong className="text-white block font-semibold">Recepção & Suporte Presencial</strong>
                        <span className="text-zinc-400">Atendimento disponível antes e após o início das turmas para recepcionar alunos e visitantes.</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Botões de Ação de Rota */}
                <div className="pt-4 border-t border-[#24242F] space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <a
                      href={googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-3 rounded-xl text-xs font-bold bg-[#1C1C24] hover:bg-[#252530] text-white border border-[#24242F] hover:border-cyan-500/50 transition-all flex items-center justify-center space-x-2 shadow-sm cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Google Maps</span>
                    </a>
                    <a
                      href={wazeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-3 rounded-xl text-xs font-bold bg-[#1C1C24] hover:bg-[#252530] text-white border border-[#24242F] hover:border-cyan-500/50 transition-all flex items-center justify-center space-x-2 shadow-sm cursor-pointer"
                    >
                      <Navigation className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Rota no Waze</span>
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyAddress}
                    className="w-full px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#0D0D11] hover:bg-[#16161D] text-zinc-300 hover:text-white border border-[#24242F] transition-colors flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 text-zinc-400" />
                    <span>{copiedAddress ? "✓ Endereço Copiado para a Área de Transferência!" : "Copiar Endereço Completo"}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Coluna 2: Mapa Interativo Embutido (7 colunas) */}
            <div className="lg:col-span-7 flex flex-col">
              <div className="w-full h-full min-h-[380px] sm:min-h-[440px] rounded-3xl bg-[#14141A] border border-[#24242F] shadow-2xl relative overflow-hidden flex flex-col">
                {/* Barra Informativa Superior do Mapa */}
                <div className="px-5 py-3.5 bg-[#0D0D11]/90 backdrop-blur-md border-b border-[#24242F] flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="font-semibold text-zinc-200">Mapa do Dojô em Tempo Real</span>
                  </div>
                  <a
                    href={googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] text-zinc-400 hover:text-white flex items-center space-x-1 transition-colors"
                  >
                    <span>Expandir Mapa</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                {/* Iframe Interativo do Google Maps */}
                <div className="flex-1 w-full relative min-h-[340px]">
                  <iframe
                    title={`Mapa de Localização - ${tenant.trade_name}`}
                    src={mapsEmbedUrl}
                    width="100%"
                    height="100%"
                    className="w-full h-full border-0 absolute inset-0"
                    loading="lazy"
                    allowFullScreen
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>

                {/* Rodapé Informativo do Mapa */}
                <div className="px-5 py-3 bg-[#0D0D11] border-t border-[#24242F] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-zinc-400">
                  <span className="truncate max-w-sm">
                    {fullAddressText || `${tenant.trade_name} - ${city}/${state}`}
                  </span>
                  <a
                    href="#aula-experimental"
                    style={{ color: primaryColor }}
                    className="font-bold hover:underline shrink-0 flex items-center space-x-1"
                  >
                    <span>Agendar aula neste endereço</span>
                    <ArrowRight className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Formulário de Aula Experimental (CRM Lead Capture) */}
      <section id="aula-experimental" className="py-20 bg-[#0E0E12] border-t border-[#24242F]">
        <div className="max-w-2xl mx-auto px-4">
          <div className="text-center mb-10">
            <span
              style={{ color: primaryColor, borderColor: `${primaryColor}40`, backgroundColor: `${primaryColor}10` }}
              className="inline-block px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border shadow-sm"
            >
              Aula Experimental Gratuita
            </span>
            <h3 className="text-3xl sm:text-4xl font-black text-white mt-3 tracking-tight">Dê seu primeiro passo no tatame</h3>
            <p className="text-xs sm:text-sm text-zinc-400 mt-2 max-w-xl mx-auto leading-relaxed">
              Venha conhecer nossos professores, nossa estrutura e vivenciar a disciplina, técnica e energia do dojô {tenant.trade_name}.
            </p>
          </div>

          <div className="bg-[#14141A] border border-[#24242F] rounded-3xl p-6 sm:p-8 shadow-2xl">
            {submitted ? (
              <div className="text-center py-6 space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-emerald-950/60 border border-emerald-500/50 text-emerald-400 flex items-center justify-center mx-auto shadow-lg">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <h4 className="text-2xl font-black text-white">Oss! Solicitação Confirmada!</h4>
                <p className="text-xs sm:text-sm text-zinc-300 max-w-md mx-auto leading-relaxed">
                  Recebemos seu agendamento com sucesso. Nossa equipe entrará em contato pelo seu WhatsApp com orientações de kimono, vestimenta e confirmação de horário.
                </p>
                <div className="pt-3">
                  <button
                    onClick={() => setSubmitted(false)}
                    className="px-6 py-2.5 rounded-xl text-xs font-semibold bg-[#1C1C24] text-zinc-300 hover:text-white border border-[#24242F] hover:border-zinc-600 transition-colors cursor-pointer"
                  >
                    Agendar outra aula
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitLead} className="space-y-4">
                {errorMessage && (
                  <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/50 text-red-200 text-xs">
                    {errorMessage}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Seu Nome Completo *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: João Souza"
                    style={{ "--focus-color": primaryColor } as React.CSSProperties}
                    className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[var(--focus-color)]"
                    value={leadForm.name}
                    onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">WhatsApp *</label>
                    <input
                      type="tel"
                      required
                      placeholder="(11) 99999-9999"
                      maxLength={15}
                      style={{ "--focus-color": primaryColor } as React.CSSProperties}
                      className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[var(--focus-color)]"
                      value={leadForm.whatsapp}
                      onChange={(e) => setLeadForm({ ...leadForm, whatsapp: maskPhone(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">E-mail (Opcional)</label>
                    <input
                      type="email"
                      placeholder="joao@email.com"
                      style={{ "--focus-color": primaryColor } as React.CSSProperties}
                      className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[var(--focus-color)]"
                      value={leadForm.email}
                      onChange={(e) => setLeadForm({ ...leadForm, email: maskEmail(e.target.value) })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">Modalidade Desejada</label>
                    <select
                      style={{ "--focus-color": primaryColor } as React.CSSProperties}
                      className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[var(--focus-color)]"
                      value={leadForm.requestedModality}
                      onChange={(e) => setLeadForm({ ...leadForm, requestedModality: e.target.value })}
                    >
                      {(tenant.modalities || []).map((m: any) => (
                        <option key={m.id} value={m.name}>{m.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">Turno de Preferência</label>
                    <select
                      style={{ "--focus-color": primaryColor } as React.CSSProperties}
                      className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[var(--focus-color)]"
                      value={leadForm.preferredSchedule}
                      onChange={(e) => setLeadForm({ ...leadForm, preferredSchedule: e.target.value })}
                    >
                      <option>Manhã</option>
                      <option>Tarde</option>
                      <option>Noite</option>
                      <option>Sábado</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                  className="w-full py-4 rounded-xl font-bold text-sm shadow-xl hover:brightness-110 active:scale-95 transition-all flex items-center justify-center space-x-2 disabled:opacity-50 mt-5 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{isSubmitting ? "Enviando agendamento..." : "🥋 Confirmar Minha Aula Experimental Gratuita"}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Rodapé da Academia */}
      <footer className="pt-12 pb-32 sm:pb-28 bg-[#070709] border-t border-[#1C1C24] text-xs text-zinc-500">
        <div className="max-w-5xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-[#1C1C24] items-start">
            {/* Bloco 1: Identidade e Descrição Institucional */}
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                {logoUrl ? (
                  <div 
                    style={{ borderColor: primaryColor }}
                    className="w-10 h-10 rounded-full p-0.5 border-2 bg-black flex items-center justify-center shrink-0"
                  >
                    <img src={logoUrl} alt={tenant.trade_name} className="w-full h-full rounded-full object-contain" />
                  </div>
                ) : (
                  <div
                    style={{ backgroundColor: primaryColor }}
                    className="w-9 h-9 rounded-xl flex items-center justify-center font-black text-white text-xs shrink-0"
                  >
                    {tenant.trade_name.substring(0, 2).toUpperCase()}
                  </div>
                )}
                <div>
                  <h4 className="font-black text-white text-sm">{tenant.trade_name}</h4>
                  <p className="text-[10px] text-zinc-400 uppercase tracking-wider">{tenant.legal_name || "Dojô Credenciado"}</p>
                </div>
              </div>
              <p className="text-zinc-400 text-[11px] leading-relaxed line-clamp-3">
                {tenant.description ? tenant.description.split("\n")[0] : "Centro de excelência marcial, disciplina, formação de caráter e alto rendimento."}
              </p>
            </div>

            {/* Bloco 2: Navegação Rápida */}
            <div className="space-y-2 md:pl-8">
              <h5 className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">Navegação</h5>
              <ul className="space-y-1.5 text-zinc-400 text-xs">
                <li><a href="#sobre" className="hover:text-white transition-colors">Sobre o Dojô & História</a></li>
                <li><a href="#modalidades" className="hover:text-white transition-colors">Modalidades Oferecidas</a></li>
                <li><a href="#grade-horarios" className="hover:text-white transition-colors">Grade de Horários</a></li>
                {hasModalities && <li><a href="#regras-ibjjf" className="hover:text-white transition-colors">Regras & Normas Oficiais</a></li>}
                <li><a href="#localizacao" className="hover:text-white transition-colors">Localização & Mapa</a></li>
                <li><a href="#aula-experimental" className="hover:text-white transition-colors">Agendar Aula Grátis</a></li>
              </ul>
            </div>

            {/* Bloco 3: Contato & Localização */}
            <div className="space-y-2">
              <h5 className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">Tatame & Localização</h5>
              {tenant.contact_info?.address && (
                <p className="text-zinc-400 text-xs flex items-start space-x-1.5">
                  <MapPin className="w-3.5 h-3.5 text-zinc-500 shrink-0 mt-0.5" />
                  <span>
                    {tenant.contact_info.address.street}, {tenant.contact_info.address.number} - {tenant.contact_info.address.neighborhood || ""}, {tenant.contact_info.address.city || ""}/{tenant.contact_info.address.state || ""}
                  </span>
                </p>
              )}
              {tenant.contact_info?.phone && (
                <p className="text-zinc-400 text-xs flex items-center space-x-1.5 pt-0.5">
                  <Phone className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                  <span>{maskPhone(tenant.contact_info.phone)}</span>
                </p>
              )}
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left sm:pr-32">
            <p>© 2026 {tenant.trade_name}. Todos os direitos reservados.</p>
            <div className="flex flex-wrap items-center justify-center gap-4 text-zinc-400">
              <button
                type="button"
                onClick={() => {
                  setLegalModalTab("terms");
                  setIsLegalModalOpen(true);
                }}
                className="hover:text-white transition-colors cursor-pointer underline underline-offset-4"
              >
                Termos de Uso
              </button>
              <button
                type="button"
                onClick={() => {
                  setLegalModalTab("privacy");
                  setIsLegalModalOpen(true);
                }}
                className="hover:text-cyan-400 text-zinc-300 font-semibold transition-colors cursor-pointer underline underline-offset-4"
              >
                Privacidade (LGPD)
              </button>
              <div className="flex items-center space-x-1.5 text-zinc-400 pl-2">
                <span>Plataforma</span>
                <Link href="/" className="font-bold text-white hover:text-[#FF2E4D] transition-colors">FIGHTCORE</Link>
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* MODAL: RESUMO DETALHADO DA MODALIDADE */}
      {selectedModalityModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div 
            style={{ borderColor: primaryColor }}
            className="bg-[#14141A] border-2 rounded-3xl max-w-xl w-full p-8 shadow-2xl text-left relative overflow-hidden max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#24242F] pb-4 mb-4">
              <div>
                <span 
                  style={{ color: primaryColor, backgroundColor: `${primaryColor}15`, borderColor: `${primaryColor}40` }}
                  className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border"
                >
                  {selectedModalityModal.governingBody || (selectedModalityModal.name?.toLowerCase().includes("jiu") ? "CBJJ / IBJJF" : "Federação Esportiva Oficial")}
                </span>
                <h3 className="text-2xl font-black text-white mt-1.5">{selectedModalityModal.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedModalityModal(null)}
                className="w-8 h-8 rounded-full bg-[#1C1C24] hover:bg-zinc-700 text-zinc-300 hover:text-white flex items-center justify-center text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Resumo da Modalidade */}
            <div className="space-y-4 text-xs text-zinc-300">
              <div>
                <h4 className="text-sm font-bold text-white mb-1.5 flex items-center space-x-1.5">
                  <Flame 
                    style={{ color: primaryColor }}
                    className="w-4 h-4" 
                  />
                  <span>Resumo & Conceito da Luta</span>
                </h4>
                <p className="leading-relaxed bg-[#0D0D11] p-4 rounded-2xl border border-[#24242F] text-zinc-200">
                  {selectedModalityModal.summary || selectedModalityModal.summaryText || selectedModalityModal.description}
                </p>
              </div>

              <div>
                <h4 className="text-sm font-bold text-white mb-2">Pilares Técnicos do Treinamento:</h4>
                <div className="space-y-2">
                  {(selectedModalityModal.focus || selectedModalityModal.focusItems || []).map((f: string, i: number) => (
                    <div key={i} className="flex items-start space-x-2 bg-[#0D0D11] p-2.5 rounded-xl border border-[#24242F]">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span className="text-zinc-200">{f}</span>
                    </div>
                  ))}
                </div>
              </div>

              {selectedModalityModal.uniformRules && (
                <div>
                  <h4 className="text-sm font-bold text-white mb-1">Regulamento de Uniforme:</h4>
                  <p className="text-zinc-400 bg-[#0D0D11] p-3 rounded-xl border border-[#24242F]">
                    {selectedModalityModal.uniformRules}
                  </p>
                </div>
              )}

              <div className="pt-4 border-t border-[#24242F] flex flex-col sm:flex-row gap-3">
                <a
                  href="#aula-experimental"
                  onClick={() => {
                    setLeadForm((prev) => ({ ...prev, requestedModality: selectedModalityModal.name }));
                    setSelectedModalityModal(null);
                  }}
                  style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                  className="flex-1 py-3.5 rounded-xl font-bold text-xs text-center shadow-xl hover:brightness-110 active:scale-95 transition-all flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Agendar Aula Grátis Desta Modalidade</span>
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedModalityModal(null)}
                  className="px-6 py-3.5 rounded-xl text-xs font-semibold bg-[#1C1C24] hover:bg-[#252530] text-zinc-400 hover:text-white border border-[#24242F] cursor-pointer"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Botão Flutuante de WhatsApp da Academia (Telefone do Proprietário) */}
      {ownerPhone && (
        <WhatsAppButton
          phoneNumber={ownerPhone}
          academyName={tenant.trade_name}
          message={`Oss! Vim pelo site da ${tenant.trade_name} e quero saber como começar meus treinos no tatame. Vocês poderiam me passar mais informações sobre turmas e horários?`}
          label="Chame no Tatame"
          variant="floating"
        />
      )}

      {/* Modal Interativo de Termos de Uso e Política de Privacidade (LGPD) */}
      <TermsAndPrivacyModal
        isOpen={isLegalModalOpen}
        onClose={() => setIsLegalModalOpen(false)}
        defaultTab={legalModalTab}
      />
    </div>
  );
}
