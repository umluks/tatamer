"use client";

import React from "react";
import { 
  Award, 
  Smartphone, 
  Calendar, 
  QrCode, 
  ScrollText, 
  ArrowRight
} from "lucide-react";

export function DojoBentoGrid() {
  return (
    <section id="funcionalidades" className="py-20 bg-[#18191C] border-t border-[#3C4049]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <span className="text-[11px] font-tech font-bold uppercase tracking-widest text-[#FF4D58] block mb-2">
            FUNCIONALIDADES DA PLATAFORMA
          </span>
          <h2 className="text-2xl sm:text-4xl font-monolith font-bold text-white tracking-wide uppercase">
            Funcionalidades do Templo Marcial
          </h2>
          <p className="mt-3 text-xs sm:text-sm text-[#C4C6CC] leading-relaxed font-mono">
            Engenharia de software concebida para artes marciais: disciplina de presença, formação de atletas e independência financeira.
          </p>
        </div>

        {/* Bento Grid Sólido */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Card 1: Normas & Graduações de Faixas (7 cols) */}
          <div className="md:col-span-7 p-6 sm:p-8 rounded bg-[#25272D] border border-[#3C4049] flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded bg-[#25272D] border border-[#3C4049] text-[#FF4D58] flex items-center justify-center mb-5">
                <Award className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-tech font-bold uppercase tracking-wider text-[#FF4D58]">
                Conformidade Oficial CBJJ / IBJJF / IJF
              </span>
              <h3 className="text-xl font-bold text-white mt-1">
                Auditoria Rigorosa de Carência & Diplomas Oficiais
              </h3>
              <p className="text-xs sm:text-sm text-[#C4C6CC] mt-2.5 leading-relaxed">
                Algoritmos que validam prazos mínimos de permanência em cada faixa, critérios de idade por regulamento e volume de horas no tatame. Emissão instantânea de certificados em alta resolução com assinatura digital e lotes compactados ZIP para exames de faixa.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-[#3C4049] flex flex-wrap items-center justify-between text-xs text-[#C4C6CC] gap-2 font-mono">
              <span className="text-[11px]">CONFORMIDADE: CBJJ & FEDERAÇÕES TRADICIONAIS</span>
              <a href="#regras" className="text-white hover:text-[#FF4D58] font-bold flex items-center space-x-1 transition-colors">
                <span>Examinar Normas/Regras</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#FF4D58]" />
              </a>
            </div>
          </div>

          {/* Card 2: App White-Label PWA (5 cols) */}
          <div className="md:col-span-5 p-6 sm:p-8 rounded bg-[#25272D] border border-[#3C4049] flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded bg-[#25272D] border border-[#3C4049] text-violet-400 flex items-center justify-center mb-5">
                <Smartphone className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-tech font-bold uppercase tracking-wider text-violet-400">
                Identidade Inegociável
              </span>
              <h3 className="text-xl font-bold text-white mt-1">
                Passaporte PWA com o Brasão do seu Tatame
              </h3>
              <p className="text-xs sm:text-sm text-[#C4C6CC] mt-2.5 leading-relaxed">
                Seus atletas instalam um aplicativo puro com a marca, as cores e a autoridade da sua escola na tela inicial do celular, sem logotipos de terceiros ou taxas de lojas de aplicativos.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-[#3C4049] text-xs font-tech text-[#C4C6CC] flex justify-between">
              <span>INSTALAÇÃO: DIRETA</span>
              <span className="text-violet-400 font-bold">PWA SOBERANO</span>
            </div>
          </div>

          {/* Card 3: Chamada de Tatame (4 cols) */}
          <div className="md:col-span-4 p-6 rounded bg-[#25272D] border border-[#3C4049] flex flex-col justify-between">
            <div>
              <div className="w-9 h-9 rounded bg-[#25272D] border border-[#3C4049] text-emerald-400 flex items-center justify-center mb-4">
                <Calendar className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-tech font-bold uppercase tracking-wider text-emerald-400">
                Ato de Presença
              </span>
              <h4 className="text-base font-bold text-white mt-1">
                Chamada na Lona em 1 Toque
              </h4>
              <p className="text-xs text-[#C4C6CC] mt-2 leading-relaxed">
                O professor faz a chamada em segundos na borda do tatame pelo celular. Os dados computam automaticamente a assiduidade e o progresso de graus.
              </p>
            </div>

            <div className="mt-5 pt-3 border-t border-[#3C4049] text-[11px] font-tech text-emerald-400 font-bold">
              100% OPERACIONAL OFFLINE
            </div>
          </div>

          {/* Card 4: PIX Direto (4 cols) */}
          <div className="md:col-span-4 p-6 rounded bg-[#25272D] border border-[#3C4049] flex flex-col justify-between">
            <div>
              <div className="w-9 h-9 rounded bg-[#25272D] border border-[#3C4049] text-cyan-400 flex items-center justify-center mb-4">
                <QrCode className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-tech font-bold uppercase tracking-wider text-cyan-400">
                Soberania Financeira
              </span>
              <h4 className="text-base font-bold text-white mt-1">
                PIX Direto na Chave do Tatame
              </h4>
              <p className="text-xs text-[#C4C6CC] mt-2 leading-relaxed">
                Geração em tempo real do payload EMV do Banco Central. O dinheiro cai diretamente na conta do centro de treinamento, sem retenção de taxas percentuais.
              </p>
            </div>

            <div className="mt-5 pt-3 border-t border-[#3C4049] text-[11px] font-tech text-cyan-400 font-bold">
              0% TAXA DE PLATAFORMA
            </div>
          </div>

          {/* Card 5: Memorial de Mestria & Graduações (4 cols) */}
          <div className="md:col-span-4 p-6 rounded bg-[#25272D] border border-[#3C4049] flex flex-col justify-between">
            <div>
              <div className="w-9 h-9 rounded bg-[#25272D] border border-[#3C4049] text-amber-400 flex items-center justify-center mb-4">
                <ScrollText className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-tech font-bold uppercase tracking-wider text-amber-400">
                Tradição & Mérito
              </span>
              <h4 className="text-base font-bold text-white mt-1">
                Memorial de Mestria & Graduações
              </h4>
              <p className="text-xs text-[#C4C6CC] mt-2 leading-relaxed">
                Histórico completo dos exames de faixa, registro inviolável de certificados emitidos e memorial de evolução de cada praticante formado na academia.
              </p>
            </div>

            <div className="mt-5 pt-3 border-t border-[#3C4049] text-[11px] font-tech text-amber-400 font-bold">
              HISTÓRICO DE MESTRIA
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
