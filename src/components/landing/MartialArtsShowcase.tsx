"use client";

import { useState } from "react";
import { DEFAULT_MODALITIES, DefaultModality } from "@/core/services/modalityDefaults";
import { 
  ShieldCheck, 
  Award, 
  Check, 
  BookOpen, 
  Shirt,
  ArrowRight
} from "lucide-react";

// Principais modalidades de artes marciais suportadas
const TRADITIONAL_KEYS: Array<keyof typeof DEFAULT_MODALITIES> = [
  "jiu-jitsu",
  "judo",
  "muay-thai",
  "boxe",
  "karate",
  "mma",
  "taekwondo",
  "wrestling",
  "kickboxing",
  "no-gi",
];

export function MartialArtsShowcase() {
  const [selectedKey, setSelectedKey] = useState<string>("jiu-jitsu");

  const currentModality: DefaultModality = DEFAULT_MODALITIES[selectedKey] || DEFAULT_MODALITIES["jiu-jitsu"];

  return (
    <section id="modalidades" className="py-20 bg-[#1C1C1C] border-t border-[#414141]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Cabeçalho da Seção */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#FFC107] block mb-2">
            ARTES MARCIAIS
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight uppercase">
            Plataforma Especializada nas Principais Artes Marciais
          </h2>
          <p className="mt-3 text-xs sm:text-sm text-[#A5A5A5] leading-relaxed">
            Respeito absoluto às raízes marciais, uniformes regulamentares e sistemas oficiais de graduação de cada modalidade, com carências e critérios rigorosos das federações internacionais.
          </p>
        </div>

        {/* Seletor Sólido de Modalidades */}
        <div className="flex flex-wrap justify-center gap-2 mb-8 max-w-4xl mx-auto">
          {TRADITIONAL_KEYS.map((key) => {
            const mod = DEFAULT_MODALITIES[key];
            if (!mod) return null;
            const isSelected = selectedKey === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedKey(key)}
                className={`px-5 py-2.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer uppercase ${
                  isSelected
                    ? "bg-[#FFC107] text-[#191919] shadow-md shadow-[#FFC107]/20 scale-105"
                    : "bg-[#292929] text-[#A5A5A5] hover:text-white border border-[#414141] hover:border-[#FFC107]/40"
                }`}
              >
                <span>{mod.name}</span>
              </button>
            );
          })}
        </div>

        {/* Card Principal Sólido */}
        <div className="p-6 sm:p-8 rounded-2xl bg-[#292929] border border-[#414141]">
          {/* Topo do Card */}
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between pb-5 border-b border-[#414141] gap-4">
            <div>
              <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                {currentModality.name}
              </h3>
              <p className="text-xs text-[#A5A5A5] mt-1">
                {currentModality.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded bg-[#191919] border border-[#414141] text-zinc-300 flex items-center space-x-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Entidade: {currentModality.governingBody}</span>
              </span>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded bg-[#FFC107] text-[#191919]">
                OFICIAL
              </span>
            </div>
          </div>

          {/* Grid de Informações & Resumo */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
            {/* Coluna 1: Resumo Pedagógico & Histórico */}
            <div className="lg:col-span-7 space-y-4">
              <div className="p-4 rounded-xl bg-[#191919] border border-[#414141] space-y-2">
                <div className="flex items-center space-x-2 text-[#FFC107]">
                  <BookOpen className="w-4 h-4" />
                  <h4 className="text-xs font-mono font-bold uppercase text-white">
                    Metodologia & Tradição da Luta
                  </h4>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  {currentModality.summary}
                </p>
              </div>

              {/* Funcionalidades & Fundamentos Técnicos */}
              <div className="p-4 rounded-xl bg-[#191919] border border-[#414141] space-y-2.5">
                <h4 className="text-[10px] font-mono font-bold uppercase text-[#A5A5A5]">
                  Funcionalidades & Fundamentos
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {currentModality.focus.map((item, idx) => (
                    <div key={idx} className="flex items-start space-x-2 text-xs text-zinc-300">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Uniforme Regulamentar */}
              {currentModality.uniformRules && (
                <div className="p-3.5 rounded-xl bg-[#191919] border border-[#414141] flex items-center space-x-3 text-xs text-zinc-300">
                  <Shirt className="w-4 h-4 text-[#FFC107] shrink-0" />
                  <div>
                    <span className="font-bold text-white block">Regulamento de Vestimenta / Quimono:</span>
                    <span className="text-[#A5A5A5] text-[11px]">{currentModality.uniformRules}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Coluna 2: Sistema Oficial de Graduação Suportado no FightCore */}
            <div className="lg:col-span-5 space-y-4">
              <div className="p-5 rounded-xl bg-[#191919] border border-[#414141] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-[#FFC107]">
                    <Award className="w-4 h-4" />
                    <h4 className="text-xs font-mono font-bold uppercase text-white">
                      Escala Oficial de Graduações
                    </h4>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-400 font-bold uppercase">
                    Auditada
                  </span>
                </div>

                <p className="text-[11px] text-[#A5A5A5]">
                  O FightCore calcula carências de tempo, aulas mínimas e emite os diplomas oficiais em PDF:
                </p>

                <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-1">
                  {currentModality.ranks.map((rank, rIdx) => (
                    <div
                      key={rIdx}
                      className="p-2.5 rounded-lg bg-[#292929] border border-[#414141] flex items-center justify-between"
                    >
                      <div className="flex items-center space-x-2.5">
                        <div
                          style={{
                            backgroundColor: rank.beltColor || "#FFFFFF",
                            borderColor: rank.beltColor === "#000000" ? "#414141" : rank.beltColor === "#FFFFFF" ? "#CCCCCC" : rank.beltColor,
                          }}
                          className="w-4 h-4 rounded-sm border shrink-0"
                        />
                        <div>
                          <p className="text-xs font-bold text-white leading-tight">{rank.rankName}</p>
                          <p className="text-[10px] font-mono text-[#A5A5A5]">
                            Mínimo: {rank.minMonthsRequired} meses
                          </p>
                        </div>
                      </div>

                      <div className="text-right font-mono text-[11px]">
                        <span className="text-emerald-400 font-bold">
                          {rank.minClassesRequired} aulas
                        </span>
                        {rank.maxStripes > 0 && (
                          <span className="text-[10px] text-[#A5A5A5] block">
                            Até {rank.maxStripes} graus
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Botão de Ação Direta */}
              <div className="p-4 rounded-xl bg-[#292929] border border-[#414141] flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-white block">Cadastre sua Academia</span>
                  <span className="text-[11px] text-[#A5A5A5]">Gerencie turmas de {currentModality.name}</span>
                </div>
                <a
                  href="/cadastrar-academia"
                  className="px-4 py-2 rounded-xl bg-[#FFC107] hover:bg-[#E5A900] text-[#191919] text-xs font-mono font-bold uppercase transition-colors shrink-0 shadow-md shadow-[#FFC107]/20"
                >
                  Cadastrar Academia
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
