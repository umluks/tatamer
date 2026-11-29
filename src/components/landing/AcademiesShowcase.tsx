"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { 
  ChevronLeft, 
  ChevronRight, 
  MapPin, 
  ShieldCheck, 
  ExternalLink, 
  Flame, 
  Sparkles,
  Award
} from "lucide-react";

export interface AcademyShowcaseItem {
  id: string;
  slug: string;
  trade_name: string;
  legal_name?: string;
  description?: string;
  modalities?: string[];
  city?: string;
  state?: string;
  logoUrl?: string;
  primaryColor?: string;
  isOfficial?: boolean;
}

interface AcademiesShowcaseProps {
  academies: AcademyShowcaseItem[];
}

export function AcademiesShowcase({ academies }: AcademiesShowcaseProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Quantidade de cards visíveis conforme a largura
  const [visibleCount, setVisibleCount] = useState(4);

  useEffect(() => {
    const handleResize = () => {
      if (typeof window === "undefined") return;
      if (window.innerWidth < 640) {
        setVisibleCount(1);
      } else if (window.innerWidth < 1024) {
        setVisibleCount(2);
      } else if (window.innerWidth < 1280) {
        setVisibleCount(3);
      } else {
        setVisibleCount(4);
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const totalItems = academies.length;
  const maxIndex = Math.max(0, totalItems - visibleCount);

  // Auto-play suave do slide
  useEffect(() => {
    if (isPaused || maxIndex <= 0) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
    }, 3800);

    return () => clearInterval(timer);
  }, [isPaused, maxIndex]);

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  };

  return (
    <section 
      id="academias" 
      className="py-20 bg-[#1C1C1C] border-y border-[#414141] relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Cabeçalho da Seção de Propaganda */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div className="max-w-2xl">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Academias que confiam no{" "}
              <span className="text-[#FFC107]">
                FightCore
              </span>
            </h2>
            <p className="mt-3 text-zinc-400 text-sm sm:text-base leading-relaxed">
              De centros de treinamento renomados a tatames tradicionais, veja quem já profissionalizou turmas, chamadas em tatame e gestão de mensalidades.
            </p>
          </div>

          {/* Controles de Navegação do Slide (apenas se houver mais itens que o visível) */}
          {totalItems > visibleCount ? (
            <div className="flex items-center space-x-3 self-start md:self-end">
              <span className="text-xs font-semibold text-zinc-500 mr-2">
                {currentIndex + 1} &ndash; {Math.min(currentIndex + visibleCount, totalItems)} de {totalItems}
              </span>
              <button
                onClick={handlePrev}
                aria-label="Academia anterior"
                className="w-10 h-10 rounded-xl bg-[#292929] border border-[#414141] hover:border-[#FFC107]/60 hover:bg-[#292929] text-zinc-300 hover:text-white flex items-center justify-center transition-all shadow-md active:scale-95 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={handleNext}
                aria-label="Próxima academia"
                className="w-10 h-10 rounded-xl bg-[#292929] border border-[#414141] hover:border-[#FFC107]/60 hover:bg-[#292929] text-zinc-300 hover:text-white flex items-center justify-center transition-all shadow-md active:scale-95 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          ) : totalItems > 0 ? (
            <span className="text-xs font-semibold text-zinc-500 self-start md:self-end">
              {totalItems} {totalItems === 1 ? "academia credenciada" : "academias credenciadas"}
            </span>
          ) : null}
        </div>

        {/* Viewport do Slide de Academias ou Estado Vazio */}
        {totalItems === 0 ? (
          <div className="p-10 rounded-3xl bg-[#292929] border border-[#414141] text-center max-w-xl mx-auto shadow-2xl">
            <div className="w-14 h-14 rounded-2xl bg-[#FFC107]/10 border border-[#FFC107]/30 text-[#FFC107] flex items-center justify-center mx-auto mb-4">
              <Sparkles className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-black text-white">Seja o Primeiro Tatame em Destaque</h3>
            <p className="text-xs sm:text-sm text-zinc-400 mt-2 leading-relaxed">
              Nenhuma academia cadastrada no momento. Registre seu centro de treinamento agora para ter presença pioneira na vitrine oficial do FightCore.
            </p>
            <div className="mt-6">
              <Link
                href="/cadastrar-academia"
                className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl bg-[#FFC107] hover:bg-[#E5A900] text-white font-bold text-xs shadow-lg shadow-[#FFC107]/25 transition-all active:scale-[0.98]"
              >
                <span>Cadastrar Minha Academia</span>
                <ExternalLink className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : (
          <div 
            ref={containerRef}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            className="relative overflow-hidden py-4 -my-4"
          >
            <div
              className="flex transition-transform duration-500 ease-out gap-6"
              style={{
                transform: `translateX(-${currentIndex * (100 / visibleCount)}%)`,
              }}
            >
            {academies.map((academy) => {
              const accentColor = academy.primaryColor || "#FFC107";
              const initials = academy.trade_name
                .split(" ")
                .filter(Boolean)
                .slice(0, 2)
                .map((w) => w[0])
                .join("")
                .toUpperCase() || "FC";

              return (
                <div
                  key={academy.id}
                  style={{ flex: `0 0 calc(${100 / visibleCount}% - ${(24 * (visibleCount - 1)) / visibleCount}px)` }}
                  className="group relative flex flex-col justify-between p-6 rounded-2xl bg-[#292929] border border-[#414141] hover:border-[#FFC107]/60 transition-all duration-300 hover:-translate-y-1.5 shadow-xl hover:shadow-2xl"
                >
                  <div>
                    {/* Bloco da Logo Centralizada */}
                    <div className="flex flex-col items-center text-center pt-2">
                      <div className="relative mb-4">
                        {academy.logoUrl ? (
                          <div className="w-20 h-20 rounded-2xl p-1 bg-black border-2 border-[#414141] group-hover:border-[#FFC107] transition-colors shadow-lg overflow-hidden flex items-center justify-center">
                            <img
                              src={academy.logoUrl}
                              alt={academy.trade_name}
                              className="w-full h-full object-contain rounded-xl"
                              onError={(e) => {
                                (e.currentTarget as HTMLElement).style.display = "none";
                                const fallback = e.currentTarget.parentElement?.querySelector(".logo-fallback");
                                if (fallback) (fallback as HTMLElement).style.display = "flex";
                              }}
                            />
                            <div 
                              className="logo-fallback hidden w-full h-full items-center justify-center font-black text-xl text-white rounded-xl"
                              style={{ backgroundColor: accentColor }}
                            >
                              {initials}
                            </div>
                          </div>
                        ) : (
                          <div
                            style={{ 
                              backgroundColor: accentColor,
                              boxShadow: `0 8px 24px -6px ${accentColor}40`
                            }}
                            className="w-20 h-20 rounded-2xl border-2 border-[#414141] group-hover:border-[#FFC107] flex items-center justify-center font-black text-white text-2xl shadow-lg transition-all"
                          >
                            <span>{initials}</span>
                          </div>
                        )}

                        {/* Ponto indicador de status ativo */}
                        <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-[#292929] shadow-sm" title="Academia Ativa" />
                      </div>

                      {/* Nome da academia logo em baixo da logo */}
                      <h3 className="text-lg font-black text-white group-hover:text-[#FFC107] transition-colors line-clamp-1">
                        {academy.trade_name}
                      </h3>

                      {/* Localização */}
                      <div className="flex items-center space-x-1.5 text-xs text-zinc-400 mt-1">
                        <MapPin className="w-3.5 h-3.5 text-zinc-500" />
                        <span>{academy.city}, {academy.state}</span>
                      </div>
                    </div>

                    {/* Descrição resumida */}
                    <p className="mt-4 text-xs text-zinc-300 text-center line-clamp-2 leading-relaxed min-h-[32px]">
                      {academy.description}
                    </p>

                    {/* Modalidades oferecidas */}
                    <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                      {(academy.modalities || ["Artes Marciais"]).slice(0, 3).map((mod, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded text-[11px] font-semibold bg-[#292929] border border-[#414141] text-zinc-300"
                        >
                          {mod}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Ação: Botão para visitar a Landing Page da Academia */}
                  <div className="mt-6 pt-4 border-t border-[#414141]">
                    <Link
                      href={`/academia/${academy.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-[#292929] hover:bg-[#FFC107] border border-[#414141] hover:border-[#FFC107] shadow-sm transition-all"
                    >
                      <span>Conhecer Academia</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

        {/* Indicadores do Slide */}
        {maxIndex > 0 && (
          <div className="flex justify-center items-center space-x-2 mt-8">
            {Array.from({ length: maxIndex + 1 }).map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                aria-label={`Ir para slide ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  currentIndex === idx
                    ? "w-8 bg-[#FFC107]"
                    : "w-2 bg-[#414141] hover:bg-zinc-700"
                }`}
              />
            ))}
          </div>
        )}

        {/* Banner de Propaganda para Novos Tatames */}
        <div className="mt-14 p-6 sm:p-8 rounded-3xl bg-[#191919] border border-[#414141] shadow-xl flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          <div className="flex items-center space-x-4">
            <div className="w-14 h-14 rounded-2xl bg-[#FFC107]/10 border border-[#FFC107]/30 flex items-center justify-center shrink-0">
              <Award className="w-7 h-7 text-[#FFC107]" />
            </div>
            <div>
              <h4 className="text-lg sm:text-xl font-black text-white">
                Sua academia também em destaque aqui no FightCore
              </h4>
              <p className="text-xs sm:text-sm text-zinc-400 mt-1 max-w-xl">
                Ganhe uma landing page pública profissional, aplicativo próprio instalável (PWA) e vitrine nacional para novos alunos.
              </p>
            </div>
          </div>
          <Link
            href="/cadastrar-academia"
            className="inline-flex items-center space-x-2 px-6 py-3.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-[#FFC107] hover:bg-[#E5A900] active:bg-[#E5A900] shadow-lg shadow-[#FFC107]/25 transition-all shrink-0 active:scale-[0.98]"
          >
            <Flame className="w-4 h-4" />
            <span>Cadastrar Meu Tatame Agora</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
