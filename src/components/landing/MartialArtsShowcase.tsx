"use client";

import { useState } from "react";
import { DEFAULT_MODALITIES, DefaultModality } from "@/core/services/modalityDefaults";
import { 
  ShieldCheck, 
  Award, 
  CheckCircle2, 
  Flame, 
  Sparkles, 
  BookOpen, 
  Clock, 
  Layers,
  ArrowRight,
  Shirt
} from "lucide-react";

const MODALITY_KEYS = Object.keys(DEFAULT_MODALITIES) as Array<keyof typeof DEFAULT_MODALITIES>;

export function MartialArtsShowcase() {
  const [selectedKey, setSelectedKey] = useState<string>("jiu-jitsu");

  const currentModality: DefaultModality = DEFAULT_MODALITIES[selectedKey] || DEFAULT_MODALITIES["jiu-jitsu"];

  return (
    <section id="modalidades" className="py-20 bg-[#0E0E12] border-y border-[#24242F] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Cabeçalho da Seção */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full border border-[#FF2E4D]/30 bg-[#FF2E4D]/10 text-[#FF637D] text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Multi-Modalidades Sem Limites</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Plataforma 100% preparada para todas as artes marciais
          </h2>
          <p className="mt-4 text-sm sm:text-base text-zinc-400 leading-relaxed">
            Seja no chão, na trocação ou no clinch: o FightCore respeita a tradição, regras de federação, uniformes e sistemas de graduação de cada linhagem de combate. Clique na arte marcial para conferir o resumo completo.
          </p>
        </div>

        {/* Seletor Rápido de Modalidades */}
        <div className="flex flex-wrap justify-center gap-2 mb-10 max-w-5xl mx-auto">
          {MODALITY_KEYS.map((key) => {
            const mod = DEFAULT_MODALITIES[key];
            const isSelected = selectedKey === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedKey(key)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer ${
                  isSelected
                    ? "bg-[#FF2E4D] text-white shadow-lg border border-[#FF2E4D]"
                    : "bg-[#14141A] text-zinc-300 hover:text-white border border-[#24242F] hover:border-zinc-600"
                }`}
              >
                <span>{mod.name.split(" (")[0]}</span>
              </button>
            );
          })}
        </div>

        {/* Card Principal da Modalidade Selecionada */}
        <div className="p-6 sm:p-10 rounded-3xl bg-[#121217] border border-[#24242F] shadow-2xl relative overflow-hidden">
          {/* Topo do Card */}
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between pb-6 border-b border-[#24242F] gap-4">
            <div>
              <div className="flex items-center space-x-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-[#FF2E4D]/10 border border-[#FF2E4D]/30 flex items-center justify-center text-[#FF2E4D] font-black">
                  <Flame className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-2xl sm:text-3xl font-black text-white">
                    {currentModality.name}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {currentModality.description}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg bg-[#181820] border border-[#24242F] text-zinc-300 flex items-center space-x-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Entidade: {currentModality.governingBody}</span>
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg bg-[#FF2E4D]/10 border border-[#FF2E4D]/30 text-[#FF637D]">
                100% Suportado
              </span>
            </div>
          </div>

          {/* Grid de Informações & Resumo */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-8">
            {/* Coluna 1: Resumo Pedagógico & Histórico */}
            <div className="lg:col-span-7 space-y-6">
              <div className="p-6 rounded-2xl bg-[#16161D] border border-[#24242F] space-y-3">
                <div className="flex items-center space-x-2 text-[#FF2E4D]">
                  <BookOpen className="w-4 h-4" />
                  <h4 className="text-xs font-black uppercase tracking-wider text-white">
                    Resumo da Arte Marcial & Metodologia
                  </h4>
                </div>
                <p className="text-sm text-zinc-200 leading-relaxed">
                  {currentModality.summary}
                </p>
              </div>

              {/* Pilares Técnicos */}
              <div className="p-6 rounded-2xl bg-[#16161D] border border-[#24242F] space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-zinc-400">
                  Pilares de Tatame & Foco Técnico
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {currentModality.focus.map((item, idx) => (
                    <div key={idx} className="flex items-start space-x-2 text-xs text-zinc-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Benefícios */}
              <div className="p-6 rounded-2xl bg-[#16161D] border border-[#24242F] space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-zinc-400">
                  Benefícios Físicos & Comportamentais
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {currentModality.benefits.map((benefit, idx) => (
                    <div key={idx} className="flex items-start space-x-2 text-xs text-zinc-300">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#FF2E4D] shrink-0 mt-1.5" />
                      <span>{benefit}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Uniforme Regulamentar */}
              {currentModality.uniformRules && (
                <div className="p-4 rounded-xl bg-[#14141A] border border-[#24242F] flex items-center space-x-3 text-xs text-zinc-300">
                  <Shirt className="w-5 h-5 text-amber-400 shrink-0" />
                  <div>
                    <span className="font-bold text-white block">Regulamento de Uniforme / Vestimenta:</span>
                    <span className="text-zinc-400">{currentModality.uniformRules}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Coluna 2: Sistema Oficial de Graduação Suportado no FightCore */}
            <div className="lg:col-span-5 space-y-6">
              <div className="p-6 rounded-2xl bg-[#16161D] border border-[#24242F] space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-[#FF2E4D]">
                    <Award className="w-4 h-4" />
                    <h4 className="text-xs font-black uppercase tracking-wider text-white">
                      Escala Oficial de Graduações
                    </h4>
                  </div>
                  <span className="text-[10px] font-bold text-zinc-500 uppercase">
                    Automatizado no FightCore
                  </span>
                </div>

                <p className="text-xs text-zinc-400">
                  O FightCore calcula automaticamente carências, presenças mínimas e gera diplomas oficiais em PDF para cada nível da modalidade:
                </p>

                <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                  {currentModality.ranks.map((rank, rIdx) => (
                    <div
                      key={rIdx}
                      className="p-3 rounded-xl bg-[#111116] border border-[#24242F] flex items-center justify-between hover:border-zinc-700 transition-colors"
                    >
                      <div className="flex items-center space-x-3">
                        <div
                          style={{
                            backgroundColor: rank.beltColor || "#FFFFFF",
                            borderColor: rank.beltColor === "#000000" ? "#333333" : rank.beltColor === "#FFFFFF" ? "#CCCCCC" : rank.beltColor,
                          }}
                          className="w-5 h-5 rounded-md border shadow-sm shrink-0"
                        />
                        <div>
                          <p className="text-xs font-bold text-white">{rank.rankName}</p>
                          <p className="text-[10px] text-zinc-400">
                            Ordem: #{rank.orderIndex} &bull; Mín: {rank.minMonthsRequired} meses
                          </p>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="text-[11px] font-bold text-emerald-400">
                          {rank.minClassesRequired} aulas
                        </span>
                        {rank.maxStripes > 0 && (
                          <span className="text-[10px] text-zinc-500 block">
                            Até {rank.maxStripes} graus
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Box de Ação & Automação FightCore */}
              <div className="p-6 rounded-2xl bg-[#FF2E4D]/10 border border-[#FF2E4D]/30 space-y-3">
                <span className="text-[10px] font-black uppercase tracking-wider text-[#FF637D] block">
                  Automação no Software
                </span>
                <p className="text-xs text-zinc-300">
                  Cadastre sua academia e comece a controlar <strong>{currentModality.name}</strong> com presença em tatame, faturas e diplomas em PDF prontos.
                </p>
                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <a
                    href="#regras-ibjjf"
                    className="inline-flex items-center justify-center space-x-2 w-full py-3 rounded-xl font-bold text-xs text-zinc-200 bg-[#14141A] hover:bg-[#1E1E26] border border-[#24242F] transition-all cursor-pointer"
                  >
                    <span>Ver Calculadora & Normas</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href="/cadastrar-academia"
                    className="inline-flex items-center justify-center space-x-2 w-full py-3 rounded-xl font-bold text-xs text-white bg-[#FF2E4D] hover:bg-[#E02442] transition-all shadow-md cursor-pointer"
                  >
                    <span>Cadastrar Minha Academia</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
