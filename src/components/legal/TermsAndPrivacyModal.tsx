"use client";

import { useState, useEffect } from "react";
import { 
  FileText, 
  ShieldCheck, 
  X, 
  Lock, 
  CheckCircle2, 
  AlertCircle, 
  Scale, 
  Users, 
  CreditCard, 
  ExternalLink 
} from "lucide-react";

interface TermsAndPrivacyModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: "terms" | "privacy";
}

export function TermsAndPrivacyModal({
  isOpen,
  onClose,
  defaultTab = "terms",
}: TermsAndPrivacyModalProps) {
  const [activeTab, setActiveTab] = useState<"terms" | "privacy">(defaultTab);

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div 
        className="bg-[#121217] border border-[#24242F] rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho do Modal */}
        <div className="p-5 sm:p-6 border-b border-[#24242F] flex items-center justify-between bg-[#0E0E12]">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-red-950/60 border border-red-500/50 flex items-center justify-center text-[#FF2E4D]">
              {activeTab === "terms" ? <Scale className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white flex items-center space-x-2">
                <span>{activeTab === "terms" ? "Termos de Uso da Plataforma" : "Política de Privacidade (LGPD)"}</span>
              </h3>
              <p className="text-[11px] text-zinc-400">
                FightCore SaaS &bull; Versão 2.4 &bull; Atualizado em Novembro de 2026
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-[#1A1A22] border border-[#24242F] text-zinc-400 hover:text-white transition-colors cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Abas Alternadoras */}
        <div className="px-6 pt-3 bg-[#0E0E12] border-b border-[#24242F] flex space-x-2">
          <button
            onClick={() => setActiveTab("terms")}
            className={`px-4 py-2 text-xs font-bold rounded-t-xl border-t border-x transition-colors cursor-pointer flex items-center space-x-1.5 ${
              activeTab === "terms"
                ? "bg-[#121217] text-white border-[#24242F] border-b-transparent"
                : "text-zinc-400 hover:text-zinc-200 border-transparent"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Termos de Uso</span>
          </button>

          <button
            onClick={() => setActiveTab("privacy")}
            className={`px-4 py-2 text-xs font-bold rounded-t-xl border-t border-x transition-colors cursor-pointer flex items-center space-x-1.5 ${
              activeTab === "privacy"
                ? "bg-[#121217] text-white border-[#24242F] border-b-transparent"
                : "text-zinc-400 hover:text-zinc-200 border-transparent"
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Política de Privacidade (LGPD)</span>
          </button>
        </div>

        {/* Corpo do Conteúdo com Scroll */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs sm:text-sm text-zinc-300 leading-relaxed font-normal">
          {activeTab === "terms" ? (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-[#181820] border border-[#24242F] text-xs space-y-1">
                <p className="font-semibold text-white flex items-center space-x-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Resumo Operacional para Gestores & Tatames:</span>
                </p>
                <p className="text-zinc-300">
                  A FightCore é uma plataforma de software como serviço (SaaS) multi-tenant que organiza alunos, turmas, presenças, regras esportivas e mensalidades com PIX direto para a conta da sua academia. Não cobramos taxas por transação e seus dados são isolados por criptografia e RLS.
                </p>
              </div>

              <div>
                <h4 className="text-sm sm:text-base font-bold text-white mb-2">1. Objeto e Natureza dos Serviços</h4>
                <p>
                  A plataforma FightCore concede à CONTRATANTE (academia, tatame ou centro de treinamento) uma licença temporária, não exclusiva e intransferível de uso do software para gestão operacional, controle de matrículas de atletas, chamada em tatame, graduação técnica de artes marciais e emissão de cobranças.
                </p>
              </div>

              <div>
                <h4 className="text-sm sm:text-base font-bold text-white mb-2">2. Isolamento de Dados e Multi-Tenancy</h4>
                <p>
                  Cada academia contratante opera em ambiente logicamente isolado através de <em>Row Level Security (RLS)</em> no banco de dados. Os dados cadastrais, financeiros e registros médicos/anamneses de uma academia jamais são compartilhados ou acessíveis por outros tenants ou terceiros não autorizados.
                </p>
              </div>

              <div>
                <h4 className="text-sm sm:text-base font-bold text-white mb-2">3. Responsabilidade Técnica, Médica e Física no Tatame</h4>
                <p>
                  A prática de artes marciais (Jiu-Jitsu, Muay Thai, Judô, Boxe, Karatê, MMA, entre outras) envolve esforço físico intenso e riscos inerentes de combate corporal. A CONTRATANTE e seus respectivos professores e instrutores são os únicos e exclusivos responsáveis pela avaliação de aptidão física, exigência e guarda de atestados médicos, ficha de anamnese, supervisão durante os treinos e cumprimento das normas de primeiros socorros. A FightCore não se responsabiliza por lesões, acidentes ou eventos ocorridos durante a prática das atividades nas dependências do tatame.
                </p>
              </div>

              <div>
                <h4 className="text-sm sm:text-base font-bold text-white mb-2">4. Pagamentos via PIX Direto (Sem Intermediação)</h4>
                <p>
                  A FightCore disponibiliza funcionalidade de geração de cobranças e QR Code PIX no padrão EMV BR Code BACEN diretamente vinculado à chave PIX cadastrada pela própria academia. A plataforma não atua como instituição de pagamento, não retém valores, não custodia saldos e não cobra percentual sobre as mensalidades pagas pelos alunos. A conciliação e baixa manual ou automática são de responsabilidade do administrador do tatame.
                </p>
              </div>

              <div>
                <h4 className="text-sm sm:text-base font-bold text-white mb-2">5. Graduações, Normas CBJJ/IBJJF e Emissão de Certificados</h4>
                <p>
                  As ferramentas de recomendação de graduação baseadas nas normas oficiais da CBJJ/IBJJF constituem auxílio administrativo e pedagógico. A decisão final, outorga de faixas, graus e assinatura dos certificados emitidos em PDF é de competência estrita e exclusiva dos mestres e professores devidamente credenciados perante suas respectivas federações.
                </p>
              </div>

              <div>
                <h4 className="text-sm sm:text-base font-bold text-white mb-2">6. Cancelamento e Exportação de Dados</h4>
                <p>
                  Não há fidelidade abusiva ou multas rescisórias desproporcionais para planos mensais. A academia poderá cancelar sua assinatura a qualquer momento e solicitar a exportação integral de sua base de alunos e relatórios cadastrais antes do encerramento da conta.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-[#181820] border border-[#24242F] text-xs space-y-1">
                <p className="font-semibold text-white flex items-center space-x-1.5">
                  <ShieldCheck className="w-4 h-4 text-cyan-400" />
                  <span>Compromisso com a Lei Geral de Proteção de Dados (Lei 13.709/2018):</span>
                </p>
                <p className="text-zinc-300">
                  Coletamos apenas os dados estritamente necessários para a prestação do serviço de gestão esportiva, com segurança de nível bancário e total respeito à privacidade de alunos, pais e responsáveis.
                </p>
              </div>

              <div>
                <h4 className="text-sm sm:text-base font-bold text-white mb-2">1. Dados Coletados e Finalidade</h4>
                <p>
                  A plataforma trata dados pessoais fornecidos pelas academias e pelos próprios atletas ou seus responsáveis legais, tais como: nome completo, CPF, e-mail, telefone/WhatsApp, data de nascimento, histórico de graduações e presenças em aula. A finalidade exclusiva do tratamento é a identificação, chamada em aula, controle de cobrança e histórico pedagógico marcial.
                </p>
              </div>

              <div>
                <h4 className="text-sm sm:text-base font-bold text-white mb-2">2. Proteção de Dados de Crianças e Adolescentes (Kids)</h4>
                <p>
                  No âmbito das turmas infantis (Kids e Juvenil), o tratamento de dados pessoais de menores de idade é realizado estritamente com o consentimento e sob a tutela de seus pais ou responsáveis legais, em conformidade com o Artigo 14 da LGPD. Dados médicos de anamnese (alergias, condições cardíacas, medicamentos de uso contínuo) são classificados como dados sensíveis e possuem acesso restrito aos professores e administradores autorizados da respectiva academia.
                </p>
              </div>

              <div>
                <h4 className="text-sm sm:text-base font-bold text-white mb-2">3. Não Compartilhamento e Não Comercialização</h4>
                <p>
                  A FightCore <strong>nunca comercializa, aluga ou cede dados pessoais</strong> cadastrados na plataforma para anunciantes, corretores ou terceiros. O compartilhamento ocorre estritamente com provedores essenciais de infraestrutura em nuvem (ex: Supabase / PostgreSQL) sob termos rígidos de confidencialidade.
                </p>
              </div>

              <div>
                <h4 className="text-sm sm:text-base font-bold text-white mb-2">4. Segurança da Informação e Criptografia</h4>
                <p>
                  Todas as comunicações entre o navegador e nossos servidores são protegidas por criptografia HTTPS / TLS 1.3. As senhas de acesso são salvas utilizando algoritmos irreversíveis de hash com salt (bcrypt), impedindo a visualização por qualquer membro da nossa equipe técnica.
                </p>
              </div>

              <div>
                <h4 className="text-sm sm:text-base font-bold text-white mb-2">5. Direitos do Titular de Dados</h4>
                <p>
                  O titular dos dados (ou seu responsável legal) tem direito a confirmar a existência de tratamento, acessar seus dados, solicitar a correção de dados incompletos ou inexatos, e requerer a exclusão de seus dados pessoais do sistema, ressalvadas as obrigações legais de guarda fiscal e contábil pela academia.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Rodapé do Modal */}
        <div className="p-4 sm:p-5 border-t border-[#24242F] bg-[#0E0E12] flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-[11px] text-zinc-500 text-center sm:text-left">
            Ao utilizar o sistema, você concorda plenamente com estas diretrizes.
          </span>
          <div className="flex items-center space-x-2">
            <button
              onClick={onClose}
              className="px-6 py-2.5 rounded-xl text-xs font-black bg-[#FFC107] hover:bg-[#E5A900] text-[#191919] shadow-md transition-all cursor-pointer"
            >
              Entendi e Concordo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
