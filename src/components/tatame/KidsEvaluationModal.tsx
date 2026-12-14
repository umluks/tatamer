"use client";

import React, { useState } from "react";
import { Star, Award, X, MessageSquare, Check, Sparkles } from "lucide-react";

interface KidsEvaluationModalProps {
  isOpen: boolean;
  onClose: () => void;
  slug: string;
  student: any;
  onSuccess?: () => void;
}

export function KidsEvaluationModal({ isOpen, onClose, slug, student, onSuccess }: KidsEvaluationModalProps) {
  const [periodLabel, setPeriodLabel] = useState("1º Ciclo de Avaliação");
  const [disciplineScore, setDisciplineScore] = useState(5);
  const [respectScore, setRespectScore] = useState(5);
  const [focusScore, setFocusScore] = useState(5);
  const [teamworkScore, setTeamworkScore] = useState(5);
  const [teacherFeedback, setTeacherFeedback] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<any>(null);

  if (!isOpen || !student) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const guardian = student.student_guardians?.[0]?.guardians;
      const guardianPhone = guardian?.app_users?.phone || student.app_users?.phone;

      const res = await fetch(`/api/tenants/${slug}/kids-evaluations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: student.id,
          studentName: student.app_users?.full_name,
          guardianPhone,
          periodLabel,
          disciplineScore,
          respectScore,
          focusScore,
          teamworkScore,
          teacherFeedback,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setResult(data);
        if (onSuccess) onSuccess();
      } else {
        alert(data.error || "Erro ao salvar avaliação.");
      }
    } catch (err: any) {
      alert("Erro na requisição: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStars = (score: number, setScore: (s: number) => void) => {
    return (
      <div className="flex items-center space-x-1.5">
        {[1, 2, 3, 4, 5].map((val) => (
          <button
            type="button"
            key={val}
            onClick={() => setScore(val)}
            className="p-1 focus:outline-none cursor-pointer transition hover:scale-110"
          >
            <Star
              className={`w-5 h-5 ${
                val <= score ? "text-amber-400 fill-amber-400" : "text-zinc-700"
              }`}
            />
          </button>
        ))}
        <span className="text-xs font-mono font-bold text-zinc-300 ml-2">({score}/5)</span>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-lg w-full bg-[#14141A] border border-[#24242F] rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">Boletim do Pequeno Samurai</h3>
              <p className="text-xs text-zinc-400">Avaliação de conduta, disciplina e respeito.</p>
            </div>
          </div>
          <button onClick={onClose} className="text-[#979BA6] hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {result ? (
          <div className="text-center space-y-4 py-4">
            <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto shadow-md">
              <Check className="w-7 h-7" />
            </div>

            <h4 className="text-base font-bold text-white">Boletim Marcial Registrado com Sucesso!</h4>
            <p className="text-xs text-zinc-400 max-w-sm mx-auto">
              A avaliação foi gravada na ficha do aluno e já está visível para os pais no Portal do Responsável.
            </p>

            {result.whatsappUrl && (
              <div className="pt-2">
                <a
                  href={result.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center space-x-2 w-full py-3 rounded-xl bg-[#25D366] hover:bg-[#20BA5A] text-slate-950 font-bold text-xs shadow-md transition"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Enviar Boletim aos Pais no WhatsApp</span>
                </a>
              </div>
            )}

            <button
              onClick={() => {
                setResult(null);
                onClose();
              }}
              className="w-full py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold transition cursor-pointer"
            >
              Concluir
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-[#0C0C0E] border border-[#24242F] flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-[#979BA6]">Atleta Kids</span>
                <h4 className="text-sm font-bold text-white">{student.app_users?.full_name}</h4>
              </div>
              <input
                type="text"
                value={periodLabel}
                onChange={(e) => setPeriodLabel(e.target.value)}
                placeholder="Ex: 1º Ciclo de Inverno"
                className="bg-[#14141A] border border-[#24242F] rounded-lg px-2.5 py-1 text-xs text-zinc-200 focus:outline-none"
              />
            </div>

            {/* 4 Dimensões de Avaliação */}
            <div className="space-y-3.5">
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#0C0C0E] border border-[#24242F]">
                <div>
                  <h5 className="text-xs font-bold text-white">Disciplina & Postura no Tatame</h5>
                  <p className="text-[10px] text-[#979BA6]">Atenção ao professor e silêncio na explicação.</p>
                </div>
                {renderStars(disciplineScore, setDisciplineScore)}
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-[#0C0C0E] border border-[#24242F]">
                <div>
                  <h5 className="text-xs font-bold text-white">Respeito aos Pais e Mestres</h5>
                  <p className="text-[10px] text-[#979BA6]">Cumprimento do ritual marcial e obediência em casa.</p>
                </div>
                {renderStars(respectScore, setRespectScore)}
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-[#0C0C0E] border border-[#24242F]">
                <div>
                  <h5 className="text-xs font-bold text-white">Foco & Repetição dos Drills</h5>
                  <p className="text-[10px] text-[#979BA6]">Dedicação aos exercícios sem se dispersar.</p>
                </div>
                {renderStars(focusScore, setFocusScore)}
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-[#0C0C0E] border border-[#24242F]">
                <div>
                  <h5 className="text-xs font-bold text-white">Espírito de Equipe & Empatia</h5>
                  <p className="text-[10px] text-[#979BA6]">Cuidado com parceiros menores e acolhimento.</p>
                </div>
                {renderStars(teamworkScore, setTeamworkScore)}
              </div>
            </div>

            {/* Recado do Professor */}
            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-1">
                Recado Pessoal do Mestre / Professor para a Criança e Pais:
              </label>
              <textarea
                rows={3}
                value={teacherFeedback}
                onChange={(e) => setTeacherFeedback(e.target.value)}
                placeholder="Ex: O pequeno Lucas demonstrou uma evolução incrível este mês! Mais focado e ajudando os colegas novos. Continuem incentivando a leitura em casa, Oss!"
                className="w-full bg-[#0C0C0E] border border-[#24242F] rounded-xl p-3 text-xs text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-zinc-800">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-400 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-purple-500 hover:bg-purple-600 text-white font-bold text-xs shadow-md transition cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isSubmitting ? "Gravando..." : "Emitir Boletim Marcial"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
