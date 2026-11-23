"use client";

import { useState, useMemo } from "react";
import { 
  MARTIAL_ARTS_RULES_PROFILES, 
  ModalityRuleProfile 
} from "@/core/services/martialArtsRulesData";
import { 
  Award, 
  Shield, 
  Scale, 
  AlertTriangle, 
  BookOpen, 
  ExternalLink, 
  CheckCircle2, 
  Clock, 
  Flame, 
  Shirt, 
  Sparkles,
  ArrowRight,
  Info,
  ChevronRight,
  Check
} from "lucide-react";

export function normalizeModalityKey(modality: any): string {
  if (!modality) return "jiu-jitsu";
  const name = typeof modality === "string" ? modality : (modality.name || modality.key || modality.slug || "");
  const clean = name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

  if (clean.includes("jiu") || clean.includes("bjj") || clean.includes("gracie") || clean.includes("arte suave")) return "jiu-jitsu";
  if (clean.includes("judo")) return "judo";
  if (clean.includes("boxe") || clean.includes("boxing")) return "boxe";
  if (clean.includes("muay") || clean.includes("thai")) return "muay-thai";
  if (clean.includes("karate") || clean.includes("carate")) return "karate";
  if (clean.includes("mma") || clean.includes("mistas")) return "mma";
  if (clean.includes("taekwondo") || clean.includes("tkd")) return "taekwondo";
  if (clean.includes("wrestling") || clean.includes("olimpica")) return "wrestling";
  if (clean.includes("nogi") || clean.includes("no-gi") || clean.includes("submission") || clean.includes("adcc")) return "no-gi";

  return "jiu-jitsu";
}

interface IBJJFRulesSectionProps {
  primaryColor?: string;
  academyName?: string;
  allowedModalities?: any[]; // Lista de modalidades disponíveis (ex: da academia ou todas)
  defaultModality?: string;  // Modalidade inicial selecionada
}

