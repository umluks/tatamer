"use client";

import React, { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Award,
  Calendar,
  CreditCard,
  LogOut,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { InactivityGuard } from "@/components/auth/InactivityGuard";

interface GuardianPortalProps {
  params: Promise<{ slug: string }>;
}

export default function GuardianPortalPage({ params }: GuardianPortalProps) {
  const { slug } = use(params);
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [guardianName, setGuardianName] = useState("");
  const [dependents, setDependents] = useState<any[]>([]);
  const [selectedDepId, setSelectedDepId] = useState<string>("");
  const [tenantName, setTenantName] = useState("TATAMER");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadDependents = useCallback(async () => {
    try {
      const res = await fetch(`/api/tenants/${slug}/guardian-portal`, { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          setAuthenticated(true);
          setTenantName(json.tenant?.trade_name || slug);
          const list = json.dependents || [];
          setDependents(list);
          if (list.length > 0 && !selectedDepId) {
            setSelectedDepId(list[0].id);
          }
          return true;
        }
      }
      return false;
    } catch {
      return false;
    }
  }, [slug, selectedDepId]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const authRes = await fetch(`/api/tenants/${slug}/guardian-portal/auth`, { cache: "no-store" });
        if (authRes.ok) {
          const authJson = await authRes.json();
          setGuardianName(authJson.guardian?.fullName || "Responsável Legal");
          await loadDependents();
        } else {
          await loadDependents();
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [slug, loadDependents]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setLoginError("");
    try {
      const res = await fetch(`/api/tenants/${slug}/guardian-portal/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setLoginError(json.error || "Falha ao autenticar.");
        return;
      }
      setGuardianName(json.guardian?.fullName || "Responsável Legal");
      await loadDependents();
    } catch {
      setLoginError("Erro de conexão ao tentar entrar.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await fetch(`/api/tenants/${slug}/guardian-portal/auth`, { method: "DELETE" });
    setAuthenticated(false);
    setDependents([]);
    setSelectedDepId("");
  };

  const selectedDep = dependents.find((d) => d.id === selectedDepId) || dependents[0] || null;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#18191C] text-[#F4F4F1] flex items-center justify-center">
        <p className="text-xs font-mono text-[#C4C6CC]">Carregando Portal do Responsável...</p>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[#18191C] text-[#F4F4F1] flex items-center justify-center p-4">
        <div className="max-w-md w-full p-8 rounded-3xl bg-[#1F2126] border border-[#3C4049] shadow-2xl space-y-5">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-[#25272D] border border-[#3C4049] text-[#FF4D58] flex items-center justify-center mx-auto">
              <Users className="w-7 h-7" />
            </div>
            <span className="text-[10px] uppercase font-bold tracking-widest px-3 py-1 rounded-full bg-[#25272D] text-[#FF4D58] border border-[#3C4049] inline-block">
              Portal do Responsável Legal
            </span>
            <h1 className="text-xl font-black text-white">Acompanhamento de Dependentes</h1>
            <p className="text-xs text-[#C4C6CC]">
              Acesse com seu CPF ou e-mail de responsável cadastrado para acompanhar frequência, faixas e mensalidades dos seus filhos.
            </p>
          </div>

          {loginError && (
            <div className="p-3 rounded-xl bg-red-950/60 border border-red-700/60 text-xs text-red-200 flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">CPF ou E-mail do Responsável</label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="000.000.000-00 ou email@exemplo.com"
                className="w-full bg-[#25272D] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#D9232E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Senha</label>
              <PasswordInput
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Sua senha"
                className="w-full bg-[#25272D] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#D9232E]"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#D9232E] hover:bg-[#B51A24] text-[#F4F4F1] font-black text-xs transition-all cursor-pointer disabled:opacity-50"
            >
              {submitting ? "Entrando..." : "Entrar no Portal do Responsável"}
            </button>
          </form>

          <div className="pt-3 border-t border-[#3C4049] text-center">
            <Link
              href={`/academia/${slug}/aluno`}
              className="inline-flex items-center space-x-1.5 text-xs text-[#C4C6CC] hover:text-white transition-colors"
            >
              <span>Ou entrar diretamente com o CPF do atleta</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#18191C] text-[#F4F4F1] p-4 sm:p-8">
      <InactivityGuard
        enabled={authenticated}
        scopeKey={`guardian_${slug}`}
        onLogout={handleLogout}
        userLabel={guardianName}
      />

      <div className="max-w-5xl mx-auto space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-[#1F2126] border border-[#3C4049]">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-[#D9232E]/15 border border-[#D9232E]/40 text-[#FF4D58] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-black text-white">{tenantName} &bull; Portal do Responsável</h1>
              <p className="text-xs text-[#C4C6CC]">Conectado como {guardianName}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="px-4 py-2 rounded-xl bg-[#25272D] hover:bg-[#2F3239] border border-[#3C4049] text-xs font-bold text-white flex items-center space-x-2 cursor-pointer self-start sm:self-auto"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sair</span>
          </button>
        </header>

        {dependents.length === 0 ? (
          <div className="p-10 rounded-2xl bg-[#1F2126] border border-[#3C4049] text-center text-sm text-[#C4C6CC]">
            Nenhum dependente menor de idade vinculado a este cadastro.
          </div>
        ) : (
          <>
            {dependents.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {dependents.map((dep) => (
                  <button
                    key={dep.id}
                    type="button"
                    onClick={() => setSelectedDepId(dep.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      selectedDep?.id === dep.id
                        ? "bg-[#D9232E] border-[#D9232E] text-white"
                        : "bg-[#25272D] border-[#3C4049] text-[#C4C6CC] hover:text-white"
                    }`}
                  >
                    {dep.app_users?.full_name || "Atleta"}
                  </button>
                ))}
              </div>
            )}

            {selectedDep && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-5 rounded-2xl bg-[#25272D] border border-[#3C4049] space-y-2">
                  <div className="flex items-center space-x-2 text-[#FF4D58]">
                    <Award className="w-4 h-4" />
                    <h2 className="text-xs font-bold uppercase tracking-wider">Graduação Atual</h2>
                  </div>
                  <p className="text-lg font-black text-white">
                    {selectedDep.student_graduations?.[0]?.ranks_config?.rank_name || "Faixa Branca"}
                  </p>
                  <p className="text-xs text-[#C4C6CC]">
                    {selectedDep.student_graduations?.[0]?.stripes || 0}º Grau &bull;{" "}
                    {selectedDep.student_graduations?.[0]?.modalities?.name || "Modalidade Geral"}
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-[#25272D] border border-[#3C4049] space-y-2">
                  <div className="flex items-center space-x-2 text-emerald-400">
                    <Calendar className="w-4 h-4" />
                    <h2 className="text-xs font-bold uppercase tracking-wider">Presenças Registradas</h2>
                  </div>
                  <p className="text-lg font-black text-white">
                    {(selectedDep.attendances || []).length} treinos
                  </p>
                  <p className="text-xs text-[#C4C6CC]">
                    Último:{" "}
                    {selectedDep.attendances?.[0]?.session_date
                      ? new Date(`${selectedDep.attendances[0].session_date}T12:00:00`).toLocaleDateString("pt-BR")
                      : "Sem registro"}
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-[#25272D] border border-[#3C4049] space-y-2">
                  <div className="flex items-center space-x-2 text-amber-400">
                    <CreditCard className="w-4 h-4" />
                    <h2 className="text-xs font-bold uppercase tracking-wider">Mensalidades</h2>
                  </div>
                  <p className="text-lg font-black text-white">
                    {(selectedDep.invoices || []).filter((i: any) => i.status === "pending" || i.status === "overdue").length}{" "}
                    em aberto
                  </p>
                  <p className="text-xs text-[#C4C6CC]">
                    Total de {(selectedDep.invoices || []).length} fatura(s) lançada(s)
                  </p>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
