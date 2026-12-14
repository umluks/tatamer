"use client";

import { useEffect, useState, useRef } from "react";
import { Cake, ChevronLeft, ChevronRight, Sparkles, Award } from "lucide-react";

interface BirthdayItem {
  id: string;
  name: string;
  photoUrl: string | null;
  birthDay: string;
  dayNumber: number;
  isToday: boolean;
  rankName: string;
  beltColor: string;
}

interface MonthlyBirthdaysSliderProps {
  slug: string;
  primaryColor?: string;
}

export function MonthlyBirthdaysSlider({ slug, primaryColor = "#C62828" }: MonthlyBirthdaysSliderProps) {
  const [birthdays, setBirthdays] = useState<BirthdayItem[]>([]);
  const [currentMonth, setCurrentMonth] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isMounted = true;
    async function loadBirthdays() {
      try {
        const res = await fetch(`/api/tenants/${slug}/birthdays`);
        if (!res.ok) return;
        const data = await res.json();
        if (isMounted && data.success) {
          setBirthdays(data.birthdays || []);
          setCurrentMonth(data.currentMonth || "");
        }
      } catch (err) {
        console.warn("[MonthlyBirthdaysSlider] Erro ao carregar aniversariantes:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }
    loadBirthdays();
    return () => {
      isMounted = false;
    };
  }, [slug]);

  const handleScroll = (direction: "left" | "right") => {
    if (scrollContainerRef.current) {
      const offset = direction === "left" ? -300 : 300;
      scrollContainerRef.current.scrollBy({ left: offset, behavior: "smooth" });
    }
  };

  if (isLoading || birthdays.length === 0) {
    return null;
  }

  const capitalizedMonth = currentMonth ? currentMonth.charAt(0).toUpperCase() + currentMonth.slice(1) : "Mês";

  return (
    <section className="py-14 bg-[#141414] border-b border-[#2F3239] relative overflow-hidden">
      {/* Luz ambiente de fundo */}
      <div 
        style={{ background: `radial-gradient(circle, ${primaryColor}15 0%, transparent 70%)` }}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] blur-3xl pointer-events-none"
      />

      <div className="max-w-6xl mx-auto px-4 relative z-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <div className="flex items-center space-x-2 mb-2">
              <span
                style={{ color: primaryColor, borderColor: `${primaryColor}40`, backgroundColor: `${primaryColor}10` }}
                className="px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border flex items-center space-x-1.5"
              >
                <Cake className="w-3.5 h-3.5" />
                <span>Celebração no Tatame</span>
              </span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center space-x-2">
              <span>Aniversariantes de {capitalizedMonth}</span>
              <span className="text-xl">🎉</span>
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              Parabenize nossos atletas e companheiros de treino celebrando mais um ano de vida e evolução!
            </p>
          </div>

          {/* Controles de Navegação do Slider */}
          <div className="flex items-center space-x-2 shrink-0">
            <button
              onClick={() => handleScroll("left")}
              className="p-2.5 rounded-xl bg-[#222222] border border-[#3C4049] text-zinc-300 hover:text-white hover:bg-[#2c2c2c] transition-colors cursor-pointer"
              aria-label="Anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleScroll("right")}
              className="p-2.5 rounded-xl bg-[#222222] border border-[#3C4049] text-zinc-300 hover:text-white hover:bg-[#2c2c2c] transition-colors cursor-pointer"
              aria-label="Próximo"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Trilho de Cards (Slider) */}
        <div
          ref={scrollContainerRef}
          className="flex items-stretch space-x-4 overflow-x-auto no-scrollbar scroll-smooth pb-4"
          style={{ scrollSnapType: "x mandatory" }}
        >
          {birthdays.map((item) => {
            const isToday = item.isToday;

            return (
              <div
                key={item.id}
                style={{ scrollSnapAlign: "start" }}
                className={`shrink-0 w-64 sm:w-72 rounded-3xl p-5 transition-all duration-300 relative flex flex-col justify-between ${
                  isToday
                    ? "bg-gradient-to-b from-[#251A10] to-[#1E1E1E] border-2 border-amber-400/80 shadow-2xl shadow-amber-500/20 scale-[1.02]"
                    : "bg-[#18191C] border border-[#2F3239] hover:border-[#4f4f4f]"
                }`}
              >
                {/* Badge de Aniversariante do Dia */}
                {isToday && (
                  <div className="absolute -top-3 right-4 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-black text-[10px] uppercase tracking-wider shadow-lg flex items-center space-x-1 animate-pulse">
                    <Sparkles className="w-3 h-3" />
                    <span>🎂 Aniversariante de Hoje!</span>
                  </div>
                )}

                <div>
                  <div className="flex items-center space-x-3.5 mb-4">
                    {/* Avatar do Atleta */}
                    <div
                      style={{
                        borderColor: isToday ? "#F59E0B" : item.beltColor || "#3C4049",
                      }}
                      className={`w-13 h-13 rounded-2xl border-2 flex items-center justify-center font-black text-sm shrink-0 overflow-hidden ${
                        isToday ? "bg-amber-500/20 text-amber-300 shadow-md" : "bg-zinc-800 text-zinc-200"
                      }`}
                    >
                      {item.photoUrl ? (
                        <img src={item.photoUrl} alt={item.name} className="w-full h-full object-cover" />
                      ) : (
                        <span>{item.name.substring(0, 2).toUpperCase()}</span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4 className="font-bold text-sm text-white truncate">{item.name}</h4>
                      <p className="text-[11px] text-zinc-400 flex items-center space-x-1 mt-0.5">
                        <Award className="w-3 h-3 text-[#979BA6] shrink-0" />
                        <span className="truncate">{item.rankName}</span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Rodapé com a data e votos */}
                <div className={`pt-3.5 border-t flex items-center justify-between text-xs ${
                  isToday ? "border-amber-500/30 text-amber-300" : "border-[#2F3239] text-zinc-400"
                }`}>
                  <span className="font-semibold flex items-center space-x-1">
                    <Cake className={`w-3.5 h-3.5 ${isToday ? "text-amber-400 animate-bounce" : "text-[#979BA6]"}`} />
                    <span>Dia {item.birthDay}</span>
                  </span>

                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                    isToday ? "bg-amber-400 text-slate-950 font-black" : "bg-[#25272D] text-zinc-300"
                  }`}>
                    {isToday ? "Parabéns! 🥋" : "Festejando"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
