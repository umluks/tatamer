import React from "react";

interface TatamerLogoProps {
  variant?: "horizontal" | "icon" | "crest" | "stacked" | "badge";
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  showTagline?: boolean;
}

export function TatamerLogo({
  variant = "horizontal",
  size = "md",
  className = "",
  showTagline = true,
}: TatamerLogoProps) {
  const iconSizes = {
    sm: "w-9 h-9",
    md: "w-11 h-11",
    lg: "w-16 h-16",
    xl: "w-24 h-24",
  };

  const fullLogoHeights = {
    sm: "h-10",
    md: "h-12",
    lg: "h-20",
    xl: "h-28",
  };

  // Emblema Oficial TATAMER (Fiel ao anexo: topo vermelho #D9232E + pilares Branco Sal #F4F4F1)
  const CrestElement = (
    <svg
      viewBox="0 0 512 512"
      className={`${iconSizes[size]} shrink-0 transition-transform duration-300 hover:scale-105 drop-shadow-[0_4px_14px_rgba(217, 35, 46,0.28)]`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="512" height="512" rx="96" fill="#18191C" />
      <rect x="8" y="8" width="496" height="496" rx="88" fill="none" stroke="#3C4049" strokeWidth="4" />
      <g transform="translate(256, 260) scale(1.05)">
        <polygon points="-92,-88 92,-88 132,-50 -132,-50" fill="#D9232E" />
        <polygon points="-144,-40 -9,-40 -9,22 -64,78 -64,-2 -184,-2" fill="#F4F4F1" />
        <polygon points="9,-40 144,-40 184,-2 64,-2 64,78 9,22" fill="#F4F4F1" />
      </g>
    </svg>
  );

  // Variação 1: Apenas o Ícone / Emblema (Navbar mobile, Favicons, Loading)
  if (variant === "icon" || variant === "crest" || variant === "badge") {
    return (
      <div className={`inline-flex items-center justify-center ${className}`}>
        {CrestElement}
      </div>
    );
  }

  // Variação 2 e 3: Logo Oficial TATAMER fiel ao anexo
  const src = showTagline ? "/tatamer-logo-dark.png" : "/tatamer-wordmark-dark.png";

  return (
    <div className={`inline-flex items-center justify-center ${className}`}>
      <img
        src={src}
        alt="TATAMER — Sua academia. Sua gestão. Sua evolução."
        className={`${fullLogoHeights[size]} w-auto object-contain select-none`}
      />
    </div>
  );
}
