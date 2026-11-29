"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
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
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    let isMounted = true;
    if (!value) {
      setDataUrl("");
      return;
    }

    // Gera imagem PNG em alta resolução (Retina 2x) com margem oficial de 4 módulos (ISO 18004)
    QRCode.toDataURL(value, {
      width: Math.max(size * 2, 400),
      margin: 4,
      errorCorrectionLevel: "M",
      color: {
        dark: "#000000",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (isMounted) setDataUrl(url);
      })
      .catch((err) => {
        console.error("Erro ao gerar QR Code Data URL:", err);
      });

    return () => {
      isMounted = false;
    };
  }, [value, size]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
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
    if (!dataUrl) return;
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `fightcore-pix-qrcode-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className={`flex flex-col items-center text-center ${className}`}>
      {title && <h3 className="text-base font-bold text-white mb-1">{title}</h3>}
      {subtitle && <p className="text-xs text-zinc-400 mb-4">{subtitle}</p>}

      {/* Moldura de Leitura do QR Code com zona de respiro limpa para leitura bancária */}
      <div className="relative p-4 bg-white rounded-2xl shadow-2xl border-4 border-[#292929]">
        <div
          className="flex items-center justify-center overflow-hidden rounded-lg bg-white"
          style={{ width: size, height: size }}
        >
          {dataUrl ? (
            <img
              src={dataUrl}
              alt="QR Code PIX Oficial"
              className="w-full h-full object-contain"
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-zinc-400 space-y-2">
              <QrCode className="w-8 h-8 animate-pulse text-zinc-400" />
              <span className="text-[11px] font-medium">Gerando QR Code...</span>
            </div>
          )}
        </div>
      </div>

      {showCopyButton && (
        <div className="w-full max-w-md mt-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-zinc-400 px-1">
            <span className="font-semibold uppercase tracking-wider text-[11px] text-zinc-400">
              Código PIX Copia e Cola:
            </span>
            <button
              type="button"
              onClick={handleDownload}
              disabled={!dataUrl}
              className="text-[11px] text-[#FFC107] hover:text-[#E5A900] flex items-center space-x-1 cursor-pointer disabled:opacity-50 transition-colors"
            >
              <Download className="w-3 h-3" />
              <span>Salvar Imagem</span>
            </button>
          </div>

          <div className="relative flex items-center">
            <input
              type="text"
              readOnly
              value={value}
              className="w-full bg-[#191919] border border-[#414141] rounded-xl px-3 py-2.5 text-xs text-white font-mono pr-28 select-all focus:outline-none focus:border-[#FFC107]"
            />
            <button
              type="button"
              onClick={handleCopy}
              className={`absolute right-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer ${
                copied
                  ? "bg-emerald-600 text-white shadow-md shadow-emerald-500/30"
                  : "bg-[#FFC107] hover:bg-[#E5A900] text-[#191919] font-black shadow-md"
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
