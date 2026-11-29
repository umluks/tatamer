"use client";

import React from "react";
import { 
  X, 
  Check, 
  ShieldCheck, 
  Flame 
} from "lucide-react";

export function DojoPainVsGain() {
  const pains = [
    {
      title: "Cadernos de presença rasgados e planilhas confusas",
      desc: "Presenças anotadas à mão que se perdem no suor do tatame, gerando injustiça no cômputo de graduação.",
    },
    {
      title: "Cobranças invasivas e constrangedoras via WhatsApp",
      desc: "O mestre perde autoridade e tempo cobrando mensalidades atrasadas manualmente todo início de mês.",
    },
    {
      title: "Intermediários bancários retendo percentuais do tatame",
      desc: "Taxas recorrentes de 3,5% a 5% drenadas do caixa da academia a cada mensalidade paga por cartão ou boleto.",
    },
    {
      title: "Dúvidas e discussões sobre tempo de faixa e carência",
      desc: "Falta de comprovação histórica transparente das aulas, abrindo brechas para questionamentos desnecessários.",
    },
    {
      title: "Histórico de graduações e faixas sem registro seguro",
      desc: "Sem registro auditado das faixas e certificados da academia, dependendo de papéis avulsos que se perdem.",
    },
  ];

  const gains = [
    {
      title: "Ato de Presença em 1 Toque na borda do tatame",
      desc: "Registro de assiduidade em segundos no smartphone pelo professor, sincronizado instantaneamente.",
    },
    {
      title: "PIX Direto com QR Code oficial do Banco Central",
      desc: "O praticante liquida a mensalidade diretamente na conta da academia, sem intermediários comendo a margem do tatame.",
    },
    {
      title: "100% da receita mantida integralmente na academia",
      desc: "Zero comissões retidas pela plataforma. O patrimônio do centro de treinamento pertence apenas a ele.",
    },
    {
      title: "Normas de Graduações & Faixas oficiais por federação",
      desc: "Carência temporal mínima, idade regulamentar e presenças validadas com emissão de diploma em alta resolução.",
    },
    {
      title: "Passaporte Marcial PWA com a identidade do seu Tatame",
      desc: "Aplicativo exclusivo instalado no smartphone do atleta com as cores, logotipo e identidade da sua academia.",
    },
  ];

  return (
    <section className="py-20 bg-[#1C1C1C] border-t border-[#414141]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <span className="text-[11px] font-tech font-bold uppercase tracking-widest text-[#FFC107] block mb-2">
            MUDANÇA DE PARADIGMA
          </span>
          <h2 className="text-2xl sm:text-4xl font-monolith font-bold text-white tracking-wide uppercase">
            A Desordem do Amadorismo vs. A Governança do Tatame
          </h2>
          <p className="mt-3 text-xs sm:text-sm text-[#A5A5A5] leading-relaxed font-mono">
            Substitua a improvisação das planilhas por uma infraestrutura institucional digna da história da sua arte marcial.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Lado Arcaico */}
          <div className="p-6 sm:p-8 rounded bg-[#191919] border border-[#414141] flex flex-col justify-between">
            <div>
              <div className="flex items-center space-x-3 mb-6 pb-4 border-b border-[#292929]">
                <div className="w-8 h-8 rounded bg-[#292929] border border-[#414141] text-zinc-400 flex items-center justify-center font-mono text-xs font-bold">
                  ✕
                </div>
                <div>
                  <span className="text-[10px] font-tech uppercase text-[#A5A5A5] block">A Rotina Fragmentada</span>
                  <h3 className="text-base font-bold text-white">Cadernos, Planilhas & Desgaste</h3>
                </div>
              </div>

              <div className="space-y-4">
                {pains.map((pain, idx) => (
                  <div key={idx} className="flex items-start space-x-3 text-xs">
                    <span className="w-4 h-4 rounded bg-[#292929] text-zinc-500 flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-mono">
                      ✕
                    </span>
                    <div>
                      <p className="font-bold text-zinc-300">{pain.title}</p>
                      <p className="text-[11px] text-[#A5A5A5] mt-0.5 leading-relaxed">{pain.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#292929] text-[11px] font-tech text-[#A5A5A5] flex justify-between">
              <span>STATUS: VULNERÁVEL</span>
              <span className="text-zinc-500 font-bold">GESTÃO ARCAICA</span>
            </div>
          </div>

          {/* Lado FightCore */}
          <div className="p-6 sm:p-8 rounded bg-[#292929] border border-[#414141] flex flex-col justify-between">
            <div>
              <div className="flex items-center space-x-3 mb-6 pb-4 border-b border-[#414141]">
                <div className="w-8 h-8 rounded bg-[#FFC107] text-white flex items-center justify-center font-mono text-xs font-bold">
                  ✓
                </div>
                <div>
                  <span className="text-[10px] font-tech uppercase text-[#FFC107] block">O Padrão Institucional</span>
                  <h3 className="text-base font-bold text-white">O Códice Operacional FightCore</h3>
                </div>
              </div>

              <div className="space-y-4">
                {gains.map((gain, idx) => (
                  <div key={idx} className="flex items-start space-x-3 text-xs">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-white">{gain.title}</p>
                      <p className="text-[11px] text-[#A5A5A5] mt-0.5 leading-relaxed">{gain.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#414141] text-[11px] font-tech text-emerald-400 flex justify-between">
              <span>STATUS: SOBERANO & AUDITADO</span>
              <span className="font-bold">EXCELÊNCIA MARCIAL</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
