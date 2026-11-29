"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Scale, ShieldCheck, FileText, Lock, CheckCircle2, Home } from "lucide-react";
import { FightCoreLogo } from "@/components/ui/FightCoreLogo";

export default function TermosDeUsoPage({ defaultTab = "terms" }: { defaultTab?: "terms" | "privacy" } = {}) {
  const [activeTab, setActiveTab] = useState<"terms" | "privacy">(defaultTab);

  return (
    <div className="min-h-screen bg-[#1C1C1C] text-[#F5F5F5] flex flex-col selection:bg-[#FFC107] selection:text-[#191919]">
      {/* Header Oficial */}
      <header className="border-b border-[#414141] bg-[#191919]/90 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 h-18 flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-3 group">
            <FightCoreLogo variant="horizontal" size="sm" />
          </Link>

          <div className="flex items-center space-x-3">
            <Link
              href="/"
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white hover:bg-[#292929] border border-[#414141] transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Voltar ao Início</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="max-w-4xl mx-auto px-4 py-12 flex-1 w-full">
        {/* Banner do Título */}
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-[#292929] border border-[#414141] text-[#FFC107] text-xs font-bold mb-4 shadow-sm">
            <Scale className="w-4 h-4" />
            <span>Documentação Legal Oficial FightCore</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Termos de Uso & Privacidade
          </h1>
          <p className="mt-3 text-xs sm:text-sm text-zinc-400">
            Regulamento operacional da plataforma SaaS FightCore, compromisso com a LGPD e diretrizes para tatames e praticantes de artes marciais.
          </p>
        </div>

        {/* Abas Alternadoras */}
        <div className="flex justify-center mb-8">
          <div className="p-1.5 bg-[#191919] border border-[#414141] rounded-2xl flex space-x-1 shadow-lg">
            <button
              onClick={() => setActiveTab("terms")}
              className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center space-x-2 ${
                activeTab === "terms"
                  ? "bg-[#FFC107] text-[#191919] font-black shadow-md"
                  : "text-zinc-400 hover:text-white hover:bg-[#292929]"
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Termos de Uso da Plataforma</span>
            </button>
            <button
              onClick={() => setActiveTab("privacy")}
              className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center space-x-2 ${
                activeTab === "privacy"
                  ? "bg-[#FFC107] text-[#191919] font-black shadow-md"
                  : "text-zinc-400 hover:text-white hover:bg-[#292929]"
              }`}
            >
              <Lock className="w-4 h-4" />
              <span>Política de Privacidade (LGPD)</span>
            </button>
          </div>
        </div>

        {/* Card do Documento */}
        <div className="bg-[#121217] border border-[#24242F] rounded-3xl p-6 sm:p-10 shadow-2xl relative overflow-hidden">
          {activeTab === "terms" ? (
            <div className="space-y-8 text-sm sm:text-base text-zinc-300 leading-relaxed">
              <div className="p-5 rounded-2xl bg-[#181820] border border-[#24242F] space-y-1.5">
                <h3 className="font-bold text-white flex items-center space-x-2 text-sm sm:text-base">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  <span>Resumo do Contrato de Software (SaaS B2B):</span>
                </h3>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  A plataforma FightCore oferece às academias contratantes infraestrutura tecnológica completa com isolamento de dados por Row Level Security (RLS), emissão de cobranças com PIX direto para a chave da academia (sem taxas sobre as mensalidades) e apoio às normas esportivas oficiais.
                </p>
              </div>

              <section>
                <h2 className="text-lg sm:text-xl font-bold text-white mb-2 flex items-center space-x-2">
                  <span className="text-[#FF2E4D]">1.</span>
                  <span>Objeto e Licenciamento</span>
                </h2>
                <p className="text-zinc-300 leading-relaxed text-sm">
                  Estes Termos de Uso regem a disponibilização e utilização da plataforma FightCore por academias, professores, alunos e responsáveis legais. O software é fornecido sob modelo de licença de uso temporário e revogável como serviço na nuvem (Software as a Service - SaaS), concedendo acesso a módulos de chamada em tatame, gestão de alunos, controle financeiro e regras normativas de artes marciais.
                </p>
              </section>

              <section>
                <h2 className="text-lg sm:text-xl font-bold text-white mb-2 flex items-center space-x-2">
                  <span className="text-[#FF2E4D]">2.</span>
                  <span>Isolamento Multi-Tenant e Segurança de Dados</span>
                </h2>
                <p className="text-zinc-300 leading-relaxed text-sm">
                  Cada academia contratante possui um identificador exclusivo (<em>tenant_id</em>) e isolamento lógico absoluto no banco de dados através de políticas de <strong>Row Level Security (RLS)</strong> no PostgreSQL. É estritamente vedado qualquer acesso cruzado de informações entre diferentes academias cadastradas na plataforma.
                </p>
              </section>

              <section>
                <h2 className="text-lg sm:text-xl font-bold text-white mb-2 flex items-center space-x-2">
                  <span className="text-[#FF2E4D]">3.</span>
                  <span>Responsabilidade Médica, Física e no Tatame</span>
                </h2>
                <p className="text-zinc-300 leading-relaxed text-sm">
                  A prática de artes marciais (Jiu-Jitsu, Muay Thai, Judô, Boxe, Karatê, MMA, Defesa Pessoal, etc.) pressupõe esforço físico intenso e risco inerente de contato físico. A CONTRATANTE (academia/tatame) e seus respectivos professores e instrutores credenciados são os <strong>únicos e exclusivos responsáveis</strong> pela:
                </p>
                <ul className="list-disc pl-5 mt-2 space-y-1 text-zinc-300 text-sm">
                  <li>Exigência, verificação e arquivamento de atestados médicos de aptidão física dos atletas;</li>
                  <li>Aplicação de ficha de anamnese e identificação de comorbidades ou restrições de saúde;</li>
                  <li>Supervisão técnica presencial dos treinos, sparrings (roliças) e simulações de combate;</li>
                  <li>Atendimento de primeiros socorros e infraestrutura de segurança do tatame.</li>
                </ul>
                <p className="text-zinc-400 text-xs mt-2 italic">
                  A FightCore não realiza consultoria médica, não avalia a saúde dos praticantes e não responde por quaisquer lesões, danos corporais ou incidentes ocorridos nas dependências da academia.
                </p>
              </section>

              <section>
                <h2 className="text-lg sm:text-xl font-bold text-white mb-2 flex items-center space-x-2">
                  <span className="text-[#FF2E4D]">4.</span>
                  <span>Pagamentos e Chave PIX da Academia (Sem Intermediação)</span>
                </h2>
                <p className="text-zinc-300 leading-relaxed text-sm">
                  A plataforma gera faturas e payloads de QR Code PIX (padrão EMV BR Code BACEN) diretamente vinculados à chave bancária cadastrada pelo administrador do tatame. A FightCore:
                </p>
                <ul className="list-disc pl-5 mt-2 space-y-1 text-zinc-300 text-sm">
                  <li>Não retém, não custodia e não movimenta os valores pagos pelos alunos;</li>
                  <li>Não cobra taxa percentual ou taxa por transação sobre as mensalidades da academia;</li>
                  <li>Não se responsabiliza por chaves cadastradas incorretamente pelo administrador.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-lg sm:text-xl font-bold text-white mb-2 flex items-center space-x-2">
                  <span className="text-[#FF2E4D]">5.</span>
                  <span>Graduações e Normas CBJJ / IBJJF</span>
                </h2>
                <p className="text-zinc-300 leading-relaxed text-sm">
                  Os recursos de recomendação de graduação baseados nos regulamentos oficiais das federações esportivas (CBJJ, IBJJF, IJF, CBKB) constituem ferramenta de suporte pedagógico. A decisão de promoção de faixas, graus e a chancela oficial dos diplomas em PDF permanece como prerrogativa indelegável dos mestres e faixas-pretas responsáveis técnicos da academia.
                </p>
              </section>

              <section>
                <h2 className="text-lg sm:text-xl font-bold text-white mb-2 flex items-center space-x-2">
                  <span className="text-[#FF2E4D]">6.</span>
                  <span>Planos, Cancelamento e Exportação</span>
                </h2>
                <p className="text-zinc-300 leading-relaxed text-sm">
                  A assinatura do FightCore SaaS não possui carência ou fidelidade abusiva para planos mensais. A academia poderá cancelar sua assinatura a qualquer momento através do contato de suporte, sendo garantido o direito de exportar a base de alunos e dados cadastrais antes do encerramento final da conta.
                </p>
              </section>
            </div>
          ) : (
            <div className="space-y-8 text-sm sm:text-base text-zinc-300 leading-relaxed">
              <div className="p-5 rounded-2xl bg-[#181820] border border-[#24242F] space-y-1.5">
                <h3 className="font-bold text-white flex items-center space-x-2 text-sm sm:text-base">
                  <ShieldCheck className="w-5 h-5 text-cyan-400" />
                  <span>Conformidade com a Lei Geral de Proteção de Dados (LGPD):</span>
                </h3>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  A FightCore adota práticas rígidas de governança de dados pessoais, assegurando confidencialidade, integridade e os direitos fundamentais de liberdade e privacidade previstos na Lei Federal nº 13.709/2018.
                </p>
              </div>

              <section>
                <h2 className="text-lg sm:text-xl font-bold text-white mb-2 flex items-center space-x-2">
                  <span className="text-cyan-400">1.</span>
                  <span>Quais Dados Pessoais Coletamos</span>
                </h2>
                <p className="text-zinc-300 leading-relaxed text-sm">
                  Coletamos apenas as informações estritamente necessárias para a gestão do tatame:
                </p>
                <ul className="list-disc pl-5 mt-2 space-y-1 text-zinc-300 text-sm">
                  <li><strong>Dados Cadastrais:</strong> Nome completo, CPF, e-mail, telefone/WhatsApp e data de nascimento;</li>
                  <li><strong>Dados do Tatame:</strong> Presenças em aula, modalidade praticada, histórico de faixas e graus;</li>
                  <li><strong>Dados de Menores de Idade (Kids):</strong> Nome do menor, data de nascimento e dados de contato do responsável legal que autorizou o cadastro;</li>
                  <li><strong>Dados de Saúde (Sensíveis):</strong> Informações médicas de anamnese fornecidas voluntariamente para fins de segurança durante as aulas práticas.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-lg sm:text-xl font-bold text-white mb-2 flex items-center space-x-2">
                  <span className="text-cyan-400">2.</span>
                  <span>Tratamento de Dados de Menores de Idade</span>
                </h2>
                <p className="text-zinc-300 leading-relaxed text-sm">
                  O cadastro de atletas menores de 18 anos no programa Kids ou Juvenil exige consentimento expresso e inequívoco de pelo menos um dos pais ou responsável legal, nos exatos termos do Artigo 14 da LGPD. As notificações e faturas relativas aos menores são direcionadas exclusivamente aos seus responsáveis cadastrados.
                </p>
              </section>

              <section>
                <h2 className="text-lg sm:text-xl font-bold text-white mb-2 flex items-center space-x-2">
                  <span className="text-cyan-400">3.</span>
                  <span>Garantia de Não Compartilhamento e Não Venda</span>
                </h2>
                <p className="text-zinc-300 leading-relaxed text-sm">
                  A FightCore <strong>jamais venderá, compartilhará, alugará ou cederá dados pessoais</strong> de praticantes de artes marciais ou gestores a terceiros, birôs de crédito ou anunciantes. Os dados residem em servidores em nuvem de padrão internacional (PostgreSQL / Supabase) com criptografia em repouso e em trânsito.
                </p>
              </section>

              <section>
                <h2 className="text-lg sm:text-xl font-bold text-white mb-2 flex items-center space-x-2">
                  <span className="text-cyan-400">4.</span>
                  <span>Direitos do Titular de Dados</span>
                </h2>
                <p className="text-zinc-300 leading-relaxed text-sm">
                  A qualquer momento, o titular dos dados (ou responsável legal) poderá solicitar:
                </p>
                <ul className="list-disc pl-5 mt-2 space-y-1 text-zinc-300 text-sm">
                  <li>Acesso e confirmação dos dados pessoais armazenados;</li>
                  <li>Correção de dados incompletos, inexatos ou desatualizados;</li>
                  <li>Anonimização, bloqueio ou eliminação de dados desnecessários;</li>
                  <li>Revogação do consentimento para recebimento de comunicações opcionais.</li>
                </ul>
              </section>
            </div>
          )}
        </div>

        {/* Rodapé da Página */}
        <div className="mt-8 text-center text-xs text-zinc-500 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 FightCore Tecnologia & Gestão de Tatame. Todos os direitos reservados.</p>
          <div className="flex items-center space-x-4">
            <Link href="/" className="hover:text-white transition-colors">Página Inicial</Link>
            <Link href="/cadastrar-academia" className="hover:text-white transition-colors">Cadastrar Academia</Link>
          </div>
        </div>
      </main>
    </div>
  );
}
