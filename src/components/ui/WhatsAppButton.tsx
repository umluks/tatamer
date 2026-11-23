"use client";

import React, { useState } from "react";

interface WhatsAppButtonProps {
  phoneNumber: string;
  message?: string;
  label?: string;
  academyName?: string;
  variant?: "floating" | "inline" | "button";
  className?: string;
}

export function formatWhatsAppUrl(rawPhone: string, message?: string): string {
  if (!rawPhone) return "";
  const digits = rawPhone.replace(/\D/g, "");
  if (!digits) return "";

  // Se tiver 10 ou 11 dígitos (DDD + número brasileiro), adiciona o DDI 55
  let cleanNumber = digits;
  if (digits.length === 10 || digits.length === 11) {
    cleanNumber = `55${digits}`;
  }

  const encodedMessage = message ? encodeURIComponent(message) : "";
  return `https://wa.me/${cleanNumber}${encodedMessage ? `?text=${encodedMessage}` : ""}`;
}

// Ícone Oficial do WhatsApp em SVG
export function WhatsAppIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

export function WhatsAppButton({
  phoneNumber,
  message,
  label = "Chame no Tatame",
  academyName,
  variant = "floating",
  className = "",
}: WhatsAppButtonProps) {
  const [isHovered, setIsHovered] = useState(false);

  if (!phoneNumber) return null;

  const defaultMsg = message || (
    academyName
      ? `Oss! Vim pelo site da ${academyName} e gostaria de informações sobre os treinos no tatame e turmas disponíveis.`
      : "Oss! Gostaria de mais informações sobre a plataforma FightCore."
  );

  const href = formatWhatsAppUrl(phoneNumber, defaultMsg);
  if (!href) return null;

  // Variante Flutuante (Fixed Bottom-Right)
  if (variant === "floating") {
    return (
      <aside aria-label="Atendimento via WhatsApp" className="fixed bottom-6 right-6 z-50 flex items-center group">
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className={`flex items-center space-x-2.5 px-4 py-3.5 rounded-full bg-[#25D366] hover:bg-[#20BD5A] active:bg-[#1DA850] text-white shadow-2xl shadow-emerald-950/60 transition-all duration-300 transform hover:scale-105 active:scale-95 group focus:outline-none focus:ring-4 focus:ring-emerald-400/40 ${className}`}
          title={label}
        >
          <div className="relative">
            <WhatsAppIcon className="w-6 h-6 text-white shrink-0 drop-shadow-sm" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-200 rounded-full animate-ping opacity-75"></span>
          </div>
          <span className="text-xs font-black tracking-wide pr-1 drop-shadow-sm hidden sm:inline">
            {label}
          </span>
        </a>
      </aside>
    );
  }

  // Variante Botão Padrão (Hero / Call-To-Action)
  if (variant === "button") {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center justify-center space-x-2 px-5 py-3 rounded-xl bg-[#25D366] hover:bg-[#20BD5A] active:bg-[#1DA850] text-white text-xs font-bold shadow-lg shadow-emerald-900/30 transition-all hover:scale-[1.02] active:scale-[0.98] ${className}`}
      >
        <WhatsAppIcon className="w-4 h-4 text-white shrink-0" />
        <span>{label}</span>
      </a>
    );
  }

  // Variante Inline (Links de Contato / Footer / Header)
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center space-x-1.5 text-emerald-400 hover:text-emerald-300 font-semibold transition-colors ${className}`}
    >
      <WhatsAppIcon className="w-4 h-4 shrink-0 text-[#25D366]" />
      <span>{label}</span>
    </a>
  );
}
