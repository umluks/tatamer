"use client";

import React, { useState, useEffect } from "react";
import { Star, Award, Heart, MessageSquare, CheckCircle2, Shield } from "lucide-react";

interface KidsReportCardViewerProps {
  slug: string;
  studentId: string;
  studentName: string;
}

export function KidsReportCardViewer({ slug, studentId, studentName }: KidsReportCardViewerProps) {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!studentId) return;

    fetch(`/api/tenants/${slug}/kids-evaluations?studentId=${studentId}`)
      .then((res) => res.json())
      .then((json) => {
        if (json.success) {
          setData(json);
        }
      })
      .catch((err) => console.error("Erro ao carregar boletim kids:", err))
      .finally(() => setIsLoading(false));
  }, [slug, studentId]);

  if (isLoading) {
    return (
      <div className="p-5 rounded-3xl bg-[#14141A] border border-[#24242F] animate-pulse">
        <div className="h-5 bg-zinc-800 rounded w-1/3 mb-3" />
        <div className="h-20 bg-zinc-800 rounded w-full" />
      </div>
    );
  }

  const evaluations = data?.evaluations || [];
  const averages = data?.averages || {};

  if (evaluations.length === 0) {
    return (
      <div className="p-6 rounded-3xl bg-[#14141A] border border-[#24242F] text-center space-y-2">
        <Award className="w-8 h-8 text-zinc-600 mx-auto" />
        <h4 className="text-sm font-bold text-zinc-300">Boletim Marcial em Construção</h4>
        <p className="text-xs text-zinc-500 max-w-sm mx-auto">
          O mestre lançará a avaliação de conduta e disciplina de {studentName} no fechamento do ciclo de treinos.
        </p>
      </div>
    );
  }

  const renderStars = (score: number) => {
    return (
      <div className="flex items-center space-x-1">
        {[1, 2, 3, 4, 5].map((val) => (
          <Star
            key={val}
            className={`w-4 h-4 ${
              val <= score ? "text-amber-400 fill-amber-400" : "text-zinc-700"
            }`}
          />
        ))}
      </div>
    );
  };

  const latest = evaluations[0];

  return (
    <div className="p-6 rounded-3xl bg-[#14141A] border border-purple-500/30 space-y-6 shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-purple-500/20">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-base font-black text-white">Boletim do Pequeno Samurai</h3>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300">
                {latest.period_label}
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Acompanhamento de desenvolvimento cognitivo, respeito e inteligência emocional de {studentName}.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 bg-[#0C0C0E] px-4 py-2 rounded-2xl border border-[#24242F]">
          <span className="text-xs text-zinc-400 font-medium">Média Global:</span>
          <span className="text-base font-black text-amber-300">{averages.overall || 5.0} / 5.0</span>
          <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
        </div>
      </div>

      {/* 4 Pilares de Avaliação Recente */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="p-3.5 rounded-2xl bg-[#0C0C0E] border border-[#24242F] flex items-center justify-between">
          <div>
            <h5 className="text-xs font-bold text-white">Disciplina & Foco no Tatame</h5>
            <p className="text-[10px] text-zinc-500">Atenção e silêncio durante as explicações</p>
          </div>
          {renderStars(latest.discipline_score)}
        </div>

        <div className="p-3.5 rounded-2xl bg-[#0C0C0E] border border-[#24242F] flex items-center justify-between">
          <div>
            <h5 className="text-xs font-bold text-white">Respeito aos Pais e Mestres</h5>
            <p className="text-[10px] text-zinc-500">Educação, cordialidade e cumprimento</p>
          </div>
          {renderStars(latest.respect_score)}
        </div>

        <div className="p-3.5 rounded-2xl bg-[#0C0C0E] border border-[#24242F] flex items-center justify-between">
          <div>
            <h5 className="text-xs font-bold text-white">Repetição & Foco nos Drills</h5>
            <p className="text-[10px] text-zinc-500">Persistência nos exercícios e posições</p>
          </div>
          {renderStars(latest.focus_score)}
        </div>

        <div className="p-3.5 rounded-2xl bg-[#0C0C0E] border border-[#24242F] flex items-center justify-between">
          <div>
            <h5 className="text-xs font-bold text-white">Espírito de Equipe & Empatia</h5>
            <p className="text-[10px] text-zinc-500">Ajuda e cuidado com os colegas de treino</p>
          </div>
          {renderStars(latest.teamwork_score)}
        </div>
      </div>

      {/* Mensagem do Professor */}
      {latest.teacher_feedback && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-950/30 to-[#14141A] border border-purple-500/30 space-y-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300 flex items-center space-x-1.5">
            <Heart className="w-3.5 h-3.5 text-purple-400" />
            <span>Recado Pessoal do Professor</span>
          </span>
          <p className="text-xs text-zinc-200 italic leading-relaxed">
            &ldquo;{latest.teacher_feedback}&rdquo;
          </p>
        </div>
      )}
    </div>
  );
}
