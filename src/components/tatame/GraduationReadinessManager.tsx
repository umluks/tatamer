"use client";

import React, { useState, useEffect } from "react";
import {
  Award,
  Sparkles,
  Calendar,
  Users,
  CheckCircle2,
  Clock,
  Download,
  Flame,
  ChevronRight,
  Shield,
  FileText,
  AlertCircle,
  Plus,
  RefreshCw,
  Edit2,
  Save,
  Check,
  X,
} from "lucide-react";

interface GraduationReadinessManagerProps {
  slug: string;
  tenantName: string;
  hasJiuJitsu: boolean;
  onGraduationSuccess?: () => void;
  // CBJJ legacy state passed from parent if needed
  cbjjQuery?: string;
  setCbjjQuery?: (q: string) => void;
  cbjjAnswer?: string | null;
  isCbjjLoading?: boolean;
  handleAskCbjj?: () => void;
  studentsList?: any[];
  cbjjStudentId?: string;
  setCbjjStudentId?: (id: string) => void;
  cbjjTargetBelt?: string;
  setCbjjTargetBelt?: (b: string) => void;
  cbjjValidationResult?: any;
  isValidatingCbjj?: boolean;
  handleValidateStudentCbjj?: () => void;
}

export function GraduationReadinessManager({
  slug,
  tenantName,
  hasJiuJitsu,
  onGraduationSuccess,
  cbjjQuery = "",
  setCbjjQuery,
  cbjjAnswer = null,
  isCbjjLoading = false,
  handleAskCbjj,
  studentsList = [],
  cbjjStudentId = "",
  setCbjjStudentId,
  cbjjTargetBelt = "Azul",
  setCbjjTargetBelt,
  cbjjValidationResult = null,
  isValidatingCbjj = false,
  handleValidateStudentCbjj,
}: GraduationReadinessManagerProps) {
  const [subTab, setSubTab] = useState<"readiness" | "ceremonies" | "lineage" | "cbjj">("readiness");
  const [readinessData, setReadinessData] = useState<any>(null);
  const [isLoadingReadiness, setIsLoadingReadiness] = useState(true);
  const [selectedModality, setSelectedModality] = useState<string>("all");
  const [onlyEligible, setOnlyEligible] = useState(false);

  // Cerimônias em lote
  const [events, setEvents] = useState<any[]>([]);
  const [isLoadingEvents, setIsLoadingEvents] = useState(false);
  const [isCreateEventModalOpen, setIsCreateEventModalOpen] = useState(false);
  const [newEventTitle, setNewEventTitle] = useState("");
  const [newEventDate, setNewEventDate] = useState(new Date().toISOString().split("T")[0]);
  const [newEventMaster, setNewEventMaster] = useState("");
  const [selectedCandidates, setSelectedCandidates] = useState<string[]>([]);
  const [isSubmittingEvent, setIsSubmittingEvent] = useState(false);

  // Linhagem marcial
  const [lineage, setLineage] = useState<string[]>([]);
  const [isEditingLineage, setIsEditingLineage] = useState(false);
  const [lineageInput, setLineageInput] = useState("");
  const [isSavingLineage, setIsSavingLineage] = useState(false);

  // Modal de diploma individual
  const [promotedResult, setPromotedResult] = useState<any>(null);
  const [isPromotingId, setIsPromotingId] = useState<string | null>(null);

  // Carrega motor de elegibilidade
  const loadReadiness = async () => {
    setIsLoadingReadiness(true);
    try {
      const res = await fetch(`/api/tenants/${slug}/graduation-readiness`);
      const data = await res.json();
      if (data.success) {
        setReadinessData(data);
      }
    } catch (err) {
      console.error("Erro ao carregar prontidão de graduação:", err);
    } finally {
      setIsLoadingReadiness(false);
    }
  };

  // Carrega cerimônias
  const loadEvents = async () => {
    setIsLoadingEvents(true);
    try {
      const res = await fetch(`/api/tenants/${slug}/graduation-events`);
      const data = await res.json();
      if (data.success) {
        setEvents(data.events || []);
      }
    } catch (err) {
      console.error("Erro ao carregar eventos de graduação:", err);
    } finally {
      setIsLoadingEvents(false);
    }
  };

  // Carrega linhagem
  const loadLineage = async () => {
    try {
      const res = await fetch(`/api/tenants/${slug}/lineage`);
      const data = await res.json();
      if (data.success) {
        setLineage(data.lineage || []);
        setLineageInput((data.lineage || []).join("\n"));
      }
    } catch (err) {
      console.error("Erro ao carregar linhagem:", err);
    }
  };

  useEffect(() => {
    loadReadiness();
    loadEvents();
    loadLineage();
  }, [slug]);

  // Promoção em 1 clique do aluno elegível
  const handlePromoteStudent = async (studentId: string) => {
    if (!confirm("Confirmar a homologação da graduação deste aluno agora com emissão do diploma oficial?")) return;

    setIsPromotingId(studentId);
    try {
      const res = await fetch(`/api/tenants/${slug}/graduation-readiness`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, generatePdf: true }),
      });
      const data = await res.json();
      if (data.success) {
        setPromotedResult(data);
        await loadReadiness();
        if (onGraduationSuccess) onGraduationSuccess();
      } else {
        alert(data.error || "Falha ao promover atleta.");
      }
    } catch (err: any) {
      alert("Erro na conexão: " + err.message);
    } finally {
      setIsPromotingId(null);
    }
  };

  // Salvar nova cerimônia
  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventTitle.trim()) {
      alert("Informe o título da cerimônia.");
      return;
    }

    setIsSubmittingEvent(true);
    try {
      const candidatesPayload = (readinessData?.students || [])
        .filter((s: any) => selectedCandidates.includes(s.studentId))
        .map((s: any) => ({
          studentId: s.studentId,
          modalityId: s.modalityId,
          targetRankId: s.targetRankId,
          targetStripes: s.targetStripes,
        }));

      const res = await fetch(`/api/tenants/${slug}/graduation-events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newEventTitle,
          eventDate: newEventDate,
          masterName: newEventMaster || "Mestre Responsável",
          candidates: candidatesPayload,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setIsCreateEventModalOpen(false);
        setNewEventTitle("");
        setSelectedCandidates([]);
        await loadEvents();
        alert("Cerimônia de graduação criada com sucesso!");
      } else {
        alert(data.error || "Erro ao criar evento.");
      }
    } catch (err: any) {
      alert("Erro: " + err.message);
    } finally {
      setIsSubmittingEvent(false);
    }
  };

  // Homologar evento em lote
  const handleExecuteEvent = async (eventId: string, title: string) => {
    if (!confirm(`Deseja homologar em lote TODAS as graduações da cerimônia "${title}"?`)) return;

    try {
      const res = await fetch(`/api/tenants/${slug}/graduation-events/${eventId}/execute`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();
      if (data.success) {
        alert(`Sucesso! ${data.graduatedCount} atletas foram oficialmente graduados!`);
        await loadEvents();
        await loadReadiness();
        if (onGraduationSuccess) onGraduationSuccess();
      } else {
        alert(data.error || "Erro na homologação em lote.");
      }
    } catch (err: any) {
      alert("Erro: " + err.message);
    }
  };

  // Salvar linhagem marcial
  const handleSaveLineage = async () => {
    const list = lineageInput
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    if (list.length === 0) {
      alert("A linhagem deve conter pelo menos 1 mestre.");
      return;
    }

    setIsSavingLineage(true);
    try {
      const res = await fetch(`/api/tenants/${slug}/lineage`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lineage: list }),
      });
      const data = await res.json();
      if (data.success) {
        setLineage(data.lineage);
        setIsEditingLineage(false);
        alert("Linhagem marcial atualizada com sucesso!");
      } else {
        alert(data.error || "Erro ao salvar linhagem.");
      }
    } catch (err: any) {
      alert("Erro: " + err.message);
    } finally {
      setIsSavingLineage(false);
    }
  };

  // Filtragem dos alunos na tabela de prontidão
  const filteredStudents = (readinessData?.students || []).filter((s: any) => {
    if (onlyEligible && !s.isReady) return false;
    if (selectedModality !== "all" && s.modalityName !== selectedModality) return false;
    return true;
  });

  const eligibleCount = readinessData?.eligibleCount || 0;
  const inProgressCount = readinessData?.inProgressCount || 0;
  const totalCount = readinessData?.totalStudents || 0;

  return (
    <div className="space-y-6">
      {/* Header com Navegação Interna de Graduação */}
      <div className="p-6 rounded-3xl bg-[#14141A] border border-amber-500/30 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center space-x-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-slate-950 font-black shadow-md shrink-0">
              <Award className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-xl font-black text-white">Tatame Core & Graduações</h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-500/20 border border-amber-500/40 text-amber-300 flex items-center space-x-1">
                  <Sparkles className="w-3 h-3" />
                  <span>Readiness Engine</span>
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                Motor inteligente de elegibilidade de faixas, exames de batismo em lote e linhagem marcial oficial.
              </p>
            </div>
          </div>

          {/* Sub-Tabs de Navegação */}
          <div className="flex flex-wrap items-center gap-2 bg-[#0C0C0E] p-1.5 rounded-2xl border border-[#24242F]">
            <button
              onClick={() => setSubTab("readiness")}
              className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                subTab === "readiness"
                  ? "bg-amber-500 text-slate-950 shadow-md"
                  : "text-zinc-400 hover:text-white hover:bg-zinc-800/50"
              }`}
            >
              <Award className="w-4 h-4" />
              <span>Elegibilidade</span>
              {eligibleCount > 0 && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                    subTab === "readiness" ? "bg-black text-amber-400" : "bg-amber-500 text-slate-950"
                  }`}
                >
                  {eligibleCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setSubTab("ceremonies")}
              className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                subTab === "ceremonies"
                  ? "bg-amber-500 text-slate-950 shadow-md"
                  : "text-zinc-400 hover:text-white hover:bg-zinc-800/50"
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>Cerimônias em Lote</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-zinc-800 text-zinc-300">
                {events.length}
              </span>
            </button>

            <button
              onClick={() => setSubTab("lineage")}
              className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                subTab === "lineage"
                  ? "bg-amber-500 text-slate-950 shadow-md"
                  : "text-zinc-400 hover:text-white hover:bg-zinc-800/50"
              }`}
            >
              <Shield className="w-4 h-4" />
              <span>Linhagem Marcial</span>
            </button>

            {hasJiuJitsu && (
              <button
                onClick={() => setSubTab("cbjj")}
                className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  subTab === "cbjj"
                    ? "bg-amber-500 text-slate-950 shadow-md"
                    : "text-zinc-400 hover:text-white hover:bg-zinc-800/50"
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>Normas CBJJ</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 1. ABA: MOTOR DE ELEGIBILIDADE */}
      {subTab === "readiness" && (
        <div className="space-y-6">
          {/* Cards de Resumo */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-[#14141A] border border-[#24242F] flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-zinc-400">Total de Atletas Ativos</p>
                <h4 className="text-2xl font-black text-white mt-1">{totalCount}</h4>
                <p className="text-[10px] text-zinc-500 mt-0.5">Sob acompanhamento no tatame</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-zinc-800/50 border border-zinc-700/50 flex items-center justify-center text-zinc-300">
                <Users className="w-6 h-6" />
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#14141A] border border-amber-500/40 relative overflow-hidden flex items-center justify-between shadow-lg">
              <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 rounded-full blur-xl pointer-events-none" />
              <div>
                <div className="flex items-center space-x-2">
                  <p className="text-xs font-bold text-amber-400">Aptos a Graduar Agora</p>
                  {eligibleCount > 0 && (
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                  )}
                </div>
                <h4 className="text-2xl font-black text-amber-300 mt-1">{eligibleCount}</h4>
                <p className="text-[10px] text-amber-400/80 mt-0.5">
                  Cumpriram aulas e carência temporal
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500/50 flex items-center justify-center text-amber-300 shadow-inner">
                <Flame className="w-6 h-6" />
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#14141A] border border-[#24242F] flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-zinc-400">Em Progressão de Tatame</p>
                <h4 className="text-2xl font-black text-zinc-300 mt-1">{inProgressCount}</h4>
                <p className="text-[10px] text-zinc-500 mt-0.5">Acumulando horas e presença</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-[#292929] border border-[#414141] flex items-center justify-center text-[#FFC107]">
                <Clock className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Filtros e Ações Rápidas */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-[#14141A] border border-[#24242F]">
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => setOnlyEligible(!onlyEligible)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer ${
                  onlyEligible
                    ? "bg-amber-500 text-slate-950 shadow-md"
                    : "bg-[#0C0C0E] text-zinc-400 border border-[#24242F] hover:text-white"
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Mostrar Apenas Aptos ({eligibleCount})</span>
              </button>

              {readinessData?.byModality && Object.keys(readinessData.byModality).length > 1 && (
                <select
                  value={selectedModality}
                  onChange={(e) => setSelectedModality(e.target.value)}
                  className="bg-[#0C0C0E] border border-[#24242F] text-xs text-white rounded-xl px-3 py-1.5 focus:outline-none cursor-pointer"
                >
                  <option value="all">Todas as Modalidades</option>
                  {Object.keys(readinessData.byModality).map((mod) => (
                    <option key={mod} value={mod}>
                      {mod} ({readinessData.byModality[mod].eligible} aptos)
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={loadReadiness}
                className="p-2 rounded-xl bg-[#0C0C0E] border border-[#24242F] hover:text-white text-zinc-400 transition cursor-pointer"
                title="Recalcular Prontidão"
              >
                <RefreshCw className={`w-4 h-4 ${isLoadingReadiness ? "animate-spin" : ""}`} />
              </button>

              {eligibleCount > 0 && (
                <button
                  onClick={() => {
                    setSelectedCandidates(
                      (readinessData?.students || []).filter((s: any) => s.isReady).map((s: any) => s.studentId)
                    );
                    setIsCreateEventModalOpen(true);
                  }}
                  className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold text-xs shadow-md transition cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Criar Cerimônia com os {eligibleCount} Aptos</span>
                </button>
              )}
            </div>
          </div>

          {/* Listagem de Alunos com Barras de Progresso */}
          {isLoadingReadiness ? (
            <div className="p-12 text-center rounded-2xl bg-[#14141A] border border-[#24242F]">
              <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs text-zinc-400">Processando histórico de presenças e carências temporais...</p>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="p-10 text-center rounded-2xl bg-[#14141A] border border-[#24242F] space-y-2">
              <Award className="w-8 h-8 text-zinc-600 mx-auto" />
              <p className="text-sm font-bold text-zinc-300">Nenhum atleta encontrado com estes filtros.</p>
              <p className="text-xs text-zinc-500">
                {onlyEligible ? "Nenhum aluno atingiu 100% de elegibilidade ainda." : "Não há alunos cadastrados nesta modalidade."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredStudents.map((st: any) => (
                <div
                  key={st.studentId}
                  className={`p-4 rounded-2xl border transition-all ${
                    st.isReady
                      ? "bg-gradient-to-r from-amber-950/20 to-[#14141A] border-amber-500/50 shadow-md"
                      : "bg-[#14141A] border-[#24242F] hover:border-zinc-700"
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* Aluno e Faixa Atual */}
                    <div className="flex items-center space-x-3.5 min-w-[240px]">
                      <div
                        className="w-11 h-11 rounded-full flex items-center justify-center font-bold text-sm shrink-0 border border-black/40 shadow-sm"
                        style={{
                          backgroundColor: st.currentBeltColor || "#FFFFFF",
                          color: st.currentBeltColor === "#FFFFFF" || st.currentBeltColor === "#FEF08A" ? "#000" : "#FFF",
                        }}
                      >
                        {st.fullName.charAt(0)}
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <h4 className="text-sm font-black text-white">{st.fullName}</h4>
                          {st.isMinor && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-purple-950/60 text-purple-300 border border-purple-800/40 font-bold">
                              Kids
                            </span>
                          )}
                        </div>
                        <div className="flex items-center space-x-2 text-xs text-zinc-400 mt-0.5">
                          <span className="font-semibold text-zinc-300">{st.currentRankName}</span>
                          {st.currentStripes > 0 && (
                            <span className="text-amber-400 font-bold">
                              ({st.currentStripes} {st.currentStripes === 1 ? "grau" : "graus"})
                            </span>
                          )}
                          <span>&bull;</span>
                          <span className="text-[11px] text-zinc-500">{st.modalityName}</span>
                        </div>
                      </div>
                    </div>

                    {/* Barras de Progresso de Presenças e Carência */}
                    <div className="flex-1 max-w-md space-y-2">
                      {/* Presenças */}
                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-zinc-400 flex items-center space-x-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                            <span>Presenças no Tatame</span>
                          </span>
                          <span className="font-mono font-bold text-zinc-300">
                            {st.attendancesSinceGraduation} / {st.targetClasses} aulas ({st.attendanceProgress}%)
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-zinc-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              st.attendanceProgress >= 100 ? "bg-emerald-400" : "bg-blue-500"
                            }`}
                            style={{ width: `${Math.min(100, st.attendanceProgress)}%` }}
                          />
                        </div>
                      </div>

                      {/* Carência Temporal */}
                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-zinc-400 flex items-center space-x-1">
                            <Clock className="w-3 h-3 text-amber-400" />
                            <span>Tempo de Carência</span>
                          </span>
                          <span className="font-mono font-bold text-zinc-300">
                            {st.monthsSinceGraduation} / {st.targetMonths} meses ({st.tenureProgress}%)
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-zinc-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              st.tenureProgress >= 100 ? "bg-emerald-400" : "bg-amber-500"
                            }`}
                            style={{ width: `${Math.min(100, st.tenureProgress)}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Status de Prontidão e Ação de Promoção */}
                    <div className="flex items-center justify-between lg:justify-end space-x-3 shrink-0">
                      <div className="text-right">
                        <span
                          className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                            st.isReady
                              ? "bg-amber-400/20 text-amber-300 border border-amber-400/40"
                              : "bg-zinc-800/80 text-zinc-400"
                          }`}
                        >
                          {st.isReady ? <Flame className="w-3 h-3 text-amber-400" /> : <Clock className="w-3 h-3" />}
                          <span>{st.readinessLabel}</span>
                        </span>
                      </div>

                      {st.isReady ? (
                        <button
                          onClick={() => handlePromoteStudent(st.studentId)}
                          disabled={isPromotingId === st.studentId}
                          className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-xs shadow-md transition cursor-pointer disabled:opacity-50"
                        >
                          {isPromotingId === st.studentId ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Award className="w-3.5 h-3.5" />
                          )}
                          <span>Promover (1 Clique)</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => handlePromoteStudent(st.studentId)}
                          disabled={isPromotingId === st.studentId}
                          className="px-2.5 py-1.5 rounded-xl bg-zinc-800/60 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 text-xs transition cursor-pointer"
                          title="Forçar promoção manual antes da carência"
                        >
                          <span>Forçar</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 2. ABA: CERIMÔNIAS EM LOTE */}
      {subTab === "ceremonies" && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-[#14141A] border border-[#24242F]">
            <div>
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <span>Cerimônias & Exames de Faixa em Lote</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30">
                  Batismo Marcial
                </span>
              </h3>
              <p className="text-xs text-zinc-400">
                Organize eventos de graduação coletiva, homologue promoções e baixe todos os diplomas em `.zip`.
              </p>
            </div>

            <button
              onClick={() => setIsCreateEventModalOpen(true)}
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs transition shadow-md cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nova Cerimônia</span>
            </button>
          </div>

          {isLoadingEvents ? (
            <div className="p-12 text-center rounded-2xl bg-[#14141A] border border-[#24242F]">
              <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs text-zinc-400">Carregando cerimônias...</p>
            </div>
          ) : events.length === 0 ? (
            <div className="p-10 text-center rounded-2xl bg-[#14141A] border border-[#24242F] space-y-3">
              <Calendar className="w-10 h-10 text-zinc-600 mx-auto" />
              <p className="text-sm font-bold text-zinc-300">Nenhuma cerimônia de graduação registrada.</p>
              <p className="text-xs text-zinc-500 max-w-sm mx-auto">
                Crie o próximo evento de graduação para reunir todos os atletas aptos e homologar as faixas em bloco.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {events.map((ev) => {
                const isCompleted = ev.status === "completed";
                const candCount = ev.graduation_event_students?.length || 0;

                return (
                  <div
                    key={ev.id}
                    className="p-5 rounded-2xl bg-[#14141A] border border-[#24242F] hover:border-amber-500/30 transition flex flex-col justify-between space-y-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span
                          className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${
                            isCompleted
                              ? "bg-emerald-950/60 text-emerald-300 border border-emerald-800/40"
                              : "bg-amber-950/60 text-amber-300 border border-amber-800/40"
                          }`}
                        >
                          {isCompleted ? "Homologada & Concluída" : "Agendada"}
                        </span>
                        <span className="text-xs font-mono text-zinc-400">{ev.event_date}</span>
                      </div>

                      <h4 className="text-base font-black text-white">{ev.title}</h4>
                      <p className="text-xs text-zinc-400 mt-1">
                        Mestre: <strong className="text-zinc-300">{ev.master_name || "Mestre Titular"}</strong>
                      </p>

                      <div className="mt-3 flex items-center space-x-2 text-xs text-zinc-400">
                        <Users className="w-3.5 h-3.5 text-amber-400" />
                        <span>{candCount} {candCount === 1 ? "atleta vinculado" : "atletas vinculados"}</span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-zinc-800/60 flex items-center justify-between gap-2">
                      <a
                        href={`/api/tenants/${slug}/graduation-events/${ev.id}/zip`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold transition"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Baixar ZIP (Diplomas)</span>
                      </a>

                      {!isCompleted && (
                        <button
                          onClick={() => handleExecuteEvent(ev.id, ev.title)}
                          className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black shadow-md transition cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Homologar em Lote</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 3. ABA: LINHAGEM MARCIAL */}
      {subTab === "lineage" && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-[#14141A] border border-[#24242F]">
            <div>
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <span>Árvore Genealógica de Linhagem Marcial</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#292929] text-[#FFC107] border border-[#414141]">
                  Tradição & Honra
                </span>
              </h3>
              <p className="text-xs text-zinc-400">
                A genealogia de mestres que conferem a autoridade técnica e legitimidade às faixas da sua academia.
              </p>
            </div>

            {!isEditingLineage ? (
              <button
                onClick={() => setIsEditingLineage(true)}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold text-xs transition cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5 text-[#FFC107]" />
                <span>Editar Linhagem</span>
              </button>
            ) : (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setIsEditingLineage(false)}
                  className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-400 text-xs font-bold transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSaveLineage}
                  disabled={isSavingLineage}
                  className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-[#FFC107] hover:bg-[#E5A900] active:bg-[#D49B00] text-[#191919] font-black text-xs transition cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Salvar</span>
                </button>
              </div>
            )}
          </div>

          {isEditingLineage ? (
            <div className="p-6 rounded-2xl bg-[#14141A] border border-[#24242F] space-y-3">
              <label className="text-xs font-bold text-zinc-300">
                Mestres da Linhagem (um por linha, do mais antigo ao atual):
              </label>
              <textarea
                value={lineageInput}
                onChange={(e) => setLineageInput(e.target.value)}
                rows={6}
                className="w-full bg-[#0C0C0E] border border-[#24242F] rounded-xl p-3 text-sm text-white focus:outline-none focus:border-[#FFC107] font-mono"
                placeholder="Mitsuyo Maeda&#10;Carlos Gracie Sr.&#10;Carlson Gracie&#10;Mestre Atual"
              />
              <p className="text-[11px] text-zinc-500">
                Cada linha representará um elo na corrente de graduação exibida aos alunos.
              </p>
            </div>
          ) : (
            <div className="p-8 rounded-2xl bg-[#14141A] border border-[#24242F] flex flex-col items-center">
              <div className="max-w-lg w-full space-y-4">
                {lineage.map((master, idx) => {
                  const isLast = idx === lineage.length - 1;
                  return (
                    <div key={idx} className="flex flex-col items-center">
                      <div
                        className={`w-full p-4 rounded-xl border text-center transition ${
                          isLast
                            ? "bg-gradient-to-r from-amber-500/20 to-amber-600/10 border-amber-500/50 shadow-md"
                            : "bg-[#0C0C0E] border-[#24242F]"
                        }`}
                      >
                        <span className="text-[9px] uppercase font-bold text-zinc-500 tracking-wider">
                          {idx === 0 ? "Patriarca / Origem" : `Geração ${idx}`}
                        </span>
                        <h5
                          className={`text-sm font-black ${
                            isLast ? "text-amber-300" : "text-white"
                          }`}
                        >
                          {master}
                        </h5>
                      </div>

                      {!isLast && (
                        <div className="w-0.5 h-6 bg-gradient-to-b from-zinc-600 to-amber-500/60 my-1" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. ABA: CONSULTOR CBJJ LEGACY */}
      {subTab === "cbjj" && hasJiuJitsu && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Validador Oficial de Faixas */}
            <div className="p-6 rounded-2xl bg-[#14141A] border border-[#24242F] space-y-4">
              <h3 className="text-sm font-black text-white flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-amber-400" />
                <span>Auditoria Normativa de Faixa (CBJJ)</span>
              </h3>
              <p className="text-xs text-zinc-400">
                Valida automaticamente ano civil, idade mínima, carência em meses e faixas infantis vs adultas.
              </p>

              <div className="space-y-3">
                <div>
                  <label className="text-[11px] font-bold text-zinc-300 block mb-1">Selecionar Aluno</label>
                  <select
                    value={cbjjStudentId}
                    onChange={(e) => setCbjjStudentId && setCbjjStudentId(e.target.value)}
                    className="w-full bg-[#0C0C0E] border border-[#24242F] rounded-xl p-2.5 text-xs text-white focus:outline-none"
                  >
                    <option value="">Selecione um aluno...</option>
                    {studentsList.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.app_users?.full_name} ({st.is_minor ? "Kids" : "Adulto"})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-zinc-300 block mb-1">Faixa Pretendida</label>
                  <select
                    value={cbjjTargetBelt}
                    onChange={(e) => setCbjjTargetBelt && setCbjjTargetBelt(e.target.value)}
                    className="w-full bg-[#0C0C0E] border border-[#24242F] rounded-xl p-2.5 text-xs text-white focus:outline-none"
                  >
                    <option value="Cinza">Faixa Cinza (Kids)</option>
                    <option value="Amarela">Faixa Amarela (Kids)</option>
                    <option value="Laranja">Faixa Laranja (Kids)</option>
                    <option value="Verde">Faixa Verde (Kids)</option>
                    <option value="Azul">Faixa Azul (Mín. 16 anos)</option>
                    <option value="Roxa">Faixa Roxa (Mín. 16 anos + 24m)</option>
                    <option value="Marrom">Faixa Marrom (Mín. 18 anos + 18m)</option>
                    <option value="Preta">Faixa Preta (Mín. 19 anos + 12m)</option>
                  </select>
                </div>

                <button
                  onClick={handleValidateStudentCbjj}
                  disabled={isValidatingCbjj || !cbjjStudentId}
                  className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs transition cursor-pointer disabled:opacity-50"
                >
                  {isValidatingCbjj ? "Validando Regras Oficiais..." : "Auditar Conforme Tabela CBJJ"}
                </button>

                {cbjjValidationResult && (
                  <div
                    className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                      cbjjValidationResult.valid
                        ? "bg-emerald-950/40 border-emerald-500/40 text-emerald-300"
                        : "bg-red-950/40 border-red-500/40 text-red-300"
                    }`}
                  >
                    <p className="font-bold">
                      {cbjjValidationResult.valid
                        ? "✅ Graduação 100% Homologável pela CBJJ!"
                        : "❌ Violação Normativa Detectada:"}
                    </p>
                    {cbjjValidationResult.errors?.map((err: string, i: number) => (
                      <p key={i} className="text-[11px]">&bull; {err}</p>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Chat com Tatame Copilot */}
            <div className="p-6 rounded-2xl bg-[#14141A] border border-[#24242F] space-y-4">
              <h3 className="text-sm font-black text-white flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <span>@tatame-copilot &bull; Consultor de Regras</span>
              </h3>
              <p className="text-xs text-zinc-400">
                Tire dúvidas de pesagem, regulamento de quimonos, tempos de luta ou pontuação.
              </p>

              <div className="space-y-3">
                <textarea
                  value={cbjjQuery}
                  onChange={(e) => setCbjjQuery && setCbjjQuery(e.target.value)}
                  rows={3}
                  className="w-full bg-[#0C0C0E] border border-[#24242F] rounded-xl p-3 text-xs text-white focus:outline-none"
                  placeholder="Ex: Qual o tempo de carência mínimo para faixa preta segundo o livro de regras da CBJJ?"
                />

                <button
                  onClick={handleAskCbjj}
                  disabled={isCbjjLoading || !cbjjQuery.trim()}
                  className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-bold text-xs transition cursor-pointer disabled:opacity-50"
                >
                  {isCbjjLoading ? "Consultando Base Oficial..." : "Perguntar ao Copiloto"}
                </button>

                {cbjjAnswer && (
                  <div className="p-4 rounded-xl bg-[#0C0C0E] border border-[#24242F] text-xs text-zinc-300 leading-relaxed max-h-48 overflow-y-auto">
                    {cbjjAnswer}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Criar Nova Cerimônia */}
      {isCreateEventModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#14141A] border border-[#24242F] rounded-3xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Calendar className="w-4 h-4 text-amber-400" />
                <span>Nova Cerimônia de Graduação</span>
              </h3>
              <button
                onClick={() => setIsCreateEventModalOpen(false)}
                className="text-zinc-500 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-zinc-300 block mb-1">Título do Evento</label>
                <input
                  type="text"
                  required
                  value={newEventTitle}
                  onChange={(e) => setNewEventTitle(e.target.value)}
                  placeholder="Ex: Exame de Faixa de Inverno 2026"
                  className="w-full bg-[#0C0C0E] border border-[#24242F] rounded-xl p-2.5 text-xs text-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-zinc-300 block mb-1">Data da Cerimônia</label>
                  <input
                    type="date"
                    required
                    value={newEventDate}
                    onChange={(e) => setNewEventDate(e.target.value)}
                    className="w-full bg-[#0C0C0E] border border-[#24242F] rounded-xl p-2.5 text-xs text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-zinc-300 block mb-1">Mestre Responsável</label>
                  <input
                    type="text"
                    value={newEventMaster}
                    onChange={(e) => setNewEventMaster(e.target.value)}
                    placeholder="Mestre Titular"
                    className="w-full bg-[#0C0C0E] border border-[#24242F] rounded-xl p-2.5 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-zinc-300 block mb-1">
                  Atletas Elegíveis Selecionados ({selectedCandidates.length})
                </label>
                <div className="max-h-36 overflow-y-auto space-y-1.5 p-2 bg-[#0C0C0E] rounded-xl border border-[#24242F]">
                  {(readinessData?.students || []).map((s: any) => {
                    const isChecked = selectedCandidates.includes(s.studentId);
                    return (
                      <label
                        key={s.studentId}
                        className="flex items-center space-x-2 text-xs text-zinc-300 cursor-pointer hover:bg-zinc-800/40 p-1 rounded"
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedCandidates([...selectedCandidates, s.studentId]);
                            } else {
                              setSelectedCandidates(selectedCandidates.filter((id) => id !== s.studentId));
                            }
                          }}
                          className="rounded text-amber-500 focus:ring-0"
                        />
                        <span className="font-semibold text-white">{s.fullName}</span>
                        <span className="text-[10px] text-zinc-500">
                          &bull; {s.readinessLabel}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsCreateEventModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-400 text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingEvent}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold shadow-md cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingEvent ? "Criando..." : "Criar Cerimônia"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Diploma Emitido com Sucesso */}
      {promotedResult && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#14141A] border border-amber-500/50 rounded-3xl p-6 text-center space-y-4 shadow-2xl">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-300 flex items-center justify-center mx-auto shadow-md">
              <Award className="w-8 h-8" />
            </div>

            <h3 className="text-lg font-black text-white">Graduação Homologada com Sucesso!</h3>
            <p className="text-xs text-zinc-300">
              O atleta foi promovido oficialmente para{" "}
              <strong className="text-amber-400">{promotedResult.promotedTo}</strong>.
            </p>

            {promotedResult.pdfBase64 && (
              <div className="pt-2">
                <a
                  href={promotedResult.pdfBase64}
                  download={`diploma_${promotedResult.graduation?.student_id || "atleta"}.pdf`}
                  className="inline-flex items-center justify-center space-x-2 w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs shadow-md transition"
                >
                  <Download className="w-4 h-4" />
                  <span>Baixar Diploma Oficial (PDF)</span>
                </a>
              </div>
            )}

            <button
              onClick={() => setPromotedResult(null)}
              className="w-full py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold transition cursor-pointer"
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