export function IBJJFRulesSection({ 
  primaryColor = "#FF2E4D", 
  academyName,
  allowedModalities,
  defaultModality = "jiu-jitsu"
}: IBJJFRulesSectionProps) {
  // Lista de chaves disponíveis
  const availableKeys = useMemo(() => {
    if (!allowedModalities || allowedModalities.length === 0) {
      return Object.keys(MARTIAL_ARTS_RULES_PROFILES);
    }
    const normalizedKeys = allowedModalities.map(normalizeModalityKey);
    const uniqueKeys = Array.from(new Set(normalizedKeys)).filter(k => !!MARTIAL_ARTS_RULES_PROFILES[k]);
    return uniqueKeys.length > 0 ? uniqueKeys : ["jiu-jitsu"];
  }, [allowedModalities]);

  const initialKey = useMemo(() => {
    const norm = normalizeModalityKey(defaultModality);
    return availableKeys.includes(norm) ? norm : availableKeys[0];
  }, [defaultModality, availableKeys]);

  const [selectedModality, setSelectedModality] = useState<string>(initialKey);
  const [activeTab, setActiveTab] = useState<"calculadora" | "graduacao" | "pontuacao" | "uniforme" | "peso" | "faltas">("calculadora");
  const [genderWeight, setGenderWeight] = useState<"masculino" | "feminino">("masculino");

  // Toggle especial para faixas Kids em Jiu-Jitsu
  const [bjjRankDivision, setBjjRankDivision] = useState<"adulto" | "kids">("adulto");

  // Estados da Calculadora de Categoria
  const [calcBirthDate, setCalcBirthDate] = useState("1998-05-15");
  const [calcWeight, setCalcWeight] = useState("78.5");
  const [calcGender, setCalcGender] = useState<"Masculino" | "Feminino">("Masculino");

  // Perfil da modalidade ativa
  const currentProfile: ModalityRuleProfile = 
    MARTIAL_ARTS_RULES_PROFILES[selectedModality] || 
    MARTIAL_ARTS_RULES_PROFILES["jiu-jitsu"];

  // Executa o cálculo da categoria
  const calcWeightNumber = parseFloat(calcWeight) || 0;
  const calculatedResult = useMemo(() => {
    if (!calcBirthDate || calcWeightNumber <= 0) return null;
    return currentProfile.calculateCategory({
      weightKg: calcWeightNumber,
      birthDate: calcBirthDate,
      gender: calcGender,
    });
  }, [currentProfile, calcBirthDate, calcWeightNumber, calcGender]);

  // Faixas kids específicas do Jiu-Jitsu
  const bjjKidsRanks = [
    { rankName: "Faixa Branca Kids", beltColor: "#FFFFFF", orderIndex: 1, minClassesRequired: 30, minMonthsRequired: 3, maxStripes: 4, description: "Introdução lúdica e coordenação motora para crianças de 4 a 15 anos." },
    { rankName: "Faixa Cinza e Branca", beltColor: "#D1D5DB", orderIndex: 2, minClassesRequired: 40, minMonthsRequired: 4, maxStripes: 4, description: "Idade de 4 a 15 anos. Disciplina pedagógica e defesa pessoal." },
    { rankName: "Faixa Cinza", beltColor: "#9CA3AF", orderIndex: 3, minClassesRequired: 50, minMonthsRequired: 4, maxStripes: 4, description: "Idade de 4 a 15 anos. Amortecimento de quedas e mobilidade no solo." },
    { rankName: "Faixa Cinza e Preta", beltColor: "#6B7280", orderIndex: 4, minClassesRequired: 50, minMonthsRequired: 4, maxStripes: 4, description: "Idade de 4 a 15 anos. Fundamentos de guarda e controle posicional." },
    { rankName: "Faixa Amarela (e variações)", beltColor: "#EAB308", orderIndex: 5, minClassesRequired: 60, minMonthsRequired: 6, maxStripes: 4, description: "Idade mínima oficial CBJJ de 7 anos. Passagens de guarda e raspagens." },
    { rankName: "Faixa Laranja (e variações)", beltColor: "#F97316", orderIndex: 6, minClassesRequired: 70, minMonthsRequired: 8, maxStripes: 4, description: "Idade mínima oficial CBJJ de 10 anos. Ataques articulados e finalizações." },
    { rankName: "Faixa Verde (e variações)", beltColor: "#22C55E", orderIndex: 7, minClassesRequired: 80, minMonthsRequired: 10, maxStripes: 4, description: "Idade mínima oficial CBJJ de 13 anos. Transição para juvenil aos 16 anos." },
  ];

  const ranksToDisplay = (selectedModality === "jiu-jitsu" && bjjRankDivision === "kids")
    ? bjjKidsRanks
    : currentProfile.ranks;

  return (
    <section id="regras-ibjjf" className="py-24 bg-[#0E0E12] border-y border-[#24242F] relative overflow-hidden">
      {/* Background glow decorativo */}
      <div 
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] opacity-10 blur-[130px] rounded-full pointer-events-none"
        style={{ backgroundColor: primaryColor }}
      />

      <div className="max-w-6xl mx-auto px-4 relative z-10">
        {/* Seletor de Modalidades (se houver mais de uma modalidade disponível) */}
        {availableKeys.length > 1 && (
          <div className="mb-10 text-center">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block mb-3">
              Selecione a Modalidade para Visualizar as Normas Oficiais:
            </span>
            <div className="flex flex-wrap justify-center gap-2 max-w-4xl mx-auto">
              {availableKeys.map((key) => {
                const profile = MARTIAL_ARTS_RULES_PROFILES[key];
                if (!profile) return null;
                const isSelected = selectedModality === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setSelectedModality(key);
                      // Ajusta o peso padrão caso seja diferente
                      if (key === "boxe") setCalcWeight("71.0");
                      else if (key === "judo") setCalcWeight("73.0");
                      else if (key === "muay-thai") setCalcWeight("67.0");
                      else if (key === "taekwondo") setCalcWeight("68.0");
                      else setCalcWeight("78.5");
                    }}
                    style={{
                      backgroundColor: isSelected ? primaryColor : "#14141A",
                      borderColor: isSelected ? primaryColor : "#24242F",
                    }}
                    className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-all flex items-center space-x-2 shadow-md cursor-pointer ${
                      isSelected ? "text-white scale-105" : "text-zinc-300 hover:text-white hover:border-zinc-700"
                    }`}
                  >
                    <Flame className={`w-3.5 h-3.5 ${isSelected ? "text-white" : "text-zinc-400"}`} />
                    <span>{profile.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Header com Chancela Oficial Dinâmica */}
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full border border-amber-500/30 bg-amber-950/20 text-amber-400 text-xs font-bold mb-4">
            <Award className="w-4 h-4 text-amber-400" />
            <span>{currentProfile.badge}</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Regras & Normas <span style={{ color: primaryColor }}>{currentProfile.name}</span>
          </h2>

          <p className="mt-4 text-zinc-300 text-sm sm:text-base leading-relaxed">
            {academyName ? `No tatame da ${academyName}, a` : "A"} pedagogia marcial, os critérios de graduação, as categorias de peso, uniformes e tabelas de pontuação seguem integralmente o sistema oficial da <strong>{currentProfile.governingBody}</strong>.
          </p>

          {/* Links Rápidos aos Portais Oficiais */}
          {currentProfile.officialLinks.length > 0 && (
            <div className="mt-6 flex flex-wrap justify-center gap-2 text-xs">
              {currentProfile.officialLinks.map((link, idx) => (
                <a
                  key={idx}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-1.5 rounded-xl bg-[#14141A] border border-[#24242F] text-zinc-300 hover:text-white hover:border-zinc-600 transition-all flex items-center space-x-1.5"
                >
                  <span>{link.label}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#FF2E4D]" />
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Abas de Navegação Interna da Modalidade */}
        <div className="flex flex-wrap justify-center gap-2 mb-10">
          <button
            onClick={() => setActiveTab("calculadora")}
            style={{
              backgroundColor: activeTab === "calculadora" ? primaryColor : "#14141A",
              borderColor: activeTab === "calculadora" ? primaryColor : "#24242F",
            }}
            className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-all flex items-center space-x-2 text-white shadow-md cursor-pointer"
          >
            <Scale className="w-4 h-4 text-emerald-400" />
            <span>Calculadora de Categoria</span>
          </button>

          <button
            onClick={() => setActiveTab("graduacao")}
            style={{
              backgroundColor: activeTab === "graduacao" ? primaryColor : "#14141A",
              borderColor: activeTab === "graduacao" ? primaryColor : "#24242F",
            }}
            className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-all flex items-center space-x-2 text-white shadow-md cursor-pointer"
          >
            <Award className="w-4 h-4" />
            <span>Graduação & Níveis</span>
          </button>

          <button
            onClick={() => setActiveTab("pontuacao")}
            style={{
              backgroundColor: activeTab === "pontuacao" ? primaryColor : "#14141A",
              borderColor: activeTab === "pontuacao" ? primaryColor : "#24242F",
            }}
            className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-all flex items-center space-x-2 text-white shadow-md cursor-pointer"
          >
            <Flame className="w-4 h-4" />
            <span>Pontuação & Combate</span>
          </button>

          <button
            onClick={() => setActiveTab("uniforme")}
            style={{
              backgroundColor: activeTab === "uniforme" ? primaryColor : "#14141A",
              borderColor: activeTab === "uniforme" ? primaryColor : "#24242F",
            }}
            className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-all flex items-center space-x-2 text-white shadow-md cursor-pointer"
          >
            <Shirt className="w-4 h-4" />
            <span>Uniformes & Equipamentos</span>
          </button>

          <button
            onClick={() => setActiveTab("peso")}
            style={{
              backgroundColor: activeTab === "peso" ? primaryColor : "#14141A",
              borderColor: activeTab === "peso" ? primaryColor : "#24242F",
            }}
            className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-all flex items-center space-x-2 text-white shadow-md cursor-pointer"
          >
            <Scale className="w-4 h-4" />
            <span>Tabela de Pesos</span>
          </button>

          <button
            onClick={() => setActiveTab("faltas")}
            style={{
              backgroundColor: activeTab === "faltas" ? primaryColor : "#14141A",
              borderColor: activeTab === "faltas" ? primaryColor : "#24242F",
            }}
            className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-all flex items-center space-x-2 text-white shadow-md cursor-pointer"
          >
            <AlertTriangle className="w-4 h-4" />
            <span>Faltas & Desclassificações</span>
          </button>
        </div>

        {/* ============================================================== */}
        {/* ABA 1: CALCULADORA DE CATEGORIA DA MODALIDADE ESCOLHIDA        */}
        {/* ============================================================== */}
        {activeTab === "calculadora" && (
          <div className="space-y-8 animate-in fade-in duration-300">
            {/* Box Explicativo */}
            <div className="p-4 rounded-2xl bg-[#0E2319] border border-[#14422B] flex items-start space-x-3 text-emerald-300 text-xs">
              <Scale className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <strong className="font-bold text-white text-sm">
                  Calculadora Oficial de Enquadramento ({currentProfile.name}):
                </strong>
                <p className="mt-1 leading-relaxed text-zinc-300">
                  Insira sua <strong>data de nascimento</strong> e seu <strong>peso corporal</strong>. O sistema calcula automaticamente sua divisão etária oficial, identifica sua categoria de peso regulamentar da <strong>{currentProfile.governingBody}</strong>, exibe o limite máximo, a margem de peso e a duração do combate.
                </p>
              </div>
            </div>

            {/* Grid: Formulário à Esquerda, Resultado à Direita */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Formulário de Entrada */}
              <div className="lg:col-span-5 p-6 sm:p-7 rounded-3xl bg-[#14141A] border border-[#24242F] shadow-xl space-y-5">
                <div className="border-b border-[#24242F] pb-3">
                  <h3 className="text-base font-black text-white flex items-center space-x-2">
                    <Scale className="w-4 h-4 text-emerald-400" />
                    <span>Seus Dados de Atleta</span>
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1">
                    Preencha para enquadrar sua categoria em {currentProfile.name}
                  </p>
                </div>

                <div className="space-y-4">
                  {/* Sexo / Gênero */}
                  <div>
                    <label className="text-xs font-semibold text-zinc-300 block mb-1.5">
                      Gênero / Categoria
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setCalcGender("Masculino")}
                        className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          calcGender === "Masculino"
                            ? "bg-[#FF2E4D] text-white shadow-md border border-[#FF2E4D]"
                            : "bg-[#0D0D11] text-zinc-400 border border-[#24242F] hover:text-white"
                        }`}
                      >
                        Masculino
                      </button>
                      <button
                        type="button"
                        onClick={() => setCalcGender("Feminino")}
                        className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          calcGender === "Feminino"
                            ? "bg-[#FF2E4D] text-white shadow-md border border-[#FF2E4D]"
                            : "bg-[#0D0D11] text-zinc-400 border border-[#24242F] hover:text-white"
                        }`}
                      >
                        Feminino
                      </button>
                    </div>
                  </div>

                  {/* Data de Nascimento */}
                  <div>
                    <label className="text-xs font-semibold text-zinc-300 block mb-1.5">
                      Data de Nascimento (Dia/Mês/Ano)
                    </label>
                    <input
                      type="date"
                      value={calcBirthDate}
                      onChange={(e) => setCalcBirthDate(e.target.value)}
                      className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FF2E4D]"
                    />
                    <span className="text-[11px] text-zinc-500 mt-1 block">
                      A idade oficial é calculada com base no ano civil corrente (2026).
                    </span>
                  </div>

                  {/* Peso Corporal */}
                  <div>
                    <label className="text-xs font-semibold text-zinc-300 block mb-1.5">
                      Peso Atual (em KG)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        step="0.1"
                        min="15"
                        max="220"
                        value={calcWeight}
                        onChange={(e) => setCalcWeight(e.target.value)}
                        placeholder="Ex: 78.5"
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-lg font-black text-white focus:outline-none focus:border-[#FF2E4D]"
                      />
                      <span className="absolute right-4 top-3.5 text-xs font-bold text-zinc-500">
                        KG
                      </span>
                    </div>
                  </div>

                  {/* Atalhos Rápidos de Peso */}
                  <div>
                    <span className="text-[11px] text-zinc-400 block mb-1.5">Atalhos rápidos de peso:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {["58", "66", "73", "81", "90", "100"].map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => setCalcWeight(w)}
                          className="px-2.5 py-1 rounded-lg bg-[#0D0D11] hover:bg-[#1E1E26] text-[11px] text-zinc-300 border border-[#24242F]"
                        >
                          {w} kg
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Card de Resultado Oficial */}
              <div className="lg:col-span-7 space-y-4">
                {calculatedResult ? (
                  <div className="p-6 sm:p-8 rounded-3xl bg-[#14141A] border border-[#24242F] shadow-2xl relative overflow-hidden space-y-6">
                    {/* Header do Resultado */}
                    <div className="flex items-center justify-between pb-4 border-b border-[#24242F]">
                      <div className="flex items-center space-x-2.5">
                        <div className="w-10 h-10 rounded-2xl bg-emerald-950/60 border border-emerald-500/50 flex items-center justify-center text-emerald-400 font-bold">
                          <CheckCircle2 className="w-5 h-5" />
                        </div>
                        <div>
                          <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider block">
                            Enquadramento Oficial Homologado
                          </span>
                          <h4 className="text-lg font-black text-white">
                            {currentProfile.name} • {calcGender}
                          </h4>
                        </div>
                      </div>

                      <span className="text-[11px] font-bold px-3 py-1 rounded-lg bg-[#181820] border border-[#24242F] text-zinc-400">
                        {currentProfile.governingBody}
                      </span>
                    </div>

                    {/* Destaque Principal: Categoria de Peso */}
                    <div className="p-5 rounded-2xl bg-gradient-to-br from-[#121217] to-[#181824] border border-[#2A2A38] space-y-2">
                      <span className="text-xs font-semibold text-zinc-400">
                        Sua Categoria de Peso Regulamentar:
                      </span>
                      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                        <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight" style={{ color: primaryColor }}>
                          {calculatedResult.weightCategory}
                        </h3>
                        <span className="text-sm font-bold text-zinc-200">
                          {calculatedResult.limitDescription}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400">
                        Peso registrado: <strong className="text-white">{calcWeightNumber.toFixed(2)} kg</strong>.
                        {calculatedResult.differenceToLimit !== null && (
                          calculatedResult.differenceToLimit >= 0 ? (
                            <span className="text-emerald-400 ml-1.5 font-bold">
                              (Margem de {calculatedResult.differenceToLimit.toFixed(2)} kg abaixo do teto)
                            </span>
                          ) : (
                            <span className="text-amber-400 ml-1.5 font-bold">
                              (Excedente de {Math.abs(calculatedResult.differenceToLimit).toFixed(2)} kg do teto)
                            </span>
                          )
                        )}
                      </p>
                    </div>

                    {/* Grid com Divisão de Idade e Tempo de Combate */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-4 rounded-2xl bg-[#0D0D11] border border-[#24242F] space-y-1">
                        <span className="text-[11px] font-semibold text-zinc-400 block flex items-center space-x-1.5">
                          <Award className="w-3.5 h-3.5 text-amber-400" />
                          <span>Divisão Etária Oficial:</span>
                        </span>
                        <strong className="text-sm font-black text-white block">
                          {calculatedResult.division}
                        </strong>
                      </div>

                      <div className="p-4 rounded-2xl bg-[#0D0D11] border border-[#24242F] space-y-1">
                        <span className="text-[11px] font-semibold text-zinc-400 block flex items-center space-x-1.5">
                          <Clock className="w-3.5 h-3.5 text-blue-400" />
                          <span>Duração Regulamentar:</span>
                        </span>
                        <strong className="text-sm font-black text-white block">
                          {calculatedResult.matchTime}
                        </strong>
                      </div>
                    </div>

                    {/* Observação de Pesagem */}
                    <div className="p-4 rounded-2xl bg-[#101015] border border-[#24242F] flex items-start space-x-3 text-xs text-zinc-400">
                      <Info className="w-4 h-4 text-zinc-300 shrink-0 mt-0.5" />
                      <p className="leading-relaxed">
                        {calculatedResult.notes}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-12 rounded-3xl bg-[#14141A] border border-[#24242F] text-center text-zinc-400 space-y-3">
                    <Scale className="w-10 h-10 text-zinc-600 mx-auto" />
                    <h4 className="text-base font-bold text-white">Insira seus dados</h4>
                    <p className="text-xs">
                      Informe sua data de nascimento e peso para calcular a categoria oficial de {currentProfile.name}.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* ABA 2: GRADUAÇÃO & NÍVEIS DA MODALIDADE ESCOLHIDA              */}
        {/* ============================================================== */}
        {activeTab === "graduacao" && (
          <div className="space-y-8 animate-in fade-in duration-300">
            {/* Toggle Adulto / Kids específico de Jiu-Jitsu */}
            {selectedModality === "jiu-jitsu" && (
              <div className="flex justify-center">
                <div className="inline-flex p-1 rounded-2xl bg-[#14141A] border border-[#24242F]">
                  <button
                    type="button"
                    onClick={() => setBjjRankDivision("adulto")}
                    className={`px-5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      bjjRankDivision === "adulto"
                        ? "bg-[#FF2E4D] text-white shadow-md"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Faixas Adulto (a partir de 16 anos)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBjjRankDivision("kids")}
                    className={`px-5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      bjjRankDivision === "kids"
                        ? "bg-[#FF2E4D] text-white shadow-md"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Faixas Kids (4 a 15 anos)
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {ranksToDisplay.map((rank, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-2xl bg-[#14141A] border border-[#24242F] hover:border-zinc-700 transition-all space-y-3 relative overflow-hidden"
                >
                  <div className="flex items-center space-x-3">
                    <div 
                      className="w-9 h-9 rounded-xl border border-white/20 flex items-center justify-center font-black text-xs shrink-0 shadow-md"
                      style={{ 
                        backgroundColor: rank.beltColor,
                        color: ["#FFFFFF", "#FEF08A", "#FFD700"].includes(rank.beltColor) ? "#000000" : "#FFFFFF" 
                      }}
                    >
                      {rank.orderIndex}º
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-white">{rank.rankName}</h4>
                      <span className="text-[10px] text-zinc-400 font-semibold uppercase">
                        {currentProfile.name}
                      </span>
                    </div>
                  </div>

                  {rank.description && (
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      {rank.description}
                    </p>
                  )}

                  <div className="pt-2 border-t border-[#24242F] flex items-center justify-between text-[11px] text-zinc-400">
                    <span>Carência: <strong className="text-white">{rank.minMonthsRequired} meses</strong></span>
                    <span>Presença: <strong className="text-white">~{rank.minClassesRequired} aulas</strong></span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* ABA 3: PONTUAÇÃO & COMBATE                                     */}
        {/* ============================================================== */}
        {activeTab === "pontuacao" && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="p-4 rounded-2xl bg-[#14141A] border border-[#24242F] flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center space-x-2.5">
                <Clock className="w-4 h-4 text-blue-400" />
                <span className="text-xs text-zinc-300 font-semibold">
                  {currentProfile.combateTimeDescription}
                </span>
              </div>
              <span className="text-[11px] font-bold px-3 py-1 rounded-lg bg-[#181820] border border-[#24242F] text-zinc-400">
                Regras de Arbitragem Oficial
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {currentProfile.scoring.map((sc, idx) => (
                <div
                  key={idx}
                  className="p-6 rounded-2xl bg-[#14141A] border border-[#24242F] space-y-2 hover:border-zinc-700 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <span 
                      style={{ color: primaryColor }}
                      className="text-base font-black tracking-tight"
                    >
                      {sc.points}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#181820] text-zinc-400 border border-[#24242F]">
                      {currentProfile.governingBody}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-white">{sc.action}</h4>
                  <p className="text-xs text-zinc-400 leading-relaxed">{sc.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* ABA 4: UNIFORMES & EQUIPAMENTOS                                */}
        {/* ============================================================== */}
        {activeTab === "uniforme" && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="p-6 sm:p-8 rounded-3xl bg-[#14141A] border border-[#24242F] space-y-6">
              <div className="flex items-center space-x-3 pb-4 border-b border-[#24242F]">
                <div className="w-10 h-10 rounded-2xl bg-blue-950/60 border border-blue-500/50 flex items-center justify-center text-blue-400">
                  <Shirt className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-white">{currentProfile.uniform.title}</h3>
                  <p className="text-xs text-zinc-400">Padrão regulamentado pela {currentProfile.governingBody}</p>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
                  Diretrizes de Vestimenta & Segurança:
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {currentProfile.uniform.guidelines.map((g, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl bg-[#0D0D11] border border-[#24242F] flex items-start space-x-2 text-xs text-zinc-300">
                      <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{g}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#24242F]">
                <div className="p-4 rounded-2xl bg-[#0D0D11] border border-emerald-900/30 space-y-1">
                  <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider block">
                    Cores e Modelos Autorizados
                  </span>
                  <p className="text-xs font-bold text-white">
                    {currentProfile.uniform.allowedColors}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#0D0D11] border border-red-900/30 space-y-1">
                  <span className="text-[11px] font-bold text-red-400 uppercase tracking-wider block">
                    Itens Estritamente Proibidos
                  </span>
                  <p className="text-xs text-zinc-300">
                    {currentProfile.uniform.forbidden.join(" • ")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* ABA 5: TABELA DE PESOS                                         */}
        {/* ============================================================== */}
        {activeTab === "peso" && (
          <div className="space-y-6 animate-in fade-in duration-300">
            {/* Seletor Masculino / Feminino */}
            <div className="flex justify-center">
              <div className="inline-flex p-1 rounded-2xl bg-[#14141A] border border-[#24242F]">
                <button
                  type="button"
                  onClick={() => setGenderWeight("masculino")}
                  className={`px-5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    genderWeight === "masculino"
                      ? "bg-[#FF2E4D] text-white shadow-md"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Categorias Masculinas
                </button>
                <button
                  type="button"
                  onClick={() => setGenderWeight("feminino")}
                  className={`px-5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    genderWeight === "feminino"
                      ? "bg-[#FF2E4D] text-white shadow-md"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Categorias Femininas
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {(genderWeight === "masculino" ? currentProfile.weights.masculino : currentProfile.weights.feminino).map((w, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-[#14141A] border border-[#24242F] flex items-center justify-between"
                >
                  <div>
                    <h4 className="text-xs font-bold text-white">{w.name}</h4>
                    <span className="text-[10px] text-zinc-400">{w.desc}</span>
                  </div>
                  <span 
                    style={{ color: primaryColor }}
                    className="text-xs font-black px-2.5 py-1 rounded-lg bg-[#0D0D11] border border-[#24242F]"
                  >
                    {w.limit}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* ABA 6: FALTAS & DESCLASSIFICAÇÕES                              */}
        {/* ============================================================== */}
        {activeTab === "faltas" && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {currentProfile.fouls.map((foul, idx) => {
                const isDq = foul.severity === "desclassificacao";
                return (
                  <div
                    key={idx}
                    className={`p-5 rounded-2xl bg-[#14141A] border space-y-2 ${
                      isDq ? "border-red-800/50 bg-red-950/10" : "border-[#24242F]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                        isDq ? "bg-red-950 text-red-400 border border-red-800" : "bg-[#181820] text-zinc-400 border border-[#24242F]"
                      }`}>
                        {isDq ? "Desclassificação Direta" : "Infração Regulamentar"}
                      </span>
                      <AlertTriangle className={`w-4 h-4 ${isDq ? "text-red-400" : "text-amber-400"}`} />
                    </div>
                    <h4 className="text-sm font-black text-white">{foul.title}</h4>
                    <p className="text-xs text-zinc-300 leading-relaxed">{foul.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
