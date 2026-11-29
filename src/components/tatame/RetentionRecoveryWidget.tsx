"use client";

import React, { useState, useEffect } from "react";
import { Users, AlertTriangle, MessageSquare, Check, RefreshCw, Flame, Clock, HeartHandshake } from "lucide-react";

interface RetentionRecoveryWidgetProps {
  slug: string;
}

export function RetentionRecoveryWidget({ slug }: RetentionRecoveryWidgetProps) {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [threshold, setThreshold] = useState<number>(10);
  const [contactedIds, setContactedIds] = useState<Set<string>>(new Set());

  const loadRetention = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/tenants/${slug}/retention?threshold=${threshold}`);
      const json = await res.json();
      if (json.success) {
        setData(json);
      }
    } catch (err) {
      console.error("Erro ao carregar alunos em risco:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRetention();
  }, [slug, threshold]);

  const handleMarkContacted = async (studentId: string) => {
    try {
      await fetch(`/api/tenants/${slug}/retention`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId }),
      });
      setContactedIds((prev) => new Set(prev).add(studentId));
    } catch (err) {
      console.error("Erro ao registrar contato:", err);
    }
  };

  if (isLoading && !data) {
    return (
      <div className="p-6 rounded-3xl bg-[#14141A] border border-[#24242F] animate-pulse">
        <div className="h-5 bg-zinc-800 rounded w-1/4 mb-3" />
        <div className="h-10 bg-zinc-800 rounded w-full" />
      </div>
    );
  }

  const atRiskCount = data?.totalAtRisk || 0;
  const criticalCount = data?.criticalCount || 0;
  const healthRate = data?.retentionHealthRate || 100;

  return (
    <div className="p-6 rounded-3xl bg-[#14141A] border border-[#24242F] space-y-6">
      {/* Cabeçalho do Widget */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800/80">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-500 to-red-600 flex items-center justify-center text-white shadow-lg shadow-rose-500/20">
            <HeartHandshake className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-base font-black text-white">IA Anti-Evasão & Resgate de Atletas</h3>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300">
                Retenção Ativa
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Alunos ausentes há mais de {threshold} dias com acionamento caloroso em 1 clique no WhatsApp.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <select
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            className="bg-[#0C0C0E] border border-[#24242F] text-xs text-white rounded-xl px-3 py-1.5 focus:outline-none cursor-pointer"
          >
            <option value={7}>Ausentes há 7+ dias</option>
            <option value={10}>Ausentes há 10+ dias</option>
            <option value={15}>Ausentes há 15+ dias</option>
            <option value={20}>Ausentes há 20+ dias</option>
          </select>

          <button
            onClick={loadRetention}
            className="p-2 rounded-xl bg-[#0C0C0E] border border-[#24242F] text-zinc-400 hover:text-white transition cursor-pointer"
            title="Atualizar lista"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Métricas Rápidas */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-[#0C0C0E] border border-[#24242F]">
          <span className="text-xs text-zinc-400 font-medium">Saúde da Frequência Ativa</span>
          <div className="flex items-baseline space-x-2 mt-1">
            <h4 className="text-2xl font-black text-emerald-400">{healthRate}%</h4>
            <span className="text-[10px] text-zinc-500">frequentando regularmente</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#0C0C0E] border border-[#24242F]">
          <span className="text-xs text-zinc-400 font-medium">Alunos para Resgate</span>
          <div className="flex items-baseline space-x-2 mt-1">
            <h4 className="text-2xl font-black text-amber-400">{atRiskCount}</h4>
            <span className="text-[10px] text-zinc-500">necessitam de contato</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#0C0C0E] border border-[#24242F]">
          <span className="text-xs text-zinc-400 font-medium">Risco Crítico (20+ dias)</span>
          <div className="flex items-baseline space-x-2 mt-1">
            <h4 className="text-2xl font-black text-rose-400">{criticalCount}</h4>
            <span className="text-[10px] text-zinc-500">iminência de cancelamento</span>
          </div>
        </div>
      </div>

      {/* Lista de Alunos em Risco */}
      {atRiskCount === 0 ? (
        <div className="p-8 text-center rounded-2xl bg-[#0C0C0E] border border-[#24242F] space-y-2">
          <Check className="w-8 h-8 text-emerald-400 mx-auto" />
          <h4 className="text-sm font-bold text-white">Tatame Cheio e Frequência Exemplar!</h4>
          <p className="text-xs text-zinc-500">
            Nenhum atleta ativo ausente há mais de {threshold} dias no momento.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {(data?.students || []).map((st: any) => {
            const isContacted = contactedIds.has(st.studentId) || !!st.lastContactAt;

            return (
              <div
                key={st.studentId}
                className="p-4 rounded-2xl bg-[#0C0C0E] border border-[#24242F] hover:border-zinc-700 transition flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-center space-x-3.5">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs shrink-0 border border-black/30"
                    style={{
                      backgroundColor: st.beltColor || "#FFFFFF",
                      color: st.beltColor === "#FFFFFF" || st.beltColor === "#FEF08A" ? "#000" : "#FFF",
                    }}
                  >
                    {st.fullName.charAt(0)}
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h5 className="text-sm font-bold text-white">{st.fullName}</h5>
                      {st.isMinor && (
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-purple-950/60 text-purple-300 border border-purple-800/40 font-bold">
                          Kids
                        </span>
                      )}
                      <span
                        className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase ${
                          st.riskLevel === "critical"
                            ? "bg-rose-950/60 text-rose-300 border border-rose-800/40"
                            : "bg-amber-950/60 text-amber-300 border border-amber-800/40"
                        }`}
                      >
                        {st.daysAbsent} dias sumido
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      {st.rankName} &bull; {st.modalityName}
                      {st.lastAttendanceDate && (
                        <span className="text-zinc-500 text-[11px] ml-1.5">
                          (Último treino: {new Date(st.lastAttendanceDate + "T00:00:00").toLocaleDateString("pt-BR")})
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-2 self-end md:self-center shrink-0">
                  {st.whatsappUrl ? (
                    <a
                      href={st.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => handleMarkContacted(st.studentId)}
                      className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-[#25D366] hover:bg-[#20BA5A] text-slate-950 font-bold text-xs shadow-md transition"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Resgatar no WhatsApp</span>
                    </a>
                  ) : (
                    <span className="text-[11px] text-zinc-500 italic">Sem telefone cadastrado</span>
                  )}

                  <button
                    onClick={() => handleMarkContacted(st.studentId)}
                    disabled={isContacted}
                    className={`p-2 rounded-xl border text-xs transition cursor-pointer ${
                      isContacted
                        ? "bg-emerald-950/40 border-emerald-500/40 text-emerald-400"
                        : "bg-[#14141A] border-[#24242F] text-zinc-400 hover:text-white"
                    }`}
                    title={isContacted ? "Já contatado" : "Marcar como contatado"}
                  >
                    <Check className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
