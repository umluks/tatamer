"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Shield, ArrowRight, CheckCircle2, Users, ClipboardCheck, AlertCircle } from "lucide-react";

interface TeacherPortalProps {
  params: Promise<{ slug: string }>;
}

export default function TeacherPortalPage({ params }: TeacherPortalProps) {
  const { slug } = use(params);
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [teacherName, setTeacherName] = useState("");
  const [classes, setClasses] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [presentMap, setPresentMap] = useState<Record<string, boolean>>({});
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; msg: string } | null>(null);

  const loadExpressData = useCallback(async () => {
    try {
      const [clsRes, stdRes] = await Promise.all([
        fetch(`/api/tenants/${slug}/classes`, { cache: "no-store" }),
        fetch(`/api/tenants/${slug}/students?status=active`, { cache: "no-store" }),
      ]);
      if (clsRes.ok) {
        const clsJson = await clsRes.json();
        const list = (clsJson.classes || []).filter((c: any) => c.is_active !== false);
        setClasses(list);
        if (list.length > 0) setSelectedClassId((prev) => prev || list[0].id);
      }
      if (stdRes.ok) {
        const stdJson = await stdRes.json();
        setStudents(stdJson.students || []);
      }
    } catch {
      // ignore
    }
  }, [slug]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/tenants/${slug}/admin-auth`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (data.authenticated) {
            setAuthenticated(true);
            setTeacherName(data.admin?.fullName || "Professor");
            await loadExpressData();
          }
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [slug, loadExpressData]);

  const handleSubmitRollCall = async () => {
    if (!selectedClassId) return;
    setSaving(true);
    setFeedback(null);
    try {
      const rollCall = students
        .filter((s) => presentMap[s.id])
        .map((s) => ({
          studentId: s.id,
          isPresent: true,
          notes: notesMap[s.id] || undefined,
        }));

      const res = await fetch(`/api/tenants/${slug}/attendances`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classId: selectedClassId,
          rollCall,
          sessionDate: new Date().toISOString().split("T")[0],
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFeedback({ type: "error", msg: json.error || "Erro ao salvar chamada." });
        return;
      }
      setFeedback({
        type: "success",
        msg: `Chamada salva com sucesso (${json.result?.count || rollCall.length} presença(s) registrada(s)).`,
      });
      setPresentMap({});
      setNotesMap({});
    } catch {
      setFeedback({ type: "error", msg: "Erro de rede ao salvar chamada." });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#18191C] text-zinc-100 flex items-center justify-center p-4">
        <p className="text-xs font-mono text-[#C4C6CC]">Carregando Tatame Express...</p>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[#18191C] text-zinc-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full p-8 rounded-3xl bg-[#1F2126] border border-[#3C4049] text-center shadow-2xl space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-[#25272D] border border-[#3C4049] text-[#FF4D58] flex items-center justify-center mx-auto shadow-lg">
            <Shield className="w-8 h-8" />
          </div>
          <span className="text-[10px] uppercase font-bold tracking-widest px-3 py-1 rounded-full bg-[#25272D] text-[#FF4D58] border border-[#3C4049]">
            Tatame Express &bull; Área Docente
          </span>
          <h2 className="text-xl font-black text-white">Acesso do Professor</h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Faça login na Área Administrativa para liberar a chamada rápida no tatame em 1 toque e consultar turmas e graduações.
          </p>
          <div className="pt-2">
            <Link
              href={`/academia/${slug}/admin`}
              className="inline-flex items-center justify-center space-x-2 w-full py-3.5 rounded-xl bg-[#D9232E] hover:bg-[#B51A24] text-[#F4F4F1] font-black text-xs shadow-md transition-all cursor-pointer"
            >
              <span>Entrar no Painel Docente</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const selectedCount = Object.values(presentMap).filter(Boolean).length;

  return (
    <div className="min-h-screen bg-[#18191C] text-[#F4F4F1] p-4 sm:p-6">
      <div className="max-w-3xl mx-auto space-y-5">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-[#1F2126] border border-[#3C4049]">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#FF4D58] font-bold">
              Modo Tatame Express
            </span>
            <h1 className="text-lg font-black text-white">Chamada Rápida • {teacherName}</h1>
          </div>
          <Link
            href={`/academia/${slug}/admin`}
            className="px-4 py-2 rounded-xl bg-[#25272D] hover:bg-[#2F3239] border border-[#3C4049] text-xs font-bold text-white inline-flex items-center space-x-1.5 self-start sm:self-auto"
          >
            <span>Painel Completo</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </header>

        {feedback && (
          <div
            className={`p-3.5 rounded-xl border text-xs flex items-center space-x-2 ${
              feedback.type === "success"
                ? "bg-emerald-950/60 border-emerald-700/60 text-emerald-200"
                : "bg-red-950/60 border-red-700/60 text-red-200"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.msg}</span>
          </div>
        )}

        <div className="p-4 rounded-2xl bg-[#25272D] border border-[#3C4049] space-y-3">
          <label className="block text-xs font-bold text-[#C4C6CC] uppercase tracking-wider">
            Selecione a Turma do Treino
          </label>
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#D9232E]"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.age_group})
              </option>
            ))}
          </select>
        </div>

        <div className="rounded-2xl bg-[#25272D] border border-[#3C4049] overflow-hidden">
          <div className="p-4 border-b border-[#3C4049] flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Users className="w-4 h-4 text-[#FF4D58]" />
              <span className="text-xs font-bold text-white uppercase">
                Atletas Ativos ({students.length})
              </span>
            </div>
            <span className="text-xs font-mono text-emerald-400 font-bold">
              {selectedCount} marcado(s)
            </span>
          </div>

          <div className="divide-y divide-[#3C4049]">
            {students.map((st) => {
              const checked = Boolean(presentMap[st.id]);
              return (
                <div key={st.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setPresentMap((prev) => ({ ...prev, [st.id]: !checked }))}
                    className="flex items-center space-x-3 text-left cursor-pointer"
                  >
                    <div
                      className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-colors ${
                        checked
                          ? "bg-emerald-600 border-emerald-500 text-white"
                          : "bg-[#1F2126] border-[#3C4049]"
                      }`}
                    >
                      {checked && <CheckCircle2 className="w-4 h-4" />}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">{st.app_users?.full_name || "Atleta"}</p>
                      {st.medical_notes && (
                        <p className="text-[11px] text-amber-400">Obs. médica: {st.medical_notes}</p>
                      )}
                    </div>
                  </button>

                  {checked && (
                    <input
                      type="text"
                      value={notesMap[st.id] || ""}
                      onChange={(e) => setNotesMap((prev) => ({ ...prev, [st.id]: e.target.value }))}
                      placeholder="Observação pedagógica (opcional)"
                      className="sm:w-64 bg-[#1F2126] border border-[#3C4049] rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#D9232E]"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          disabled={saving || selectedCount === 0}
          onClick={handleSubmitRollCall}
          className="w-full py-3.5 rounded-xl bg-[#D9232E] hover:bg-[#B51A24] text-white font-black text-sm flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
        >
          <ClipboardCheck className="w-4 h-4" />
          <span>{saving ? "Salvando Chamada..." : `Confirmar Presença (${selectedCount})`}</span>
        </button>
      </div>
    </div>
  );
}
