"use client";

import { useMemo, useState } from "react";
import { QRCodeGenerator } from "@/lib/qrcode";
import { Check, Copy, Download, QrCode } from "lucide-react";

interface QRCodeDisplayProps {
  value: string;
  size?: number;
  title?: string;
  subtitle?: string;
  showCopyButton?: boolean;
  className?: string;
}

export function QRCodeDisplay({
  value,
  size = 240,
  title,
  subtitle,
  showCopyButton = true,
  className = "",
}: QRCodeDisplayProps) {
  const [copied, setCopied] = useState(false);

  const svgString = useMemo(() => {
    try {
      if (!value) return "";
      const qr = new QRCodeGenerator(value, "M");
      return qr.toSVG(size, 3, "#000000", "#FFFFFF");
    } catch (err) {
      console.error("Erro ao gerar QR Code local:", err);
      return "";
    }
  }, [value, size]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      // Fallback para input oculto
      const input = document.createElement("input");
      input.value = value;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  const handleDownload = () => {
    if (!svgString) return;
    const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `fightcore-pix-qrcode-${Date.now()}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className={`flex flex-col items-center text-center ${className}`}>
      {title && <h3 className="text-base font-bold text-white mb-1">{title}</h3>}
      {subtitle && <p className="text-xs text-slate-400 mb-4">{subtitle}</p>}

      {/* Moldura de Leitura do QR Code com cantos estilizados */}
      <div className="relative p-3 bg-white rounded-2xl shadow-2xl border-4 border-slate-800">
        <div
          className="w-full flex items-center justify-center overflow-hidden rounded-lg"
          style={{ width: size, height: size }}
          dangerouslySetInnerHTML={{ __html: svgString }}
        />
        {/* Cantoneiras estilizadas de foco */}
        <div className="absolute top-1 left-1 w-5 h-5 border-t-2 border-l-2 border-red-500 rounded-tl pointer-events-none" />
        <div className="absolute top-1 right-1 w-5 h-5 border-t-2 border-r-2 border-red-500 rounded-tr pointer-events-none" />
        <div className="absolute bottom-1 left-1 w-5 h-5 border-b-2 border-l-2 border-red-500 rounded-bl pointer-events-none" />
        <div className="absolute bottom-1 right-1 w-5 h-5 border-b-2 border-r-2 border-red-500 rounded-br pointer-events-none" />
      </div>

      {showCopyButton && (
        <div className="w-full max-w-md mt-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span className="font-semibold uppercase tracking-wider text-[11px] text-slate-400">
              Código PIX Copia e Cola:
            </span>
            <button
              type="button"
              onClick={handleDownload}
              className="text-[11px] text-cyan-400 hover:text-cyan-300 flex items-center space-x-1"
            >
              <Download className="w-3 h-3" />
              <span>Salvar QR Code</span>
            </button>
          </div>

          <div className="relative flex items-center">
            <input
              type="text"
              readOnly
              value={value}
              className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-300 font-mono pr-28 select-all focus:outline-none focus:border-red-500"
            />
            <button
              type="button"
              onClick={handleCopy}
              className={`absolute right-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center space-x-1.5 ${
                copied
                  ? "bg-emerald-600 text-white shadow-md shadow-emerald-500/30"
                  : "bg-red-600 hover:bg-red-500 text-white shadow-md shadow-red-600/30"
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar Pix</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
