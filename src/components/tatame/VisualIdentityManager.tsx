"use client";

import React, { useState, useRef } from "react";
import { 
  Palette, 
  Pipette, 
  Sparkles, 
  RotateCcw, 
  Check, 
  AlertCircle, 
  Upload, 
  Eye, 
  Image as ImageIcon,
  CheckCircle2
} from "lucide-react";
import { 
  DEFAULT_THEME_TOKENS, 
  sanitizeHex, 
  generateHoverColor, 
  getAccessibleTextColor 
} from "@/lib/themeTokens";
import { extractPaletteFromImage, ExtractedBrandPalette } from "@/lib/colorExtractor";

interface VisualIdentityManagerProps {
  initialPrimaryColor?: string;
  initialSecondaryColor?: string;
  initialLogoUrl?: string;
  onChange: (data: {
    primaryColor: string;
    secondaryColor: string;
    logoUrl: string;
    themeMode: "custom" | "extracted" | "default";
  }) => void;
  disabled?: boolean;
}

export function VisualIdentityManager({
  initialPrimaryColor = DEFAULT_THEME_TOKENS.colorPrimary,
  initialSecondaryColor = DEFAULT_THEME_TOKENS.colorBackgroundSecondary,
  initialLogoUrl = "",
  onChange,
  disabled = false,
}: VisualIdentityManagerProps) {
  const [primaryColor, setPrimaryColor] = useState(sanitizeHex(initialPrimaryColor, DEFAULT_THEME_TOKENS.colorPrimary));
  const [secondaryColor, setSecondaryColor] = useState(sanitizeHex(initialSecondaryColor, DEFAULT_THEME_TOKENS.colorBackgroundSecondary));
  const [logoUrl, setLogoUrl] = useState(initialLogoUrl || "");
  const [themeMode, setThemeMode] = useState<"custom" | "extracted" | "default">(
    initialPrimaryColor === DEFAULT_THEME_TOKENS.colorPrimary ? "default" : "custom"
  );

  const [isExtracting, setIsExtracting] = useState(false);
  const [extractedPalette, setExtractedPalette] = useState<ExtractedBrandPalette | null>(null);
  const [extractionMessage, setExtractionMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Notifica o componente pai sobre as atualizações
  const notifyChange = (p: string, s: string, l: string, mode: "custom" | "extracted" | "default") => {
    onChange({
      primaryColor: p,
      secondaryColor: s,
      logoUrl: l,
      themeMode: mode,
    });
  };

  // Upload e leitura da logomarca
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert("A imagem da logomarca deve ter no máximo 2MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      setLogoUrl(dataUrl);
      
      // Aciona automaticamente a análise cromática da marca
      await triggerColorExtraction(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  // Executa extração de cores da logo
  const triggerColorExtraction = async (sourceUrl: string) => {
    if (!sourceUrl) return;
    setIsExtracting(true);
    setExtractionMessage(null);

    try {
      const palette = await extractPaletteFromImage(sourceUrl);
      setExtractedPalette(palette);
      setExtractionMessage(`Identificamos a cor predominante da marca: ${palette.primaryColor}`);
    } catch (err) {
      console.error(err);
      setExtractionMessage("Não foi possível analisar as cores da imagem.");
    } finally {
      setIsExtracting(false);
    }
  };

  // Aplica as cores extraídas da logo
  const handleApplyExtractedPalette = () => {
    if (!extractedPalette) return;
    setPrimaryColor(extractedPalette.primaryColor);
    setSecondaryColor(extractedPalette.secondaryColor);
    setThemeMode("extracted");
    notifyChange(extractedPalette.primaryColor, extractedPalette.secondaryColor, logoUrl, "extracted");
    setExtractionMessage("Paleta da logomarca aplicada com sucesso!");
  };

  // Aplica uma sugestão de cor específica extraída
  const handleSelectSuggestedCandidate = (candidateHex: string) => {
    const sHex = sanitizeHex(candidateHex);
    setPrimaryColor(sHex);
    setThemeMode("custom");
    notifyChange(sHex, secondaryColor, logoUrl, "custom");
  };

  // Restaura para a identidade visual padrão da plataforma (Black + Red + White)
  const handleResetToDefault = () => {
    const defPrimary = DEFAULT_THEME_TOKENS.colorPrimary;
    const defSecondary = DEFAULT_THEME_TOKENS.colorBackgroundSecondary;
    setPrimaryColor(defPrimary);
    setSecondaryColor(defSecondary);
    setThemeMode("default");
    notifyChange(defPrimary, defSecondary, logoUrl, "default");
    setExtractionMessage("Paleta padrão institucional (Black + Red + White) restaurada.");
  };

  const textOnPrimary = getAccessibleTextColor(primaryColor);
  const primaryHover = generateHoverColor(primaryColor, 15);

  return (
    <div className="bg-[#191919] border border-[#333333] rounded-2xl p-5 sm:p-6 space-y-6 text-[#F5F5F5]">
      {/* Cabeçalho da Seção */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#333333]">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-[#222222] border border-[#333333] flex items-center justify-center text-[#C62828]">
            <Palette className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              Identidade Visual & White-Label
              {themeMode === "default" && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#222222] border border-[#333333] text-[#C62828]">
                  Padrão Black + Red + White
                </span>
              )}
              {themeMode === "custom" && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-400">
                  Manual
                </span>
              )}
              {themeMode === "extracted" && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#292929] border border-[#414141] text-[#FFC107]">
                  Extraída da Logo
                </span>
              )}
            </h3>
            <p className="text-xs text-[#9E9E9E]">
              Personalize a assinatura cromática do seu tatame ou extraia automaticamente da sua logomarca.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleResetToDefault}
          disabled={disabled}
          className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#222222] hover:bg-[#2A2A2A] text-[#9E9E9E] hover:text-white border border-[#333333] transition-colors cursor-pointer self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Restaurar Padrão</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Coluna da Esquerda: Logomarca e Extração Automática */}
        <div className="lg:col-span-6 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#A1A6B0] mb-2">
              Logomarca da Academia
            </label>
            <div className="flex items-center space-x-4">
              <div className="w-20 h-20 rounded-xl bg-[#101114] border border-[#30343D] flex items-center justify-center overflow-hidden shrink-0 relative group">
                {logoUrl ? (
                  <img src={logoUrl} alt="Logo" className="w-full h-full object-contain p-1" />
                ) : (
                  <ImageIcon className="w-8 h-8 text-[#777D87]" />
                )}
              </div>

              <div className="space-y-2 flex-1">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleLogoUpload}
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  disabled={disabled}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={disabled}
                  className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-3.5 py-2 text-xs font-semibold rounded-xl bg-[#202329] hover:bg-[#282C34] text-white border border-[#30343D] transition-colors cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-[#C6F135]" />
                  <span>{logoUrl ? "Trocar Logomarca" : "Carregar Logomarca"}</span>
                </button>
                <p className="text-[11px] text-[#777D87]">
                  PNG, JPEG ou SVG até 2MB (fundo transparente recomendado).
                </p>
              </div>
            </div>
          </div>

          {/* Painel de Análise Cromática Inteligente da Logo */}
          {logoUrl && (
            <div className="bg-[#101114] border border-[#30343D] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center space-x-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#C6F135]" />
                  <span>Análise de Cores da Marca</span>
                </span>
                <button
                  type="button"
                  onClick={() => triggerColorExtraction(logoUrl)}
                  disabled={isExtracting || disabled}
                  className="text-[11px] text-[#C6F135] hover:underline font-mono"
                >
                  {isExtracting ? "Analisando..." : "Reanalisar"}
                </button>
              </div>

              {extractedPalette ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#A1A6B0]">Cor Predominante Detectada:</span>
                    <div className="flex items-center space-x-2">
                      <span
                        className="w-4 h-4 rounded-full border border-white/20"
                        style={{ backgroundColor: extractedPalette.primaryColor }}
                      />
                      <span className="font-mono text-white text-xs">{extractedPalette.primaryColor}</span>
                    </div>
                  </div>

                  {extractedPalette.allCandidates.length > 1 && (
                    <div>
                      <span className="text-[11px] text-[#777D87] block mb-1.5">Outros tons identificados na imagem:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {extractedPalette.allCandidates.map((hex, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleSelectSuggestedCandidate(hex)}
                            title={`Usar cor ${hex}`}
                            className="w-7 h-7 rounded-lg border border-[#30343D] hover:scale-110 transition-transform cursor-pointer flex items-center justify-center relative"
                            style={{ backgroundColor: hex }}
                          >
                            {primaryColor.toUpperCase() === hex.toUpperCase() && (
                              <Check className="w-3.5 h-3.5 text-white drop-shadow" />
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleApplyExtractedPalette}
                    disabled={disabled}
                    className="w-full inline-flex items-center justify-center space-x-2 px-3 py-2 text-xs font-bold rounded-lg bg-[#202329] hover:bg-[#282C34] text-[#C6F135] border border-[#C6F135]/30 hover:border-[#C6F135] transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Aplicar Paleta da Marca</span>
                  </button>
                </div>
              ) : (
                <p className="text-xs text-[#777D87]">
                  Clique em &quot;Reanalisar&quot; para identificar a identidade cromática da imagem.
                </p>
              )}

              {extractionMessage && (
                <p className="text-[11px] text-[#A1A6B0] flex items-center gap-1.5 pt-1 border-t border-[#30343D]">
                  <AlertCircle className="w-3 h-3 text-[#C6F135] shrink-0" />
                  <span>{extractionMessage}</span>
                </p>
              )}
            </div>
          )}
        </div>

        {/* Coluna da Direita: Seleção Manual de Cores e Prévia em Tempo Real */}
        <div className="lg:col-span-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Seletor Cor Primária */}
            <div className="bg-[#101114] border border-[#30343D] rounded-xl p-3.5 space-y-2">
              <label className="block text-xs font-bold text-[#A1A6B0] uppercase tracking-wider">
                Cor Primária (Assinatura)
              </label>
              <div className="flex items-center space-x-3">
                <input
                  type="color"
                  value={primaryColor}
                  onChange={(e) => {
                    const val = e.target.value.toUpperCase();
                    setPrimaryColor(val);
                    setThemeMode("custom");
                    notifyChange(val, secondaryColor, logoUrl, "custom");
                  }}
                  disabled={disabled}
                  className="w-10 h-10 rounded-lg bg-transparent cursor-pointer border border-[#30343D] p-0.5"
                />
                <input
                  type="text"
                  value={primaryColor}
                  onChange={(e) => {
                    const val = e.target.value.toUpperCase();
                    setPrimaryColor(val);
                    setThemeMode("custom");
                    notifyChange(val, secondaryColor, logoUrl, "custom");
                  }}
                  disabled={disabled}
                  placeholder="#C6F135"
                  className="w-full bg-[#181A20] border border-[#30343D] rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-[#C6F135]"
                />
              </div>
            </div>

            {/* Seletor Cor Secundária */}
            <div className="bg-[#101114] border border-[#30343D] rounded-xl p-3.5 space-y-2">
              <label className="block text-xs font-bold text-[#A1A6B0] uppercase tracking-wider">
                Cor Secundária (Fundo/Acento)
              </label>
              <div className="flex items-center space-x-3">
                <input
                  type="color"
                  value={secondaryColor}
                  onChange={(e) => {
                    const val = e.target.value.toUpperCase();
                    setSecondaryColor(val);
                    setThemeMode("custom");
                    notifyChange(primaryColor, val, logoUrl, "custom");
                  }}
                  disabled={disabled}
                  className="w-10 h-10 rounded-lg bg-transparent cursor-pointer border border-[#30343D] p-0.5"
                />
                <input
                  type="text"
                  value={secondaryColor}
                  onChange={(e) => {
                    const val = e.target.value.toUpperCase();
                    setSecondaryColor(val);
                    setThemeMode("custom");
                    notifyChange(primaryColor, val, logoUrl, "custom");
                  }}
                  disabled={disabled}
                  placeholder="#181A20"
                  className="w-full bg-[#181A20] border border-[#30343D] rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-[#C6F135]"
                />
              </div>
            </div>
          </div>

          {/* Prévia em Tempo Real dos Componentes (Live Sandbox Preview) */}
          <div className="bg-[#101114] border border-[#30343D] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#A1A6B0] uppercase tracking-wider flex items-center space-x-1.5">
                <Eye className="w-3.5 h-3.5 text-[#C6F135]" />
                <span>Prévia de Aplicação em Tela</span>
              </span>
              <span className="text-[10px] font-mono text-[#777D87]">
                Contraste W3C: {textOnPrimary === "#101114" ? "Escuro (Ideal)" : "Claro (Ideal)"}
              </span>
            </div>

            {/* Simulação de Mini Card do Tatame */}
            <div className="p-3.5 rounded-xl border border-[#30343D] bg-[#181A20] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs"
                    style={{ backgroundColor: primaryColor, color: textOnPrimary }}
                  >
                    FC
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-white">Tatame Ativo</h5>
                    <p className="text-[10px] text-[#A1A6B0]">Passaporte de Presença</p>
                  </div>
                </div>

                <span
                  className="text-[10px] font-mono px-2 py-0.5 rounded font-semibold"
                  style={{
                    backgroundColor: `${primaryColor}18`,
                    color: primaryColor,
                    borderColor: `${primaryColor}30`,
                    borderWidth: "1px",
                  }}
                >
                  98% Check-in
                </span>
              </div>

              {/* Botões de Ação na Prévia */}
              <div className="flex items-center space-x-2 pt-1">
                <button
                  type="button"
                  style={{ backgroundColor: primaryColor, color: textOnPrimary }}
                  className="px-3 py-1.5 text-xs font-bold rounded-lg transition-transform active:scale-95 shadow-sm"
                >
                  Ação Principal
                </button>
                <button
                  type="button"
                  style={{ borderColor: primaryColor, color: primaryColor }}
                  className="px-3 py-1.5 text-xs font-bold rounded-lg border bg-transparent hover:bg-white/5 transition-colors"
                >
                  Secundário
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
