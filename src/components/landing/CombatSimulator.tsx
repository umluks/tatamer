"use client";

import React, { useState } from "react";
import { 
  Check, 
  Calendar, 
  Award, 
  QrCode, 
  Smartphone, 
  Copy, 
  Download,
  CheckCircle2,
  Clock,
  Flame
} from "lucide-react";

export function CombatSimulator() {
  const [activeTab, setActiveTab] = useState<"chamada" | "graduacao" | "pix" | "app">("chamada");

  // Alunos no Tatame para a chamada interativa (Adultos Tradicionais)
  const [students, setStudents] = useState([
    { id: 1, name: "Gabriel Silveira", belt: "Faixa Roxa", rankHex: "#6D28D9", stripes: 2, present: true, time: "19:32" },
    { id: 2, name: "Beatriz Nogueira", belt: "Faixa Azul", rankHex: "#1D4ED8", stripes: 3, present: true, time: "19:30" },
    { id: 3, name: "Lucas 'Pitbull' Ramos", belt: "Faixa Marrom", rankHex: "#78350F", stripes: 1, present: false, time: null },
    { id: 4, name: "Rodrigo 'Mestre' Camargo", belt: "Faixa Preta", rankHex: "#18181B", stripes: 2, present: true, time: "19:28" },
  ]);

  const toggleStudent = (id: number) => {
    setStudents(prev => prev.map(s => {
      if (s.id === id) {
        return {
          ...s,
          present: !s.present,
          time: !s.present ? "19:34" : null
        };
      }
      return s;
    }));
  };

  const presentCount = students.filter(s => s.present).length;

  // Estados da Graduação Tradicional Adulta
  const [selectedBelt, setSelectedBelt] = useState<"azul" | "roxa" | "marrom" | "preta">("azul");
  const [gradStripes, setGradStripes] = useState(3);
  const [isDiplomaGenerated, setIsDiplomaGenerated] = useState(false);

  // Estados do PWA White-Label
  const [brandColor, setBrandColor] = useState("#FFC107");
  const [academyName, setAcademyName] = useState("Tatame Tradicional Samurai");

  return (
    <div className="w-full max-w-5xl mx-auto bg-[#292929] border border-[#414141] rounded-xl overflow-hidden shadow-2xl">
      {/* Barra de Instrumentação & Topologia de Hardware Suíço */}
      <div className="px-5 py-3.5 bg-[#191919] border-b border-[#414141] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="flex space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#414141]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#414141]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#414141]" />
          </div>
          <span className="text-[11px] font-tech text-[#A5A5A5] uppercase tracking-wider">
            TATAME_HUD_v2.4 &bull; CONSOLE INTERATIVO AO VIVO
          </span>
        </div>

        {/* Seletor de Módulos Operacionais */}
        <div className="flex items-center space-x-1 bg-[#292929] p-1 rounded border border-[#414141]">
          <button
            type="button"
            onClick={() => setActiveTab("chamada")}
            className={`px-3 py-1.5 rounded text-xs font-mono font-bold uppercase transition-colors cursor-pointer flex items-center space-x-1.5 ${
              activeTab === "chamada"
                ? "bg-[#FFC107] text-white"
                : "text-[#A5A5A5] hover:text-white"
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>1. Chamada na Lona</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("graduacao")}
            className={`px-3 py-1.5 rounded text-xs font-mono font-bold uppercase transition-colors cursor-pointer flex items-center space-x-1.5 ${
              activeTab === "graduacao"
                ? "bg-[#FFC107] text-white"
                : "text-[#A5A5A5] hover:text-white"
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>2. Graduações & Faixas</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("pix")}
            className={`px-3 py-1.5 rounded text-xs font-mono font-bold uppercase transition-colors cursor-pointer flex items-center space-x-1.5 ${
              activeTab === "pix"
                ? "bg-[#FFC107] text-white"
                : "text-[#A5A5A5] hover:text-white"
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>3. PIX Direto</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("app")}
            className={`px-3 py-1.5 rounded text-xs font-mono font-bold uppercase transition-colors cursor-pointer flex items-center space-x-1.5 ${
              activeTab === "app"
                ? "bg-[#FFC107] text-white"
                : "text-[#A5A5A5] hover:text-white"
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>4. Passaporte PWA</span>
          </button>
        </div>
      </div>

      {/* Painel Operacional Sólido */}
      <div className="p-6 sm:p-8 bg-[#292929]">
        {/* MÓDULO 1: CHAMADA EM 1 TOQUE NA LONA */}
        {activeTab === "chamada" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#414141] gap-3">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <h3 className="text-base font-bold text-white tracking-tight">
                    Sessão das 19:30 &bull; Jiu-Jitsu & Sparring Situacional
                  </h3>
                </div>
                <p className="text-xs text-[#A5A5A5] mt-1 font-mono">
                  Toque no atleta para registrar a presença instantaneamente na borda do tatame.
                </p>
              </div>

              <div className="px-3.5 py-1.5 bg-[#292929] border border-[#414141] rounded text-right">
                <span className="text-[10px] font-tech text-[#A5A5A5] uppercase block">Quórum do Tatame</span>
                <span className="text-xs font-mono font-bold text-emerald-400">
                  {presentCount} de {students.length} presentes ({Math.round((presentCount / students.length) * 100)}%)
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {students.map((student) => (
                <div
                  key={student.id}
                  onClick={() => toggleStudent(student.id)}
                  className={`p-4 rounded border transition-colors cursor-pointer flex items-center justify-between select-none ${
                    student.present
                      ? "bg-[#292929] border-emerald-500/60"
                      : "bg-[#191919] border-[#414141] hover:border-[#414141]"
                  }`}
                >
                  <div className="flex items-center space-x-3.5">
                    <div 
                      className="w-9 h-9 rounded flex items-center justify-center font-bold text-white text-xs border border-white/20"
                      style={{ backgroundColor: student.rankHex }}
                    >
                      {student.stripes > 0 ? `${student.stripes}º` : "•"}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white leading-tight">{student.name}</p>
                      <p className="text-[11px] text-[#A5A5A5] mt-0.5 font-mono">
                        {student.belt} &bull; {student.stripes} {student.stripes === 1 ? "grau" : "graus"}
                        {student.time && <span className="text-emerald-400 ml-1.5">[{student.time}]</span>}
                      </p>
                    </div>
                  </div>

                  <div className={`w-8 h-8 rounded flex items-center justify-center font-mono font-bold ${
                    student.present
                      ? "bg-emerald-500 text-white"
                      : "bg-[#292929] text-[#A5A5A5] border border-[#414141]"
                  }`}>
                    {student.present ? <Check className="w-4 h-4 stroke-[3]" /> : "+"}
                  </div>
                </div>
              ))}
            </div>

            <div className="p-3.5 rounded bg-[#292929] border border-[#414141] flex items-center justify-between text-xs text-[#A5A5A5]">
              <span className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>O cômputo de presença sincroniza em tempo real com a carência de graus oficial.</span>
              </span>
              <span className="font-tech text-xs text-white font-bold shrink-0">1 TOQUE = REGISTRADO</span>
            </div>
          </div>
        )}

        {/* MÓDULO 2: GRADUAÇÕES & FAIXAS */}
        {activeTab === "graduacao" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#414141] gap-3">
              <div>
                <h3 className="text-base font-bold text-white tracking-tight">
                  Auditoria de Mestria & Carência — Normas Oficiais CBJJ / IBJJF
                </h3>
                <p className="text-xs text-[#A5A5A5] mt-1 font-mono">
                  Validação de carência mínima em meses, idade oficial regulamentar e volume de presenças na lona.
                </p>
              </div>

              <div className="flex items-center space-x-1.5">
                {(["azul", "roxa", "marrom", "preta"] as const).map((b) => (
                  <button
                    key={b}
                    onClick={() => {
                      setSelectedBelt(b);
                      setIsDiplomaGenerated(false);
                    }}
                    className={`px-3 py-1 rounded text-xs font-mono font-bold uppercase transition-colors ${
                      selectedBelt === b
                        ? "bg-white text-black font-black"
                        : "bg-[#292929] text-[#A5A5A5] hover:text-white border border-[#414141]"
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-7 p-5 rounded bg-[#191919] border border-[#414141] space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-tech text-[#A5A5A5] uppercase">Protocolo Institucional</span>
                    <h4 className="text-sm font-bold text-white capitalize mt-0.5">
                      Faixa {selectedBelt} &bull; CBJJ Sistema Adulto
                    </h4>
                  </div>
                  <span className="px-2.5 py-0.5 rounded text-[10px] font-bold font-mono bg-emerald-950 text-emerald-400 border border-emerald-800">
                    STATUS: APTO PARA EXAME
                  </span>
                </div>

                {/* Linha Sólida de Presenças */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-[#A5A5A5]">Aulas no Tatame</span>
                    <span className="text-white font-bold">148 / 120 mínimas</span>
                  </div>
                  <div className="w-full h-1.5 bg-[#414141]">
                    <div className="h-full bg-emerald-500" style={{ width: "100%" }} />
                  </div>
                </div>

                {/* Carência de Tempo Oficial */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-[#A5A5A5]">Carência Mínima Federativa</span>
                    <span className="text-white font-bold">
                      {selectedBelt === "azul" ? "24 meses cumpridos (Mínimo: 24)" :
                       selectedBelt === "roxa" ? "18 meses cumpridos (Mínimo: 18)" :
                       selectedBelt === "marrom" ? "14 meses cumpridos (Mínimo: 12)" : "Idade mínima de 19 anos cumprida"}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#414141]">
                    <div className="h-full bg-[#FFC107]" style={{ width: "95%" }} />
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between border-t border-[#292929]">
                  <span className="text-xs text-[#A5A5A5] font-mono">Graus na Tarja Preta:</span>
                  <div className="flex items-center space-x-1.5">
                    {[1, 2, 3, 4].map((g) => (
                      <button
                        key={g}
                        onClick={() => setGradStripes(g)}
                        className={`w-6 h-6 text-xs font-mono font-bold transition-colors ${
                          gradStripes >= g
                            ? "bg-white text-black font-black"
                            : "bg-[#292929] text-[#A5A5A5]"
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Emissão Oficial do Diploma */}
              <div className="md:col-span-5 p-5 rounded bg-[#191919] border border-[#414141] space-y-4 text-center">
                <div className="w-10 h-10 rounded bg-[#292929] border border-[#414141] text-[#FFC107] flex items-center justify-center mx-auto">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white uppercase">Chancela Oficial de Faixa</h4>
                  <p className="text-xs text-[#A5A5A5] mt-1 font-mono">
                    Emissão de diploma em PDF de alta densidade gráfica com hash de autenticidade ou exportação em lote ZIP.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsDiplomaGenerated(true)}
                  className="w-full py-2.5 rounded bg-[#FFC107] hover:bg-[#E5A900] text-white font-mono font-bold text-xs uppercase tracking-wider transition-colors flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>{isDiplomaGenerated ? "Certificado Emitido com Sucesso" : "Emitir Diploma PDF"}</span>
                </button>

                {isDiplomaGenerated && (
                  <p className="text-[11px] text-emerald-400 font-mono">
                    ✓ Documento com hash de autenticidade pronto para impressão.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* MÓDULO 3: MOTOR PIX BACEN DIRETO */}
        {activeTab === "pix" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#414141] gap-3">
              <div>
                <h3 className="text-base font-bold text-white tracking-tight">
                  Liquidação Financeira Direta via PIX Banco Central
                </h3>
                <p className="text-xs text-[#A5A5A5] mt-1 font-mono">
                  O valor da mensalidade cai direto na conta da sua academia. Sem taxas e sem intermediários.
                </p>
              </div>

              <span className="px-3 py-1 rounded text-[11px] font-tech font-bold bg-[#292929] border border-[#414141] text-white">
                TAXA DA PLATAFORMA: R$ 0,00
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-6 p-5 rounded bg-[#191919] border border-[#414141] space-y-3.5">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-tech uppercase text-[#A5A5A5]">Tributo de Mensalidade</span>
                    <h4 className="text-2xl font-mono font-bold text-white mt-0.5">R$ 240,00</h4>
                    <p className="text-xs text-[#A5A5A5] font-mono">Praticante: Mariana Vasconcelos &bull; Venc: 10/12</p>
                  </div>
                  <div className="p-2 rounded bg-[#292929] border border-[#414141] text-white">
                    <QrCode className="w-5 h-5" />
                  </div>
                </div>

                <div className="p-3 rounded bg-[#1C1C1C] border border-[#414141] font-mono text-[10px] text-[#A5A5A5] break-all select-all">
                  00020126580014br.gov.bcb.pix0136chave-pix-oficial-tatame5204000053039865406240.005802BR5925FightCore...
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => alert("Chave copiada com sucesso (Simulação)!")}
                    className="flex-1 py-2 rounded bg-[#292929] hover:bg-[#292929] border border-[#414141] text-xs font-mono font-bold text-white transition-colors flex items-center justify-center space-x-1.5 cursor-pointer uppercase"
                  >
                    <Copy className="w-3.5 h-3.5 text-zinc-400" />
                    <span>Copiar Payload EMV</span>
                  </button>
                  <span className="px-3 py-2 rounded bg-emerald-950 text-emerald-400 font-mono text-xs font-bold border border-emerald-800">
                    LIQUIDADO
                  </span>
                </div>
              </div>

              {/* Informações de Soberania */}
              <div className="md:col-span-6 p-5 rounded bg-[#191919] border border-[#414141] space-y-3">
                <h4 className="text-xs font-tech font-bold uppercase text-[#A5A5A5]">
                  Soberania do Caixa do Tatame
                </h4>

                <div className="p-3 rounded bg-[#292929] border border-[#414141] space-y-1">
                  <span className="text-xs font-bold text-white block">Zero Porcentagens Retidas</span>
                  <p className="text-[11px] text-[#A5A5A5] leading-relaxed">
                    Gateways tradicionais drenam 3% a 5% de cada mensalidade. No FightCore, 100% do valor entra na conta bancária do seu tatame.
                  </p>
                </div>

                <div className="p-3 rounded bg-[#292929] border border-[#414141] space-y-1">
                  <span className="text-xs font-bold text-white block">Reconciliação Direta</span>
                  <p className="text-[11px] text-[#A5A5A5] leading-relaxed">
                    O mestre visualiza os comprovantes e dá baixa com 1 toque no painel, mantendo a honra e clareza da relação com o atleta.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MÓDULO 4: PASSAPORTE MARCIAL PWA */}
        {activeTab === "app" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#414141] gap-3">
              <div>
                <h3 className="text-base font-bold text-white tracking-tight">
                  Passaporte PWA do Atleta — White-Label Exclusivo
                </h3>
                <p className="text-xs text-[#A5A5A5] mt-1 font-mono">
                  Sua identidade visual e nome na tela do smartphone dos seus praticantes, sem dependência de lojas de aplicativos.
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-xs font-mono text-[#A5A5A5]">Chancela:</span>
                {[
                  { name: "Carmim", hex: "#FFC107" },
                  { name: "Ouro", hex: "#D97706" },
                  { name: "Azul", hex: "#2563EB" },
                  { name: "Esmeralda", hex: "#059669" },
                  { name: "Ardósia", hex: "#4B5563" },
                ].map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setBrandColor(c.hex)}
                    style={{ backgroundColor: c.hex }}
                    className={`w-5 h-5 rounded border transition-transform cursor-pointer ${
                      brandColor === c.hex ? "scale-110 border-white" : "border-transparent opacity-80"
                    }`}
                    title={c.name}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              {/* Mockup Sólido de Celular */}
              <div className="md:col-span-5 flex justify-center">
                <div className="w-[240px] h-[390px] rounded-xl bg-[#1C1C1C] border-2 border-[#414141] p-4 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2 pb-2 border-b border-[#292929]">
                      <div 
                        className="w-7 h-7 rounded flex items-center justify-center font-mono font-bold text-white text-xs"
                        style={{ backgroundColor: brandColor }}
                      >
                        FC
                      </div>
                      <div className="truncate">
                        <p className="text-xs font-bold text-white truncate">{academyName}</p>
                        <p className="text-[9px] font-mono text-[#A5A5A5]">Passaporte do Atleta</p>
                      </div>
                    </div>

                    <div 
                      className="p-3 rounded text-white space-y-1"
                      style={{ backgroundColor: brandColor }}
                    >
                      <span className="text-[9px] font-mono uppercase tracking-wider block opacity-90">Grau de Mestria</span>
                      <p className="text-xs font-bold">Faixa Roxa &bull; 3º Grau</p>
                      <div className="w-full h-1 bg-black/40 mt-1">
                        <div className="h-full bg-white" style={{ width: "85%" }} />
                      </div>
                    </div>

                    <div className="p-2.5 rounded bg-[#292929] border border-[#414141] space-y-0.5">
                      <div className="flex justify-between text-[10px]">
                        <span className="font-bold text-white">Treino Hoje</span>
                        <span className="text-emerald-400 font-mono font-bold">19:30</span>
                      </div>
                      <p className="text-[10px] text-[#A5A5A5]">Jiu-Jitsu Avançado &bull; Tatame Principal</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    style={{ backgroundColor: brandColor }}
                    className="w-full py-2 rounded text-white font-mono font-bold text-xs uppercase"
                  >
                    Ato de Presença
                  </button>
                </div>
              </div>

              {/* Informações de Customização */}
              <div className="md:col-span-7 space-y-4">
                <div className="p-4 rounded bg-[#191919] border border-[#414141] space-y-2">
                  <label className="text-xs font-tech font-bold text-[#A5A5A5] uppercase block">
                    Nome do seu Tatame ou Centro de Treinamento:
                  </label>
                  <input
                    type="text"
                    value={academyName}
                    onChange={(e) => setAcademyName(e.target.value)}
                    className="w-full px-3 py-2 rounded bg-[#1C1C1C] border border-[#414141] text-white text-xs font-mono focus:outline-none focus:border-[#FFC107]"
                  />
                  <p className="text-[11px] text-[#A5A5A5] font-mono">
                    Instalação instantânea na tela inicial sem precisar passar pelo crivo burocrático de lojas móveis.
                  </p>
                </div>

                <div className="p-4 rounded bg-[#191919] border border-[#414141]">
                  <span className="text-xs font-bold text-white block">Tecnologia PWA Autônoma</span>
                  <p className="text-xs text-[#A5A5A5] mt-1 leading-relaxed">
                    Funciona com conexão instável na beira do tatame e oferece aos alunos uma sensação de pertencimento à sua academia, não a um software genérico.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
