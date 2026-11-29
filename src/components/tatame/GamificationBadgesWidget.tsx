"use client";

import React, { useState, useEffect } from "react";
import { Flame, Trophy, Award, Sparkles, Share2, Download, Check, X, Shield } from "lucide-react";

interface GamificationBadgesWidgetProps {
  slug: string;
  studentId: string;
  academyName: string;
}

export function GamificationBadgesWidget({ slug, studentId, academyName }: GamificationBadgesWidgetProps) {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [selectedBadge, setSelectedBadge] = useState<any>(null);

  useEffect(() => {
    if (!studentId) return;

    fetch(`/api/tenants/${slug}/student-portal/gamification?studentId=${studentId}`)
      .then((res) => res.json())
      .then((json) => {
        if (json.success) {
          setData(json);
        }
      })
      .catch((err) => console.error("Erro ao carregar gamificação:", err))
      .finally(() => setIsLoading(false));
  }, [slug, studentId]);

  if (isLoading || !data) {
    return (
      <div className="p-5 rounded-3xl bg-[#14141A] border border-[#24242F] animate-pulse">
        <div className="h-5 bg-zinc-800 rounded w-1/4 mb-3" />
        <div className="h-20 bg-zinc-800 rounded w-full" />
      </div>
    );
  }

  const streak = data.currentStreakWeeks || 0;
  const total = data.totalAttendances || 0;
  const badges = data.badges || [];
  const unlocked = data.unlockedBadgesCount || 0;

  return (
    <div className="p-6 rounded-3xl bg-[#14141A] border border-[#24242F] space-y-5">
      {/* Cabeçalho de Gamificação */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800/80">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white shadow-lg shadow-orange-500/20">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-base font-black text-white">Conquistas & Foco de Tatame</h3>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300">
                {unlocked} / {badges.length} Medalhas
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Consistência nos treinos e marcos históricos reconhecidos.
            </p>
          </div>
        </div>

        {/* Card de Streak Ativo */}
        <div className="flex items-center space-x-3 bg-[#0C0C0E] px-4 py-2 rounded-2xl border border-amber-500/30 shadow-inner">
          <div className="w-9 h-9 rounded-xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400">
            <Flame className="w-5 h-5 animate-bounce" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-zinc-400">Streak de Frequência</span>
            <h4 className="text-sm font-black text-white flex items-center space-x-1">
              <span>{streak} {streak === 1 ? "semana seguida" : "semanas seguidas"}</span>
              <span className="text-xs">🔥</span>
            </h4>
          </div>
        </div>
      </div>

      {/* Grid de Medalhas Marciais */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {badges.map((b: any) => {
          return (
            <div
              key={b.id}
              onClick={() => {
                if (b.isUnlocked) {
                  setSelectedBadge(b);
                  setIsShareModalOpen(true);
                }
              }}
              className={`p-3.5 rounded-2xl border text-center transition flex flex-col justify-between cursor-pointer ${
                b.isUnlocked
                  ? "bg-gradient-to-b from-[#181824] to-[#121218] border-amber-500/40 hover:border-amber-400 shadow-md hover:scale-[1.02]"
                  : "bg-[#0C0C0E] border-[#24242F] opacity-60 hover:opacity-80"
              }`}
            >
              <div>
                <div
                  className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center text-2xl mb-2 shadow-sm ${
                    b.isUnlocked ? "bg-amber-500/15 border border-amber-500/30" : "bg-zinc-800/40 border border-zinc-700/30 grayscale"
                  }`}
                >
                  <span>{b.icon}</span>
                </div>
                <h5 className="text-xs font-bold text-white line-clamp-1">{b.title}</h5>
                <p className="text-[10px] text-zinc-400 mt-1 line-clamp-2 leading-relaxed">{b.description}</p>
              </div>

              <div className="mt-3 pt-2 border-t border-zinc-800/40">
                {b.isUnlocked ? (
                  <span className="text-[9px] font-bold text-amber-400 uppercase tracking-wider flex items-center justify-center space-x-1">
                    <Check className="w-3 h-3" />
                    <span>Conquistada</span>
                  </span>
                ) : (
                  <div className="space-y-1">
                    <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                      <div className="h-full bg-zinc-600 rounded-full" style={{ width: `${b.progressPercent}%` }} />
                    </div>
                    <span className="text-[9px] text-zinc-500">{b.progressPercent}% concluído</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal: Compartilhar Conquista nos Stories */}
      {isShareModalOpen && selectedBadge && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-xs w-full bg-gradient-to-b from-[#1C1C28] to-[#0E0E14] border border-amber-500/50 rounded-3xl p-6 text-center space-y-5 shadow-2xl relative">
            <button
              onClick={() => setIsShareModalOpen(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Card Visual de Stories (9:16 Simulado) */}
            <div className="p-5 rounded-2xl bg-[#09090D] border border-amber-500/30 space-y-4 shadow-inner">
              <span className="text-[9px] uppercase font-bold tracking-widest text-amber-400">
                {academyName}
              </span>

              <div className="w-16 h-16 rounded-3xl bg-amber-500/20 border border-amber-500/40 text-4xl flex items-center justify-center mx-auto shadow-lg shadow-amber-500/10">
                <span>{selectedBadge.icon}</span>
              </div>

              <div>
                <h4 className="text-base font-black text-white">{selectedBadge.title}</h4>
                <p className="text-xs text-zinc-400 mt-1">{selectedBadge.description}</p>
              </div>

              <div className="pt-2 border-t border-zinc-800 text-[11px] text-zinc-400 flex items-center justify-center space-x-2">
                <span className="font-bold text-white">{data.fullName}</span>
                <span>&bull;</span>
                <span className="text-amber-300 font-semibold">{data.rankName}</span>
              </div>
            </div>

            <p className="text-[11px] text-zinc-400">
              Tire um screenshot do card acima para postar nos seus Stories do Instagram ou WhatsApp com a hashtag da sua academia!
            </p>

            <button
              onClick={() => setIsShareModalOpen(false)}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs shadow-md transition cursor-pointer"
            >
              Concluir
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
