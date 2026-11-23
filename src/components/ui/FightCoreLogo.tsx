import React from "react";

interface FightCoreLogoProps {
  variant?: "horizontal" | "icon" | "crest" | "stacked" | "badge";
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  showTagline?: boolean;
}

export function FightCoreLogo({
  variant = "horizontal",
  size = "md",
  className = "",
  showTagline = true,
}: FightCoreLogoProps) {
  // Tamanhos do brasão / ícone
  const iconSizes = {
    sm: "w-8 h-8",
    md: "w-11 h-11",
    lg: "w-16 h-16",
    xl: "w-24 h-24",
  };

  // Tamanhos de tipografia principal
  const textSizes = {
    sm: "text-lg",
    md: "text-2xl",
    lg: "text-4xl",
    xl: "text-5xl",
  };

  // Tamanhos do slogan
  const taglineSizes = {
    sm: "text-[9px] tracking-tight",
    md: "text-[11px] tracking-normal",
    lg: "text-xs tracking-wide",
    xl: "text-sm tracking-wide",
  };

  // Brasão Marcial Oficial: Tatame Octogonal, Golpe em F + Guarda em C com Nó de Faixa Preta
  const CrestElement = (
    <svg
      viewBox="0 0 512 512"
      className={`${iconSizes[size]} shrink-0 transition-transform duration-300 hover:scale-105 drop-shadow-[0_4px_16px_rgba(255,46,77,0.3)]`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {/* Gradiente de fundo do Tatame */}
        <radialGradient id="fcTatamiBg" cx="50%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#1E1A24" />
          <stop offset="60%" stopColor="#121017" />
          <stop offset="100%" stopColor="#08070A" />
        </radialGradient>

        {/* Gradiente Vermelho Marcial */}
        <linearGradient id="fcRedGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FF415B" />
          <stop offset="50%" stopColor="#FF2E4D" />
          <stop offset="100%" stopColor="#B3092B" />
        </linearGradient>

        {/* Gradiente Branco / Prata */}
        <linearGradient id="fcWhiteGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>

        {/* Filtro de Brilho Dinâmico */}
        <filter id="fcCoreGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="6" stdDeviation="10" floodColor="#FF2E4D" floodOpacity="0.45" />
        </filter>
      </defs>

      {/* Octógono Externo (O Tatame Oficial de Combate) */}
      <polygon
        points="152,24 360,24 488,152 488,360 360,488 152,488 24,360 24,152"
        fill="url(#fcTatamiBg)"
        stroke="#2E2838"
        strokeWidth="6"
      />

      {/* Anel de Precisão Interior em Vermelho */}
      <polygon
        points="158,36 354,36 476,158 476,354 354,476 158,476 36,354 36,158"
        fill="none"
        stroke="url(#fcRedGrad)"
        strokeWidth="3.5"
        strokeOpacity="0.9"
      />

      {/* Detalhes de Cantoneiras Marciais */}
      <line x1="152" y1="24" x2="158" y2="36" stroke="#FF2E4D" strokeWidth="2" opacity="0.6" />
      <line x1="360" y1="24" x2="354" y2="36" stroke="#FF2E4D" strokeWidth="2" opacity="0.6" />
      <line x1="488" y1="152" x2="476" y2="158" stroke="#FF2E4D" strokeWidth="2" opacity="0.6" />
      <line x1="488" y1="360" x2="476" y2="354" stroke="#FF2E4D" strokeWidth="2" opacity="0.6" />

      {/* Monograma Central: O 'F' (Força/Luta) e o 'C' (Core/Guarda) */}
      <g transform="translate(256, 246) scale(1.36)">
        {/* Haste Vertical do 'F' com Corte Chanfrado */}
        <path
          d="M -68 64 L -68 -58 L -38 -84 L -38 64 Z"
          fill="url(#fcWhiteGrad)"
        />

        {/* Golpe Superior do 'F' */}
        <path
          d="M -28 -84 L 68 -84 L 94 -58 L -28 -58 Z"
          fill="url(#fcWhiteGrad)"
        />

        {/* Golpe Intermediário do 'F' */}
        <path
          d="M -28 -28 L 38 -28 L 54 -8 L -28 -8 Z"
          fill="url(#fcWhiteGrad)"
        />

        {/* O 'C' do Core (Arco Dinâmico de Defesa e Impacto) */}
        <path
          d="M 68 -46 L 98 -46 L 78 -20 L 68 -20 C 84 -2 84 36 64 50 L -8 50 L -24 74 L 74 74 C 114 74 124 18 106 -18 Z"
          fill="url(#fcRedGrad)"
          filter="url(#fcCoreGlow)"
        />

        {/* Nó Central da Faixa Preta com Ponta Vermelha */}
        <polygon points="-20,20 22,20 38,40 -6,40" fill="url(#fcRedGrad)" />
        {/* Graus da Faixa */}
        <rect x="-16" y="24" width="3" height="12" fill="#FFFFFF" rx="0.5" />
        <rect x="-9" y="24" width="3" height="12" fill="#FFFFFF" rx="0.5" />
        <rect x="-2" y="24" width="3" height="12" fill="#FFFFFF" rx="0.5" />
        <rect x="5" y="24" width="3" height="12" fill="#FFFFFF" rx="0.5" />
      </g>

      {/* Marcação Tipográfica de Base no Brasão */}
      <text
        x="256"
        y="436"
        fontFamily="'Montserrat', 'Inter', sans-serif"
        fontSize="21"
        fontWeight="900"
        fontStyle="italic"
        letterSpacing="4"
        textAnchor="middle"
        fill="#FFFFFF"
      >
        FIGHT<tspan fill="#FF2E4D">CORE</tspan>
      </text>
    </svg>
  );

  // Variação 1: Apenas o Ícone / Brasão (Navbar mobile, Favicons, Badges)
  if (variant === "icon" || variant === "crest" || variant === "badge") {
    return (
      <div className={`inline-flex items-center justify-center ${className}`}>
        {CrestElement}
      </div>
    );
  }

  // Variação 2: Empilhado / Centralizado (Telas de Login, Splash e Capas)
  if (variant === "stacked") {
    return (
      <div className={`flex flex-col items-center text-center ${className}`}>
        {CrestElement}
        <div className="mt-4">
          <div className={`font-black italic tracking-wider leading-none ${textSizes[size]}`}>
            <span className="text-white">FIGHT</span>
            <span className="text-[#FF2E4D]">CORE</span>
          </div>
          {showTagline && (
            <div className="mt-2.5 flex items-center justify-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF2E4D]"></span>
              <span className={`font-medium text-zinc-300 ${taglineSizes[size]}`}>
                A essência da luta. <span className="text-[#FF2E4D] font-bold">A gestão da sua academia.</span>
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF2E4D]"></span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Variação 3: Horizontal (Padrão para Top Navbar, Header e Footers)
  return (
    <div className={`inline-flex items-center gap-3.5 ${className}`}>
      {CrestElement}
      <div className="flex flex-col justify-center">
        <div className={`font-black italic tracking-wider leading-none ${textSizes[size]}`}>
          <span className="text-white">FIGHT</span>
          <span className="text-[#FF2E4D]">CORE</span>
        </div>
        {showTagline && (
          <div className="mt-1 flex items-center gap-1.5">
            <span className="w-1 h-1 rounded-full bg-[#FF2E4D] shrink-0"></span>
            <span className={`font-medium text-zinc-400 leading-none ${taglineSizes[size]}`}>
              A essência da luta. <span className="text-zinc-200 font-semibold">A gestão da sua academia.</span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
