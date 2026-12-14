import Link from "next/link";
import { LandingHeader } from "@/components/layout/LandingHeader";
import { TatamerLogo } from "@/components/ui/TatamerLogo";
import { AcademiesShowcase } from "@/components/landing/AcademiesShowcase";
import { MartialArtsShowcase } from "@/components/landing/MartialArtsShowcase";
import { IBJJFRulesSection } from "@/components/landing/IBJJFRulesSection";
import { CombatSimulator } from "@/components/landing/CombatSimulator";
import { FederationTicker } from "@/components/landing/FederationTicker";
import { DojoPainVsGain } from "@/components/landing/DojoPainVsGain";
import { DojoBentoGrid } from "@/components/landing/DojoBentoGrid";
import { PricingSection } from "@/components/landing/PricingSection";
import { DojoFaqSection } from "@/components/landing/DojoFaqSection";
import { AcademyService } from "@/core/services/academyService";
import { 
  Shield, 
  ArrowRight, 
  ChevronRight,
  Calendar,
  CreditCard,
  Smartphone,
  Globe
} from "lucide-react";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const HERO_PHRASES = [
  {
    lead: "A Disciplina do Tatame.",
    highlight: "A Governança Soberana do seu Tatame.",
  },
  {
    lead: "Respeito à Linhagem.",
    highlight: "Controle Absoluto da sua Academia.",
  },
  {
    lead: "Ordem na Lona.",
    highlight: "Previsibilidade Financeira no seu Tatame.",
  },
  {
    lead: "Tradição Marcial.",
    highlight: "Tecnologia Monolítica para Mestres.",
  },
  {
    lead: "Cada Presença Registrada.",
    highlight: "Cada Graduação Auditada com Rigor.",
  },
  {
    lead: "Menos Planilhas.",
    highlight: "Mais Tempo Ensinando no Tatame.",
  },
  {
    lead: "Da Faixa Branca à Preta.",
    highlight: "Gestão Soberana em Um Só Lugar.",
  },
];

