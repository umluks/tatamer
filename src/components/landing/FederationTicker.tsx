"use client";

import React from "react";
import { 
  ShieldCheck, 
  Award, 
  Smartphone, 
  Lock, 
  Database,
  QrCode,
  Flame
} from "lucide-react";

export function FederationTicker() {
  const badges = [
    {
      icon: <Award className="w-3.5 h-3.5 text-[#FFC107]" />,
      title: "CBJJ / IBJJF",
      detail: "Graduações & Regras Oficiais",
    },
    {
      icon: <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />,
      title: "IJF • JUDÔ",
      detail: "Kyu & Dan Regulamentados",
    },
    {
      icon: <Flame className="w-3.5 h-3.5 text-amber-400" />,
      title: "CBJ & IJF",
      detail: "Judô Oficial & Kodokan",
    },
    {
      icon: <QrCode className="w-3.5 h-3.5 text-cyan-400" />,
      title: "BACEN PIX DIRETO",
      detail: "Zero Taxas de Intermediação",
    },
    {
      icon: <Smartphone className="w-3.5 h-3.5 text-violet-400" />,
      title: "PWA WHITE-LABEL",
      detail: "App com a Marca do seu Tatame",
    },
    {
      icon: <Lock className="w-3.5 h-3.5 text-emerald-400" />,
      title: "POSTGRESQL RLS",
      detail: "Isolamento Estrito de Dados",
    },
    {
      icon: <Database className="w-3.5 h-3.5 text-blue-400" />,
      title: "LGPD COMPLIANT",
      detail: "Proteção Integral de Menores",
    },
  ];

  const fullBadges = [...badges, ...badges];

  return (
    <div className="w-full bg-[#191919] border-y border-[#414141] py-3 overflow-hidden select-none">
      <div className="animate-marquee flex items-center gap-4 sm:gap-6">
        {fullBadges.map((badge, idx) => (
          <div
            key={idx}
            className="flex items-center space-x-2.5 px-3 py-1.5 rounded bg-[#292929] border border-[#414141] shrink-0"
          >
            <div className="p-1 rounded bg-[#292929] border border-[#414141]">
              {badge.icon}
            </div>
            <div>
              <span className="text-white font-mono font-bold uppercase text-[10px] block leading-tight">
                {badge.title}
              </span>
              <span className="text-[#A5A5A5] text-[10px] leading-tight">
                {badge.detail}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
