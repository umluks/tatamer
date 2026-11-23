import Link from "next/link";
import { LandingHeader } from "@/components/layout/LandingHeader";
import { FightCoreLogo } from "@/components/ui/FightCoreLogo";
import { AcademiesShowcase } from "@/components/landing/AcademiesShowcase";
import { MartialArtsShowcase } from "@/components/landing/MartialArtsShowcase";
import { IBJJFRulesSection } from "@/components/landing/IBJJFRulesSection";
import { AcademyService } from "@/core/services/academyService";
import { 
  Shield, 
  Smartphone, 
  Users, 
  Calendar, 
  Award, 
  CreditCard, 
  CheckCircle2, 
  ArrowRight, 
  Globe, 
  Sparkles,
  ChevronRight
} from "lucide-react";

export default async function FightCoreHomePage() {
  const academies = await AcademyService.getPublicActiveTenants();

  const features = [
    {
      icon: <Globe className="w-6 h-6 text-[#FF2E4D]" />,
      title: "Landing Page Própria & Atração de Novos Atletas",
      description: "Página pública moderna e otimizada para o Google com horários, corpo docente, fotos do tatame e formulário de aula experimental direto no WhatsApp.",
    },
    {
      icon: <Smartphone className="w-6 h-6 text-[#FF2E4D]" />,
      title: "Aplicativo PWA com a Marca da sua Academia",
      description: "Seus atletas e professores instalam o app exclusivo com seu logotipo e suas cores na tela inicial do celular, sem burocracia de lojas de aplicativos.",
    },
    {
      icon: <Calendar className="w-6 h-6 text-[#FF2E4D]" />,
      title: "Chamada em Tatame em 1 Toque",
      description: "O professor registra presenças individuais ou em lote em segundos pelo celular. Histórico seguro de assiduidade e métricas de consistência no treino.",
    },
    {
      icon: <Award className="w-6 h-6 text-[#FF2E4D]" />,
      title: "Graduações & Diplomas Oficiais em Lote (PDF/ZIP)",
      description: "Controle de faixas, graus e carência de tempo baseado nas normas da CBJJ/IBJJF e federações oficiais. Emissão de certificados em alta definição prontos para impressão.",
    },
    {
      icon: <CreditCard className="w-6 h-6 text-[#FF2E4D]" />,
      title: "Mensalidades via PIX Direto sem Taxas",
      description: "Gere QR Codes oficiais do Banco Central direto para a chave do seu dojô, sem intermediários comendo sua margem. Baixa manual instantânea e controle de inadimplência.",
    },
    {
      icon: <Users className="w-6 h-6 text-[#FF2E4D]" />,
      title: "Portal do Atleta & Área dos Pais (Kids)",
      description: "Linha do tempo de evolução de faixas, histórico de combates, currículo de posições técnicas e transparência completa para os responsáveis de atletas infantojuvenis.",
    },
  ];

  const plans = [
    {
      name: "Starter",
      price: "149",
      desc: "Ideal para dojos e academias iniciando a profissionalização e organização do tatame.",
      features: [
        "Até 60 alunos ativos no tatame",
        "Até 3 professores credenciados",
        "Landing page pública personalizada",
        "App PWA instalável com a sua marca",
        "Chamada presencial em lote no celular",
        "Controle de faixas e graduações",
        "Mural de avisos do dojô",
      ],
      highlight: false,
    },
    {
      name: "Pro",
      price: "279",
      desc: "O plano mais escolhido por mestres e academias consolidadas em ritmo de expansão.",
      features: [
        "Até 200 alunos ativos no tatame",
        "Até 8 professores credenciados",
        "Tudo do plano Starter incluso",
        "Gestão financeira de mensalidades",
        "Geração de QR Code PIX direto sem taxas",
        "Emissão de diplomas oficiais em PDF",
        "CRM & Funil de captação de aulas experimentais",
        "Biblioteca de técnicas e vídeos instrutivos",
        "Portal do Aluno e Área dos Pais (Kids)",
      ],
      highlight: true,
      badge: "Mais Escolhido • Melhor Custo-Benefício",
    },
    {
      name: "Business",
      price: "449",
      desc: "Para grandes centros de treinamento, filiais e redes de artes marciais.",
      features: [
        "Até 500 alunos ativos no tatame",
        "Até 20 professores credenciados",
        "Tudo do plano Pro incluso",
        "Suporte a até 3 unidades do dojô",
        "Emissão de diplomas em lote compactados (ZIP)",
        "Relatórios analíticos de retenção de atletas",
        "Consultor com regras oficiais de federações",
        "Suporte técnico prioritário",
      ],
      highlight: false,
    },
  ];

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 selection:bg-[#FF2E4D] selection:text-white">
      {/* Barra de Navegação Responsiva */}
      <LandingHeader />

      {/* Hero Principal */}
      <section className="relative pt-20 pb-24 overflow-hidden bg-[#09090B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full border border-[#FF2E4D]/30 bg-[#FF2E4D]/10 text-[#FF637D] text-xs font-semibold mb-8 backdrop-blur-sm shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-[#FF2E4D]" />
            <span>A plataforma de alta performance feita para quem vive o tatame</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.1] max-w-5xl mx-auto text-white">
            A essência da luta.{" "}
            <span className="text-[#FF2E4D]">
              A gestão definitiva do seu dojô.
            </span>
          </h1>

          <p className="mt-6 text-base sm:text-xl text-zinc-300 max-w-3xl mx-auto font-normal leading-relaxed">
            Elimine de vez as planilhas manuais e perdas de mensalidades. Automatize chamadas presenciais em segundos, controle graduações com normas oficiais da CBJJ/IBJJF, emita certificados em PDF e receba via PIX direto na sua chave — tudo com landing page e aplicativo PWA exclusivos com o nome e as cores da sua academia.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/cadastrar-academia"
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-8 py-4 text-sm font-bold text-white bg-[#FF2E4D] hover:bg-[#E02442] active:bg-[#C91A36] rounded-xl shadow-xl shadow-[#FF2E4D]/25 active:scale-[0.98] transition-all cursor-pointer"
            >
              <span>Cadastrar Minha Academia</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#planos"
              className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 text-sm font-semibold text-zinc-200 border border-[#24242F] hover:border-[#FF2E4D]/50 bg-[#14141A] rounded-xl hover:bg-[#1A1A22] transition-all"
            >
              Conhecer Planos & Recursos
            </a>
          </div>

          {/* Micro-Pillars de Destaque */}
          <div className="mt-14 pt-10 border-t border-[#1C1C24] grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto text-left">
            <div className="p-3.5 rounded-2xl bg-[#121217] border border-[#24242F] flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-red-950/50 border border-red-500/40 text-red-400 flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Chamada Ágil</p>
                <p className="text-[11px] text-zinc-400">1 toque no tatame</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#121217] border border-[#24242F] flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-amber-950/50 border border-amber-500/40 text-amber-400 flex items-center justify-center shrink-0">
                <Award className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Normas Oficiais</p>
                <p className="text-[11px] text-zinc-400">CBJJ, IBJJF & regras</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#121217] border border-[#24242F] flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shrink-0">
                <CreditCard className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">PIX Sem Taxas</p>
                <p className="text-[11px] text-zinc-400">Direto na sua conta</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#121217] border border-[#24242F] flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-blue-950/50 border border-blue-500/40 text-blue-400 flex items-center justify-center shrink-0">
                <Smartphone className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">App Próprio PWA</p>
                <p className="text-[11px] text-zinc-400">Sua marca no celular</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Vitrine / Slide de Propaganda das Academias Cadastradas */}
      <AcademiesShowcase academies={academies} />

      {/* Funcionalidades */}
      <section id="funcionalidades" className="py-24 bg-[#0E0E12] border-y border-[#24242F] relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-xs font-bold uppercase tracking-widest text-[#FF2E4D] mb-3">
              Recursos de Alta Performance
            </h2>
            <p className="text-3xl sm:text-4xl font-extrabold text-white">
              Projetado para quem vive e respira o tatame
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {features.map((item, idx) => (
              <div
                key={idx}
                className="p-8 rounded-2xl bg-[#14141A] border border-[#24242F] hover:border-[#FF2E4D]/60 transition-all group hover:-translate-y-1 shadow-lg"
              >
                <div className="w-12 h-12 rounded-xl bg-[#FF2E4D]/10 border border-[#FF2E4D]/25 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  {item.icon}
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-white mb-2.5 group-hover:text-[#FF637D] transition-colors">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Plataforma 100% Preparada para Todas as Artes Marciais */}
      <MartialArtsShowcase />

      {/* Normas Oficiais CBJJ / IBJJF Integradas à Plataforma */}
      <IBJJFRulesSection primaryColor="#FF2E4D" academyName="FightCore" />

      {/* Planos e Preços */}
      <section id="planos" className="py-24 bg-[#09090B] relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-xs font-bold uppercase tracking-widest text-[#FF2E4D] mb-3">
              Planos Transparentes
            </h2>
            <p className="text-3xl sm:text-4xl font-extrabold text-white">
              Escolha o plano ideal para a sua academia
            </p>
            <p className="mt-4 text-zinc-400 text-sm">
              Sem fidelidade abusiva. Evolua seu plano conforme a quantidade de alunos em tatame cresce.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
            {plans.map((plan, idx) => (
              <div
                key={idx}
                className={`relative flex flex-col justify-between p-8 rounded-3xl transition-all ${
                  plan.highlight
                    ? "bg-[#15151E] border-2 border-[#FF2E4D] shadow-2xl shadow-[#FF2E4D]/15 lg:-translate-y-2"
                    : "bg-[#121217] border border-[#24242F] hover:border-zinc-700"
                }`}
              >
                {plan.badge && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 bg-[#FF2E4D] rounded-full text-[10px] font-black uppercase tracking-wider text-white shadow-md">
                    {plan.badge}
                  </div>
                )}

                <div>
                  <h3 className="text-2xl font-black text-white">{plan.name}</h3>
                  <p className="text-xs text-zinc-400 mt-2 min-h-[36px]">{plan.desc}</p>

                  <div className="mt-6 flex items-baseline">
                    <span className="text-zinc-500 text-sm font-semibold">R$</span>
                    <span className="text-5xl font-black text-white tracking-tight ml-1">{plan.price}</span>
                    <span className="text-zinc-500 text-xs ml-2">/mês</span>
                  </div>

                  <ul className="mt-8 space-y-3.5 text-sm">
                    {plan.features.map((feat, fIdx) => (
                      <li key={fIdx} className="flex items-center space-x-3 text-zinc-200">
                        <CheckCircle2 className="w-4 h-4 text-[#FF2E4D] shrink-0" />
                        <span className="text-xs sm:text-sm">{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 pt-6 border-t border-[#24242F]">
                  <Link
                    href={`/cadastrar-academia?plano=${plan.name.toLowerCase()}`}
                    className={`w-full py-3.5 px-4 rounded-xl font-bold text-xs sm:text-sm text-center block transition-all cursor-pointer ${
                      plan.highlight
                        ? "bg-[#FF2E4D] hover:bg-[#E02442] active:bg-[#C91A36] text-white shadow-lg shadow-[#FF2E4D]/25"
                        : "bg-[#1C1C24] hover:bg-[#252530] text-white border border-[#2A2A38]"
                    }`}
                  >
                    Começar com {plan.name}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="py-24 bg-[#0E0E12] border-t border-[#24242F] relative overflow-hidden">
        <div className="max-w-5xl mx-auto px-4 text-center relative z-10">
          <div className="w-16 h-16 rounded-2xl bg-[#FF2E4D]/10 border border-[#FF2E4D]/25 flex items-center justify-center mx-auto mb-6 text-[#FF2E4D] shadow-lg shadow-[#FF2E4D]/10">
            <Shield className="w-8 h-8" />
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Pronto para levar a disciplina do tatame para a gestão do seu dojô?
          </h2>
          <p className="mt-5 text-zinc-400 text-sm sm:text-lg max-w-2xl mx-auto leading-relaxed">
            Solicite o credenciamento da sua academia hoje mesmo. Configure suas regras de faixa, suas turmas e receba um ambiente digital exclusivo e seguro para você e seus alunos.
          </p>
          <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/cadastrar-academia"
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-10 py-4 font-bold text-sm text-white bg-[#FF2E4D] hover:bg-[#E02442] active:bg-[#C91A36] rounded-xl shadow-xl shadow-[#FF2E4D]/25 active:scale-[0.98] transition-all cursor-pointer"
            >
              <span>Credenciar Minha Academia Agora</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
            <a
              href="#planos"
              className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 text-sm font-semibold text-zinc-300 border border-[#24242F] hover:border-zinc-700 bg-[#14141A] rounded-xl hover:bg-[#1A1A22] transition-all"
            >
              Ver Planos de Assinatura
            </a>
          </div>
        </div>
      </section>

      {/* Rodapé */}
      <footer className="py-12 bg-[#070709] border-t border-[#1E1E26] text-xs text-zinc-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-6">
          <Link href="/" title="Voltar para a página inicial" className="hover:opacity-90 transition-opacity">
            <FightCoreLogo variant="horizontal" size="sm" />
          </Link>
          <p>© 2026 FightCore — A essência da luta. A gestão da sua academia. Todos os direitos reservados.</p>
          <div className="flex items-center space-x-6 text-zinc-400">
            <Link href="/super-admin" className="hover:text-[#FF2E4D] transition-colors">Painel Super Admin</Link>
            <Link href="/termos-de-uso" className="hover:text-white transition-colors">Termos de Uso</Link>
            <Link href="/privacidade" className="hover:text-white transition-colors">Privacidade (LGPD)</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
