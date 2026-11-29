import Link from "next/link";
import { LandingHeader } from "@/components/layout/LandingHeader";
import { FightCoreLogo } from "@/components/ui/FightCoreLogo";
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
  Award,
  CreditCard,
  Smartphone,
  MessageCircle,
  Globe
} from "lucide-react";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function FightCoreHomePage() {
  const academies = await AcademyService.getPublicActiveTenants();

  return (
    <div className="min-h-screen bg-[#1C1C1C] text-[#F5F5F5] selection:bg-[#FFC107] selection:text-[#191919] relative">
      {/* Barra de Notificação Superior com Estilo Monolítico Black */}
      <div className="w-full bg-[#191919] border-b border-[#414141] py-2 px-4 text-center text-[11px] text-[#A5A5A5] font-tech flex items-center justify-center space-x-2">
        <span className="w-1.5 h-1.5 rounded-full bg-[#FFC107]" />
        <span className="text-white font-bold">FIGHTCORE ARCHITECTURE:</span>
        <span>Landing page própria, chamada em 1 toque na lona e liquidação direta na chave do tatame sem taxas.</span>
        <a href="#simulador" className="hidden sm:inline text-[#FFC107] hover:underline font-bold ml-1 transition-colors">
          Console operacional &rarr;
        </a>
      </div>

      {/* Barra de Navegação Monolítica */}
      <LandingHeader />

      {/* Hero Principal Autoral & Monumental (Black + Red + White) */}
      <section className="relative pt-16 sm:pt-24 pb-16 bg-[#1C1C1C] border-b border-[#414141]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          {/* Selo Marcial / Hanko */}
          <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded bg-[#191919] border border-[#414141] text-xs font-tech font-bold mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FFC107]" />
            <span className="uppercase text-[#A5A5A5] tracking-wider">Códice Operacional de Artes Marciais</span>
          </div>

          {/* Título Monumental Sólido com Tipografia de Linhagem */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-monolith font-bold tracking-tight leading-[1.15] max-w-4xl mx-auto text-white uppercase">
            A Disciplina do Tatame.{" "}
            <span className="text-[#FFC107]">
              A Governança Soberana do seu Tatame.
            </span>
          </h1>

          {/* Subtítulo Técnico e Focado em Autonomia e Regras */}
          <p className="mt-6 text-sm sm:text-lg text-[#A5A5A5] max-w-2xl mx-auto leading-relaxed font-mono">
            Elimine a fragilidade das planilhas e o desgaste de cobranças invasivas. Presença em 1 toque na lona, auditoria de carência por normas oficiais de federações e faturamento via PIX direto na conta da sua academia.
          </p>

          {/* Ações Sólidas de Conversão */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/cadastrar-academia"
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-7 py-3 text-xs sm:text-sm font-black text-[#191919] bg-[#FFC107] hover:bg-[#E5A900] active:scale-95 rounded transition-all cursor-pointer uppercase font-mono tracking-wider border border-[#FFC107] shadow-sm"
            >
              <span>Cadastrar Academia</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#simulador"
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-7 py-3 text-xs sm:text-sm font-bold text-white border border-[#414141] bg-[#191919] hover:bg-[#292929] rounded transition-colors font-mono uppercase tracking-wider"
            >
              <span>Abrir Console Interativo</span>
            </a>
          </div>

          {/* Grade de 4 Pilares Técnicos Sólidos de 1px Black */}
          <div className="mt-14 pt-8 border-t border-[#414141] grid grid-cols-2 md:grid-cols-4 gap-3 max-w-4xl mx-auto text-left">
            <div className="p-3.5 rounded bg-[#191919] border border-[#414141] flex items-center space-x-3">
              <div className="w-8 h-8 rounded bg-[#292929] border border-[#414141] text-[#FFC107] flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Chamada na Lona</p>
                <p className="text-[10px] font-tech text-[#A5A5A5]">1 toque no celular</p>
              </div>
            </div>

            <div className="p-3.5 rounded bg-[#191919] border border-[#414141] flex items-center space-x-3">
              <div className="w-8 h-8 rounded bg-[#292929] border border-[#414141] text-amber-400 flex items-center justify-center shrink-0">
                <Globe className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Landing Page</p>
                <p className="text-[10px] font-tech text-[#A5A5A5]">Site próprio da academia</p>
              </div>
            </div>

            <div className="p-3.5 rounded bg-[#191919] border border-[#414141] flex items-center space-x-3">
              <div className="w-8 h-8 rounded bg-[#292929] border border-[#414141] text-cyan-400 flex items-center justify-center shrink-0">
                <CreditCard className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">PIX Direto</p>
                <p className="text-[10px] font-tech text-[#A5A5A5]">Zero comissões retidas</p>
              </div>
            </div>

            <div className="p-3.5 rounded bg-[#191919] border border-[#414141] flex items-center space-x-3">
              <div className="w-8 h-8 rounded bg-[#292929] border border-[#414141] text-[#FFC107] flex items-center justify-center shrink-0">
                <Smartphone className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Passaporte PWA</p>
                <p className="text-[10px] font-tech text-[#A5A5A5]">Sua marca instalável</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Simulador Interativo do Tatame HUD */}
      <section id="simulador" className="py-16 sm:py-20 bg-[#1C1C1C]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-[11px] font-tech font-bold uppercase tracking-widest text-[#FFC107] block mb-2">
              INSTRUMENTAÇÃO AO VIVO
            </span>
            <h2 className="text-2xl sm:text-3xl font-monolith font-bold text-white uppercase tracking-tight">
              Experimente o Painel Operacional do Tatame
            </h2>
            <p className="text-xs sm:text-sm text-[#A5A5A5] mt-2 font-mono">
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
        <IBJJFRulesSection primaryColor="#FFC107" academyName="FightCore" />
      </div>

      {/* Planos Institucionais */}
      <PricingSection />

      {/* Perguntas Frequentes (FAQ) de Mestres e Gestores */}
      <DojoFaqSection />

      {/* CTA Final Sólido e Institucional */}
      <section className="py-20 bg-[#191919] border-t border-[#414141]">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="w-12 h-12 rounded bg-[#292929] border border-[#414141] flex items-center justify-center mx-auto mb-5 text-[#FFC107]">
            <Shield className="w-6 h-6" />
          </div>
          <h2 className="text-2xl sm:text-4xl font-monolith font-bold text-white tracking-wide uppercase">
            Eleve o Padrão Institucional do seu Tatame
          </h2>
          <p className="mt-3 text-[#A5A5A5] text-xs sm:text-sm max-w-xl mx-auto leading-relaxed font-mono">
            Cadastre sua academia. Estabeleça regras oficiais de faixa, organize turmas e receba um ambiente digital seguro e exclusivo para mestres e atletas.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/cadastrar-academia"
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-8 py-3 font-mono font-black text-xs sm:text-sm text-[#191919] bg-[#FFC107] hover:bg-[#E5A900] rounded transition-colors uppercase tracking-wider border border-[#FFC107]"
            >
              <span>Cadastrar Minha Academia</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
            <a
              href="#planos"
              className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 text-xs sm:text-sm font-mono font-bold text-[#A5A5A5] hover:text-white border border-[#414141] bg-[#292929] hover:bg-[#292929] rounded transition-colors uppercase"
            >
              Consultar Planos
            </a>
          </div>
        </div>
      </section>

      {/* Rodapé Oficial da Plataforma */}
      <footer className="py-12 bg-[#191919] border-t border-[#414141] text-xs text-[#A5A5A5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-center text-center space-y-6">
          <Link href="/" title="Voltar para a página inicial" className="hover:opacity-90 transition-opacity">
            <FightCoreLogo variant="horizontal" size="sm" />
          </Link>

          {/* Links do Rodapé em Linha Fluida e Limpa */}
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[#A5A5A5] font-mono text-xs">
            <a
              href="https://wa.me/5561981580353?text=Ol%C3%A1%2C%20gostaria%20de%20saber%20mais%20sobre%20o%20FightCore."
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#FFC107] hover:underline font-bold transition-colors flex items-center space-x-1.5"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#FFC107]" />
              <span>Fale Conosco: (61) 98158-0353</span>
            </a>
            <span className="text-[#414141] hidden sm:inline">&bull;</span>
            <Link href="/super-admin" className="hover:text-white transition-colors">
              Acesso Administrativo
            </Link>
            <span className="text-[#414141] hidden sm:inline">&bull;</span>
            <Link href="/termos-de-uso" className="hover:text-white transition-colors">
              Termos de Uso
            </Link>
            <span className="text-[#414141] hidden sm:inline">&bull;</span>
            <Link href="/privacidade" className="hover:text-white transition-colors">
              Privacidade & LGPD
            </Link>
          </div>

          <p className="text-[#A5A5A5] font-mono text-[11px] pt-2 border-t border-[#414141]/60 w-full max-w-2xl">
            &copy; 2026 FightCore &bull; Plataforma de Gestão e Governança de Artes Marciais. Todos os direitos reservados.
          </p>
        </div>
      </footer>

      {/* Botão Flutuante de Contato WhatsApp */}
      <a
        href="https://wa.me/5561981580353?text=Ol%C3%A1%2C%20gostaria%20de%20saber%20mais%20sobre%20o%20FightCore."
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-5 right-5 z-40 px-4 py-2.5 rounded-full bg-[#292929] hover:bg-[#292929] text-white border border-[#414141] hover:border-emerald-500/60 shadow-2xl flex items-center space-x-2 text-xs font-mono font-bold transition-all group"
        title="Fale Conosco no WhatsApp (61) 98158-0353"
      >
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
        </span>
        <MessageCircle className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
        <span>Fale Conosco</span>
      </a>
    </div>
  );
}
