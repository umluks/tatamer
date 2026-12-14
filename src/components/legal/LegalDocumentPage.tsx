"use client";

import { useState } from "react";
import Link from "next/link";
import { Scale, ShieldCheck, FileText, Lock, CheckCircle2, Home } from "lucide-react";
import { TatamerLogo } from "@/components/ui/TatamerLogo";

export function LegalDocumentPage({ defaultTab = "terms" }: { defaultTab?: "terms" | "privacy" }) {
  const [activeTab, setActiveTab] = useState<"terms" | "privacy">(defaultTab);

  return (
    <div className="min-h-screen bg-[#18191C] text-[#F4F4F1] flex flex-col selection:bg-[#D9232E] selection:text-[#F4F4F1]">
      <header className="border-b border-[#3C4049] bg-[#1F2126]/90 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 h-18 flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-3 group">
            <TatamerLogo variant="horizontal" size="sm" />
          </Link>
          <div className="flex items-center space-x-3">
            <Link
              href="/"
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white hover:bg-[#25272D] border border-[#3C4049] transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Voltar ao Início</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-12 flex-1 w-full">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-[#25272D] border border-[#3C4049] text-[#FF4D58] text-xs font-bold mb-4 shadow-sm">
            <Scale className="w-4 h-4" />
            <span>Documentação Legal Oficial TATAMER • Versão 2026.1</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Termos de Uso &amp; Privacidade
          </h1>
          <p className="mt-3 text-xs sm:text-sm text-zinc-400">
            Regulamento operacional da plataforma SaaS TATAMER, compromisso com a LGPD e diretrizes para tatames e praticantes de artes marciais.
          </p>
        </div>

        <div className="flex justify-center mb-8">
          <div className="p-1.5 bg-[#1F2126] border border-[#3C4049] rounded-2xl flex space-x-1 shadow-lg">
            <button
              onClick={() => setActiveTab("terms")}
              className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center space-x-2 ${
                activeTab === "terms"
                  ? "bg-[#D9232E] text-[#F4F4F1] font-black shadow-md"
                  : "text-zinc-400 hover:text-white hover:bg-[#25272D]"
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Termos de Uso da Plataforma</span>
            </button>
            <button
              onClick={() => setActiveTab("privacy")}
              className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center space-x-2 ${
                activeTab === "privacy"
                  ? "bg-[#D9232E] text-[#F4F4F1] font-black shadow-md"
                  : "text-zinc-400 hover:text-white hover:bg-[#25272D]"
              }`}
            >
              <Lock className="w-4 h-4" />
              <span>Política de Privacidade (LGPD)</span>
            </button>
          </div>
        </div>

        <div className="bg-[#1F2126] border border-[#3C4049] rounded-3xl p-6 sm:p-10 shadow-2xl relative overflow-hidden">
          {activeTab === "terms" ? (
            <div className="space-y-8 text-sm sm:text-base text-zinc-300 leading-relaxed">
              <div className="p-5 rounded-2xl bg-[#25272D] border border-[#3C4049] space-y-1.5">
                <h3 className="font-bold text-white flex items-center space-x-2 text-sm sm:text-base">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  <span>Resumo do Contrato de Software (SaaS B2B):</span>
                </h3>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  A plataforma TATAMER oferece às academias contratantes infraestrutura tecnológica com isolamento de dados por Row Level Security (RLS), emissão de cobranças com PIX direto para a chave da academia (sem taxas sobre as mensalidades) e apoio às normas esportivas oficiais.
                </p>
              </div>
              <section>
                <h2 className="text-lg sm:text-xl font-bold text-white mb-2">1. Objeto e Licenciamento</h2>
                <p className="text-zinc-300 leading-relaxed text-sm">
                  Estes Termos de Uso regem a disponibilização e utilização da plataforma TATAMER por academias, professores, alunos e responsáveis legais em modelo SaaS (Software as a Service).
                </p>
              </section>
              <section>
                <h2 className="text-lg sm:text-xl font-bold text-white mb-2">2. Isolamento Multi-Tenant e Segurança</h2>
                <p className="text-zinc-300 leading-relaxed text-sm">
                  Cada academia contratante possui um identificador exclusivo (<em>tenant_id</em>) e isolamento lógico no banco de dados através de políticas de Row Level Security (RLS) no PostgreSQL.
                </p>
              </section>
              <section>
                <h2 className="text-lg sm:text-xl font-bold text-white mb-2">3. Responsabilidade Médica e no Tatame</h2>
                <p className="text-zinc-300 leading-relaxed text-sm">
                  A academia contratante e seus professores credenciados são os únicos responsáveis pela exigência de atestados médicos, anamnese presencial, supervisão de treinos e primeiros socorros.
                </p>
              </section>
              <section>
                <h2 className="text-lg sm:text-xl font-bold text-white mb-2">4. Pagamentos e Chave PIX Direta</h2>
                <p className="text-zinc-300 leading-relaxed text-sm">
                  A TATAMER gera payloads EMV BR Code vinculados diretamente à chave PIX cadastrada pela academia, sem reter ou custodiar valores de mensalidades dos alunos.
                </p>
              </section>
            </div>
          ) : (
            <div className="space-y-8 text-sm sm:text-base text-zinc-300 leading-relaxed">
              <div className="p-5 rounded-2xl bg-[#25272D] border border-[#3C4049] space-y-1.5">
                <h3 className="font-bold text-white flex items-center space-x-2 text-sm sm:text-base">
                  <ShieldCheck className="w-5 h-5 text-cyan-400" />
                  <span>Conformidade com a LGPD (Lei nº 13.709/2018):</span>
                </h3>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  A TATAMER adota práticas de governança de dados pessoais assegurando confidencialidade, integridade, minimização e exercício dos direitos dos titulares.
                </p>
              </div>
              <section>
                <h2 className="text-lg sm:text-xl font-bold text-white mb-2">1. Dados Pessoais e Sensíveis</h2>
                <p className="text-zinc-300 leading-relaxed text-sm">
                  Coletamos dados cadastrais (nome, CPF, e-mail, telefone, nascimento), histórico esportivo (presenças e graduações) e informações de saúde fornecidas para segurança na prática esportiva.
                </p>
              </section>
              <section>
                <h2 className="text-lg sm:text-xl font-bold text-white mb-2">2. Proteção de Menores (Art. 14 LGPD)</h2>
                <p className="text-zinc-300 leading-relaxed text-sm">
                  O cadastro de atletas menores de 18 anos exige vinculação obrigatória do responsável legal, para quem são direcionadas comunicações, termos e cobranças.
                </p>
              </section>
              <section>
                <h2 className="text-lg sm:text-xl font-bold text-white mb-2">3. Direitos do Titular e Contato DPO</h2>
                <p className="text-zinc-300 leading-relaxed text-sm">
                  Titulares autenticados podem exportar seus dados cadastrais diretamente pelo Portal do Aluno ou solicitar correção/eliminação junto à academia controladora ou pelo canal de privacidade (<code className="text-cyan-400">privacidade@tatamer.com.br</code>).
                </p>
              </section>
            </div>
          )}
        </div>

        <div className="mt-8 text-center text-xs text-[#979BA6] flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>&copy; 2026 TATAMER Tecnologia &amp; Gestão de Tatame. Todos os direitos reservados.</p>
          <div className="flex items-center space-x-4">
            <Link href="/" className="hover:text-white transition-colors">Página Inicial</Link>
            <Link href="/cadastrar-academia" className="hover:text-white transition-colors">Cadastrar Academia</Link>
          </div>
        </div>
      </main>
    </div>
  );
}
