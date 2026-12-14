"use client";

import React, { useState, useEffect } from "react";
import { Award, CheckCircle2, Clock, Flame, Sparkles } from "lucide-react";

interface StudentReadinessCardProps {
  slug: string;
  studentId: string;
  modalityName?: string;
  currentRankName?: string;
  currentBeltColor?: string;
  currentStripes?: number;
}

export function StudentReadinessCard({
  slug,
  studentId,
  modalityName: _modalityName = "Jiu-Jitsu",
  currentRankName = "Faixa Branca",
  currentBeltColor = "#FFFFFF",
  currentStripes = 0,
}: StudentReadinessCardProps) {
  const [readiness, setReadiness] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!studentId) return;

    fetch(`/api/tenants/${slug}/graduation-readiness`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.students) {
          const myData = data.students.find((s: any) => s.studentId === studentId);
          if (myData) {
            setReadiness(myData);
          }
        }
      })
      .catch((err) => console.error("Erro ao carregar prontidão do atleta:", err))
      .finally(() => setIsLoading(false));
  }, [slug, studentId]);

  if (isLoading) {
    return (
      <div className="p-4 rounded-2xl bg-[#14141A] border border-[#24242F] animate-pulse">
        <div className="h-4 bg-zinc-800 rounded w-1/3 mb-2" />
        <div className="h-2 bg-zinc-800 rounded w-full" />
      </div>
    );
  }

  if (!readiness) {
    return null;
  }

  return (
    <div
      className={`p-5 rounded-2xl border transition-all ${
        readiness.isReady
          ? "bg-gradient-to-br from-amber-950/40 via-[#14141A] to-[#14141A] border-amber-500/50 shadow-xl"
          : "bg-[#14141A] border-[#24242F]"
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center space-x-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 shadow-md border border-black/30"
            style={{
              backgroundColor: readiness.currentBeltColor || currentBeltColor,
              color:
                readiness.currentBeltColor === "#FFFFFF" || readiness.currentBeltColor === "#FEF08A"
                  ? "#000"
                  : "#FFF",
            }}
          >
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h4 className="text-sm font-black text-white">
                {readiness.currentRankName || currentRankName}
              </h4>
              {(readiness.currentStripes || currentStripes) > 0 && (
                <span className="text-xs font-bold text-amber-400">
                  ({readiness.currentStripes || currentStripes}º Grau)
                </span>
              )}
            </div>
            <p className="text-[11px] text-zinc-400">
              Próxima meta:{" "}
              <strong className="text-amber-300">
                {readiness.nextStepType === "stripe"
                  ? `${readiness.targetStripes}º Grau`
                  : readiness.targetRankName}
              </strong>
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
            readiness.isReady
              ? "bg-amber-400/20 text-amber-300 border border-amber-400/50 shadow-sm"
              : "bg-zinc-800/80 text-zinc-400"
          }`}
        >
          {readiness.isReady ? <Flame className="w-3.5 h-3.5 text-amber-400" /> : <Clock className="w-3.5 h-3.5" />}
          <span>{readiness.readinessLabel}</span>
        </span>
      </div>

      {/* Barras de Progresso */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
        {/* Presenças no Tatame */}
        <div className="space-y-1.5 bg-[#0C0C0E] p-3 rounded-xl border border-[#24242F]">
          <div className="flex justify-between text-[11px]">
            <span className="text-zinc-400 flex items-center space-x-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              <span>Presenças na Faixa/Grau</span>
            </span>
            <span className="font-mono font-bold text-zinc-200">
              {readiness.attendancesSinceGraduation} / {readiness.targetClasses} aulas
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-zinc-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                readiness.attendanceProgress >= 100 ? "bg-emerald-400" : "bg-blue-500"
              }`}
              style={{ width: `${Math.min(100, readiness.attendanceProgress)}%` }}
            />
          </div>
        </div>

        {/* Carência Temporal */}
        <div className="space-y-1.5 bg-[#0C0C0E] p-3 rounded-xl border border-[#24242F]">
          <div className="flex justify-between text-[11px]">
            <span className="text-zinc-400 flex items-center space-x-1">
              <Clock className="w-3 h-3 text-amber-400" />
              <span>Tempo de Carência</span>
            </span>
            <span className="font-mono font-bold text-zinc-200">
              {readiness.monthsSinceGraduation} / {readiness.targetMonths} meses
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-zinc-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                readiness.tenureProgress >= 100 ? "bg-emerald-400" : "bg-amber-500"
              }`}
              style={{ width: `${Math.min(100, readiness.tenureProgress)}%` }}
            />
          </div>
        </div>
      </div>

      {readiness.isReady && (
        <div className="mt-3 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center space-x-2 text-xs text-amber-300">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            Parabéns! Você cumpriu todos os requisitos para sua graduação. O seu mestre já foi notificado na lista de aptos!
          </span>
        </div>
      )}
    </div>
  );
}