export default async function TATAMERHomePage() {
  const academies = await AcademyService.getPublicActiveTenants();
  const heroPhrase = HERO_PHRASES[Math.floor(Math.random() * HERO_PHRASES.length)];

  return (
    <div className="min-h-screen bg-[#18191C] text-[#F4F4F1] selection:bg-[#D9232E] selection:text-[#F4F4F1] relative">
      {/* Barra de Notificação Superior com Estilo Monolítico Black */}
      <div className="w-full bg-[#1F2126] border-b border-[#3C4049] py-2 px-4 text-center text-[11px] text-[#C4C6CC] font-tech flex items-center justify-center space-x-2">
        <span className="w-1.5 h-1.5 rounded-full bg-[#D9232E]" />
        <span className="text-white font-bold">TATAMER ARCHITECTURE:</span>
        <span>Landing page própria, chamada em 1 toque na lona e liquidação direta na chave do tatame sem taxas.</span>
        <a href="#simulador" className="hidden sm:inline text-[#FF4D58] hover:underline font-bold ml-1 transition-colors">
          Console operacional &rarr;
        </a>
      </div>

      {/* Barra de Navegação Monolítica */}
      <LandingHeader />

      {/* Hero Principal Autoral & Monumental (Black + Red + White) */}
      <section className="relative pt-16 sm:pt-24 pb-16 bg-[#18191C] border-b border-[#3C4049]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          {/* Selo Marcial / Hanko */}
          <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded bg-[#1F2126] border border-[#3C4049] text-xs font-tech font-bold mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-[#D9232E]" />
            <span className="uppercase text-[#C4C6CC] tracking-wider">Códice Operacional de Artes Marciais</span>
          </div>

          {/* Título Monumental Sólido com Tipografia de Linhagem */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-monolith font-bold tracking-tight leading-[1.15] max-w-4xl mx-auto text-white uppercase">
            {heroPhrase.lead}{" "}
            <span className="text-[#FF4D58]">
              {heroPhrase.highlight}
            </span>
          </h1>

          {/* Subtítulo Técnico e Focado em Autonomia e Regras */}
          <p className="mt-6 text-sm sm:text-lg text-[#C4C6CC] max-w-2xl mx-auto leading-relaxed font-mono">
            Elimine a fragilidade das planilhas e o desgaste de cobranças invasivas. Presença em 1 toque na lona, auditoria de carência por normas oficiais de federações e faturamento via PIX direto na conta da sua academia.
          </p>

          {/* Ações Sólidas de Conversão */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/cadastrar-academia"
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-7 py-3 text-xs sm:text-sm font-black text-[#F4F4F1] bg-[#D9232E] hover:bg-[#B51A24] active:scale-95 rounded transition-all cursor-pointer uppercase font-mono tracking-wider border border-[#D9232E] shadow-sm"
            >
              <span>Cadastrar Academia</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#simulador"
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-7 py-3 text-xs sm:text-sm font-bold text-white border border-[#3C4049] bg-[#1F2126] hover:bg-[#25272D] rounded transition-colors font-mono uppercase tracking-wider"
            >
              <span>Abrir Console Interativo</span>
            </a>
          </div>

          {/* Grade de 4 Pilares Técnicos Sólidos de 1px Black */}
          <div className="mt-14 pt-8 border-t border-[#3C4049] grid grid-cols-2 md:grid-cols-4 gap-3 max-w-4xl mx-auto text-left">
            <div className="p-3.5 rounded bg-[#1F2126] border border-[#3C4049] flex items-center space-x-3">
              <div className="w-8 h-8 rounded bg-[#25272D] border border-[#3C4049] text-[#FF4D58] flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Chamada na Lona</p>
                <p className="text-[10px] font-tech text-[#C4C6CC]">1 toque no celular</p>
              </div>
            </div>

            <div className="p-3.5 rounded bg-[#1F2126] border border-[#3C4049] flex items-center space-x-3">
              <div className="w-8 h-8 rounded bg-[#25272D] border border-[#3C4049] text-amber-400 flex items-center justify-center shrink-0">
                <Globe className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Landing Page</p>
                <p className="text-[10px] font-tech text-[#C4C6CC]">Site próprio da academia</p>
              </div>
            </div>

            <div className="p-3.5 rounded bg-[#1F2126] border border-[#3C4049] flex items-center space-x-3">
              <div className="w-8 h-8 rounded bg-[#25272D] border border-[#3C4049] text-cyan-400 flex items-center justify-center shrink-0">
                <CreditCard className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">PIX Direto</p>
                <p className="text-[10px] font-tech text-[#C4C6CC]">Zero comissões retidas</p>
              </div>
            </div>

            <div className="p-3.5 rounded bg-[#1F2126] border border-[#3C4049] flex items-center space-x-3">
              <div className="w-8 h-8 rounded bg-[#25272D] border border-[#3C4049] text-[#FF4D58] flex items-center justify-center shrink-0">
                <Smartphone className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Passaporte PWA</p>
                <p className="text-[10px] font-tech text-[#C4C6CC]">Sua marca instalável</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Simulador Interativo do Tatame HUD */}
      <section id="simulador" className="py-16 sm:py-20 bg-[#18191C]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-[11px] font-tech font-bold uppercase tracking-widest text-[#FF4D58] block mb-2">
              INSTRUMENTAÇÃO AO VIVO
            </span>
            <h2 className="text-2xl sm:text-3xl font-monolith font-bold text-white uppercase tracking-tight">
              Experimente o Painel Operacional do Tatame
            </h2>
            <p className="text-xs sm:text-sm text-[#C4C6CC] mt-2 font-mono">
              Teste chamadas instantâneas, auditoria de faixa CBJJ e personalização da sua marca em tempo real.
            </p>
          </div>

          <CombatSimulator />
        </div>
      </section>

      {/* Ticker Infinito de Federações e Conformidades */}
      <FederationTicker />

      {/* Vitrine / Slide das Academias Parceiras Cadastradas */}
      <AcademiesShowcase academies={academies} />

      {/* Comparativo Sólido: A Desordem das Planilhas vs O Santuário de Linhagem */}
      <DojoPainVsGain />

      {/* Bento Grid de Arquitetura de Tatame & Recursos de Ponta */}
      <DojoBentoGrid />

      {/* Plataforma 100% Preparada para Todas as Artes Marciais */}
      <MartialArtsShowcase />

      {/* Normas Oficiais CBJJ / IBJJF Integradas à Plataforma */}
      <div id="regras">
        <IBJJFRulesSection primaryColor="#D9232E" academyName="TATAMER" />
      </div>

      {/* Planos Institucionais */}
      <PricingSection />

      {/* Perguntas Frequentes (FAQ) de Mestres e Gestores */}
      <DojoFaqSection />

      {/* CTA Final Sólido e Institucional */}
      <section className="py-20 bg-[#1F2126] border-t border-[#3C4049]">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="w-12 h-12 rounded bg-[#25272D] border border-[#3C4049] flex items-center justify-center mx-auto mb-5 text-[#FF4D58]">
            <Shield className="w-6 h-6" />
          </div>
          <h2 className="text-2xl sm:text-4xl font-monolith font-bold text-white tracking-wide uppercase">
            Eleve o Padrão Institucional do seu Tatame
          </h2>
          <p className="mt-3 text-[#C4C6CC] text-xs sm:text-sm max-w-xl mx-auto leading-relaxed font-mono">
            Cadastre sua academia. Estabeleça regras oficiais de faixa, organize turmas e receba um ambiente digital seguro e exclusivo para mestres e atletas.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/cadastrar-academia"
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-8 py-3 font-mono font-black text-xs sm:text-sm text-[#F4F4F1] bg-[#D9232E] hover:bg-[#B51A24] rounded transition-colors uppercase tracking-wider border border-[#D9232E]"
            >
              <span>Cadastrar Minha Academia</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
            <a
              href="#planos"
              className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 text-xs sm:text-sm font-mono font-bold text-[#C4C6CC] hover:text-white border border-[#3C4049] bg-[#25272D] hover:bg-[#25272D] rounded transition-colors uppercase"
            >
              Consultar Planos
            </a>
          </div>
        </div>
      </section>

      {/* Rodapé Oficial da Plataforma */}
      <footer className="py-12 bg-[#1F2126] border-t border-[#3C4049] text-xs text-[#C4C6CC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-center text-center space-y-6">
          <Link href="/" title="Voltar para a página inicial" className="hover:opacity-90 transition-opacity">
            <TatamerLogo variant="horizontal" size="sm" />
          </Link>

          {/* Links do Rodapé em Linha Fluida e Limpa */}
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[#C4C6CC] font-mono text-xs">
            <Link href="/cadastrar-academia" className="text-[#F4F4F1] hover:text-white transition-colors">
              Cadastrar Academia
            </Link>
            <span className="text-[#3C4049] hidden sm:inline">&bull;</span>
            <Link href="/administrator" className="hover:text-[#F4F4F1] transition-colors">
              Acesso Administrativo
            </Link>
            <span className="text-[#3C4049] hidden sm:inline">&bull;</span>
            <Link href="/termos-de-uso" className="hover:text-[#F4F4F1] transition-colors">
              Termos de Uso
            </Link>
            <span className="text-[#3C4049] hidden sm:inline">&bull;</span>
            <Link href="/privacidade" className="hover:text-[#F4F4F1] transition-colors">
              Privacidade & LGPD
            </Link>
          </div>

          <p className="text-[#979BA6] font-mono text-[11px] pt-2 border-t border-[#3C4049]/60 w-full max-w-2xl">
            &copy; 2026 TATAMER &bull; Plataforma de Gestão e Governança de Artes Marciais. Todos os direitos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
