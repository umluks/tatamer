"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  CreditCard,
  DollarSign,
  Edit2,
  FileText,
  History,
  Info,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  UserX,
  Users,
  X,
} from "lucide-react";
import { maskCurrency, maskEmail, maskPhone } from "@/lib/masks";
import { cn } from "@/lib/utils";

interface BillingKpis {
  realMrr: number;
  totalReceived: number;
  totalPending: number;
  totalOverdue: number;
  defaultRate: number;
  activeSubscriptions: number;
  trialSubscriptions: number;
  overdueSubscriptions: number;
}

interface BillingTenant {
  id: string;
  slug: string;
  trade_name: string;
  legal_name: string;
  status: string;
  billing_status?: string | null;
  trial_ends_at?: string | null;
  subscription_plan_id?: string | null;
  plan_name?: string | null;
  plan_price: number;
}

interface BillingPlan {
  id: string;
  name: string;
  slug: string;
  monthly_price: number;
}

interface SaasInvoice {
  id: string;
  tenant_id: string;
  tenant_name: string;
  tenant_slug: string;
  plan_name?: string | null;
  reference_month: string;
  amount: number;
  due_date: string;
  paid_at?: string | null;
  status: string;
  payment_method?: string | null;
  notes?: string | null;
}

interface SubscriptionHistoryItem {
  id: string;
  tenant_name: string;
  previous_status?: string | null;
  new_status?: string | null;
  previous_plan_name?: string | null;
  new_plan_name?: string | null;
  reason?: string | null;
  changed_by_name?: string | null;
  created_at: string;
}

function formatBrl(val: number): string {
  return Number(val || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function getBillingBadge(status: string | null | undefined): { label: string; className: string } {
  switch (status) {
    case "paid":
    case "active":
      return { label: "Ativa / Paga", className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" };
    case "trial":
      return { label: "Em Trial", className: "bg-sky-500/15 text-sky-400 border-sky-500/30" };
    case "overdue":
      return { label: "Inadimplente", className: "bg-red-500/15 text-red-400 border-red-500/30" };
    case "suspended":
      return { label: "Suspensa", className: "bg-amber-500/15 text-amber-400 border-amber-500/30" };
    case "cancelled":
      return { label: "Cancelada", className: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30" };
    default:
      return { label: "Pendente", className: "bg-amber-500/15 text-amber-400 border-amber-500/30" };
  }
}

export function SuperAdminBillingSection({ onChanged }: { onChanged?: () => void }) {
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState<BillingKpis | null>(null);
  const [tenants, setTenants] = useState<BillingTenant[]>([]);
  const [plans, setPlans] = useState<BillingPlan[]>([]);
  const [invoices, setInvoices] = useState<SaasInvoice[]>([]);
  const [history, setHistory] = useState<SubscriptionHistoryItem[]>([]);
  const [feedback, setFeedback] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const [subTab, setSubTab] = useState<"subscriptions" | "invoices" | "history">("subscriptions");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Modal Criar Cobrança B2B
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [invTenantId, setInvTenantId] = useState("");
  const [invPlanId, setInvPlanId] = useState("");
  const [invAmountText, setInvAmountText] = useState("");
  const [invDueDate, setInvDueDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [invRefMonth, setInvRefMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [invNotes, setInvNotes] = useState("");
  const [saving, setSaving] = useState(false);

  // Modal Editar Assinatura / Trial
  const [editingTenant, setEditingTenant] = useState<BillingTenant | null>(null);
  const [editPlanId, setEditPlanId] = useState("");
  const [editBillingStatus, setEditBillingStatus] = useState("active");
  const [editTrialEndsAt, setEditTrialEndsAt] = useState("");
  const [editReason, setEditReason] = useState("");

  const fetchBilling = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/billing", { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setKpis(data.kpis);
        setTenants(data.tenants || []);
        setPlans(data.plans || []);
        setInvoices(data.invoices || []);
        setHistory(data.history || []);
      }
    } catch {
      setFeedback({ msg: "Erro ao carregar faturamento da plataforma.", type: "error" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBilling();
  }, [fetchBilling]);

  const handleOpenCreateInvoice = () => {
    const firstTenant = tenants[0];
    setInvTenantId(firstTenant?.id || "");
    const planId = firstTenant?.subscription_plan_id || plans[0]?.id || "";
    setInvPlanId(planId);
    const planPrice = plans.find((p) => p.id === planId)?.monthly_price || firstTenant?.plan_price || 0;
    setInvAmountText(planPrice > 0 ? planPrice.toFixed(2).replace(".", ",") : "");
    setInvDueDate(new Date().toISOString().split("T")[0]);
    setInvRefMonth(new Date().toISOString().slice(0, 7));
    setInvNotes("");
    setIsInvoiceModalOpen(true);
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(invAmountText.replace(/\./g, "").replace(",", "."));
    if (!invTenantId || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      setFeedback({ msg: "Informe a academia e um valor válido maior que zero.", type: "error" });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_invoice",
          tenantId: invTenantId,
          planId: invPlanId || null,
          referenceMonth: invRefMonth,
          amount: numericAmount,
          dueDate: invDueDate,
          notes: invNotes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setIsInvoiceModalOpen(false);
        setFeedback({ msg: "Cobrança B2B emitida com sucesso!", type: "success" });
        await fetchBilling();
        onChanged?.();
      } else {
        setFeedback({ msg: data.error || "Erro ao emitir cobrança.", type: "error" });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleInvoiceAction = async (action: "mark_paid" | "cancel_invoice", invoiceId: string) => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          invoiceId,
          paymentMethod: action === "mark_paid" ? "PIX / Manual" : undefined,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedback({
          msg: action === "mark_paid" ? "Pagamento B2B confirmado!" : "Cobrança B2B cancelada.",
          type: "success",
        });
        await fetchBilling();
        onChanged?.();
      } else {
        setFeedback({ msg: data.error || "Erro ao processar cobrança.", type: "error" });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleOpenEditSub = (t: BillingTenant) => {
    setEditingTenant(t);
    setEditPlanId(t.subscription_plan_id || "");
    setEditBillingStatus(t.billing_status || (t.status === "suspended" ? "suspended" : "active"));
    setEditTrialEndsAt(t.trial_ends_at ? String(t.trial_ends_at).split("T")[0] : "");
    setEditReason("");
  };

  const handleSaveSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTenant) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_subscription",
          tenantId: editingTenant.id,
          newPlanId: editPlanId || null,
          billingStatus: editBillingStatus,
          trialEndsAt: editTrialEndsAt || null,
          reason: editReason || "Alteração administrativa no painel Super Admin",
        }),
      });
      const data = await res.json();
      if (data.success) {
        setEditingTenant(null);
        setFeedback({ msg: "Assinatura da academia atualizada!", type: "success" });
        await fetchBilling();
        onChanged?.();
      } else {
        setFeedback({ msg: data.error || "Erro ao atualizar assinatura.", type: "error" });
      }
    } finally {
      setSaving(false);
    }
  };

  const filteredTenants = tenants.filter((t) => {
    const matchesSearch =
      !search ||
      t.trade_name.toLowerCase().includes(search.toLowerCase()) ||
      t.slug.toLowerCase().includes(search.toLowerCase());
    const effStatus = t.billing_status || t.status;
    const matchesStatus = statusFilter === "all" || effStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredInvoices = invoices.filter((inv) => {
    const matchesSearch =
      !search ||
      inv.tenant_name.toLowerCase().includes(search.toLowerCase()) ||
      inv.reference_month.includes(search);
    const matchesStatus = statusFilter === "all" || inv.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {feedback && (
        <div
          className={cn(
            "flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium",
            feedback.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
              : "bg-red-500/10 border-red-500/30 text-red-300"
          )}
        >
          <span>{feedback.msg}</span>
          <button type="button" onClick={() => setFeedback(null)} className="p-1 hover:opacity-75" aria-label="Fechar aviso">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* KPIs B2B */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400 font-semibold uppercase">
            <span>MRR Real Contratado</span>
            <TrendingUp className="w-4 h-4 text-[#FF4D58]" />
          </div>
          <p className="text-2xl font-black text-white mt-2">{formatBrl(kpis?.realMrr || 0)}</p>
          <p className="text-xs text-zinc-400 mt-1">{kpis?.activeSubscriptions || 0} assinaturas ativas</p>
        </div>
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400 font-semibold uppercase">
            <span>Receita Recebida</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-emerald-400 mt-2">{formatBrl(kpis?.totalReceived || 0)}</p>
          <p className="text-xs text-zinc-400 mt-1">Faturas SaaS liquidadas</p>
        </div>
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400 font-semibold uppercase">
            <span>Faturas Pendentes</span>
            <CreditCard className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-black text-amber-300 mt-2">{formatBrl(kpis?.totalPending || 0)}</p>
          <p className="text-xs text-zinc-400 mt-1">{kpis?.trialSubscriptions || 0} academias em trial</p>
        </div>
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400 font-semibold uppercase">
            <span>Inadimplência B2B</span>
            <AlertTriangle className="w-4 h-4 text-red-400" />
          </div>
          <p className="text-2xl font-black text-red-400 mt-2">{formatBrl(kpis?.totalOverdue || 0)}</p>
          <p className="text-xs text-zinc-400 mt-1">Taxa: {kpis?.defaultRate || 0}% em atraso</p>
        </div>
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 flex flex-col justify-between">
          <span className="text-xs text-zinc-400 font-semibold uppercase">Ações Rápidas</span>
          <button
            type="button"
            onClick={handleOpenCreateInvoice}
            className="mt-2 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#D9232E] hover:bg-[#B81C26] text-white text-xs font-bold transition-colors"
          >
            <Plus className="w-4 h-4" />
            Emitir Cobrança B2B
          </button>
        </div>
      </div>

      {/* Controles e Sub-abas */}
      <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "subscriptions", label: "Assinaturas das Academias", icon: Building2 },
              { id: "invoices", label: "Faturas SaaS", icon: FileText },
              { id: "history", label: "Histórico de Planos", icon: History },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSubTab(tab.id as any)}
                  className={cn(
                    "inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all",
                    subTab === tab.id
                      ? "bg-[#D9232E] border-[#D9232E] text-white"
                      : "bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700"
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar academia ou competência..."
                className="bg-zinc-950 border border-zinc-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#D9232E]"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#D9232E]"
            >
              <option value="all">Todos os status</option>
              <option value="active">Ativo</option>
              <option value="trial">Trial</option>
              <option value="pending">Pendente</option>
              <option value="paid">Pago</option>
              <option value="overdue">Vencido / Inadimplente</option>
              <option value="suspended">Suspenso</option>
              <option value="cancelled">Cancelado</option>
            </select>
            <button
              type="button"
              onClick={fetchBilling}
              className="p-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-300 hover:text-white"
              title="Atualizar dados"
            >
              <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
            </button>
          </div>
        </div>

        {subTab === "subscriptions" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400 uppercase">
                  <th className="py-3 px-3">Academia</th>
                  <th className="py-3 px-3">Plano</th>
                  <th className="py-3 px-3">Mensalidade</th>
                  <th className="py-3 px-3">Status Financeiro</th>
                  <th className="py-3 px-3">Fim do Trial</th>
                  <th className="py-3 px-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {filteredTenants.map((t) => {
                  const badge = getBillingBadge(t.billing_status || t.status);
                  return (
                    <tr key={t.id} className="hover:bg-zinc-800/30">
                      <td className="py-3 px-3">
                        <p className="font-bold text-white">{t.trade_name}</p>
                        <p className="text-zinc-400 font-mono text-[11px]">/{t.slug}</p>
                      </td>
                      <td className="py-3 px-3 text-zinc-200 font-semibold">{t.plan_name || "Sem plano vinculado"}</td>
                      <td className="py-3 px-3 text-white font-bold">{formatBrl(t.plan_price)}</td>
                      <td className="py-3 px-3">
                        <span className={cn("px-2.5 py-1 rounded-full border text-[11px] font-bold", badge.className)}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-zinc-300">
                        {t.trial_ends_at ? new Date(t.trial_ends_at).toLocaleDateString("pt-BR") : "—"}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenEditSub(t)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          Gerenciar Assinatura
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredTenants.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-zinc-400">
                      Nenhuma assinatura encontrada para os filtros aplicados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {subTab === "invoices" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400 uppercase">
                  <th className="py-3 px-3">Academia</th>
                  <th className="py-3 px-3">Competência</th>
                  <th className="py-3 px-3">Valor</th>
                  <th className="py-3 px-3">Vencimento</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {filteredInvoices.map((inv) => {
                  const badge = getBillingBadge(inv.status);
                  return (
                    <tr key={inv.id} className="hover:bg-zinc-800/30">
                      <td className="py-3 px-3">
                        <p className="font-bold text-white">{inv.tenant_name}</p>
                        <p className="text-zinc-400 text-[11px]">{inv.plan_name || "Cobrança avulsa"}</p>
                      </td>
                      <td className="py-3 px-3 font-mono text-zinc-200">{inv.reference_month}</td>
                      <td className="py-3 px-3 font-bold text-white">{formatBrl(inv.amount)}</td>
                      <td className="py-3 px-3 text-zinc-300">
                        {new Date(`${inv.due_date}T12:00:00`).toLocaleDateString("pt-BR")}
                      </td>
                      <td className="py-3 px-3">
                        <span className={cn("px-2.5 py-1 rounded-full border text-[11px] font-bold", badge.className)}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right space-x-2">
                        {(inv.status === "pending" || inv.status === "overdue") && (
                          <>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleInvoiceAction("mark_paid", inv.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                            >
                              Baixar Pagamento
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleInvoiceAction("cancel_invoice", inv.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-red-900/60 text-zinc-200 font-semibold"
                            >
                              Cancelar
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredInvoices.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-zinc-400">
                      Nenhuma cobrança SaaS registrada ainda. Clique em &ldquo;Emitir Cobrança B2B&rdquo; para criar a primeira.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {subTab === "history" && (
          <div className="space-y-2.5">
            {history.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-bold text-white">{item.tenant_name}</p>
                  <p className="text-zinc-400 mt-0.5">
                    Plano: <span className="text-zinc-200">{item.previous_plan_name || "—"}</span> →{" "}
                    <span className="text-white font-semibold">{item.new_plan_name || "—"}</span> • Status:{" "}
                    <span className="text-zinc-200">{item.previous_status || "—"}</span> →{" "}
                    <span className="text-[#FF4D58] font-semibold">{item.new_status || "—"}</span>
                  </p>
                  {item.reason && <p className="text-zinc-500 mt-0.5">Motivo: {item.reason}</p>}
                </div>
                <div className="text-right text-zinc-400">
                  <p>{new Date(item.created_at).toLocaleString("pt-BR")}</p>
                  {item.changed_by_name && <p className="text-[11px]">Por: {item.changed_by_name}</p>}
                </div>
              </div>
            ))}
            {history.length === 0 && (
              <p className="py-8 text-center text-xs text-zinc-400">Nenhuma alteração de plano ou assinatura registrada.</p>
            )}
          </div>
        )}
      </div>

      {/* Modal Emitir Cobrança B2B */}
      {isInvoiceModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateInvoice}
            className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-[#FF4D58]" />
                Emitir Cobrança SaaS (B2B)
              </h3>
              <button type="button" onClick={() => setIsInvoiceModalOpen(false)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-300 mb-1">Academia</label>
              <select
                value={invTenantId}
                onChange={(e) => {
                  const id = e.target.value;
                  setInvTenantId(id);
                  const t = tenants.find((x) => x.id === id);
                  if (t?.subscription_plan_id) setInvPlanId(t.subscription_plan_id);
                  if (t?.plan_price) setInvAmountText(t.plan_price.toFixed(2).replace(".", ","));
                }}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white"
                required
              >
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.trade_name} ({t.plan_name || "Sem plano"})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">Valor (R$)</label>
                <input
                  type="text"
                  value={invAmountText}
                  onChange={(e) => setInvAmountText(maskCurrency(e.target.value))}
                  placeholder="279,00"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">Competência</label>
                <input
                  type="month"
                  value={invRefMonth}
                  onChange={(e) => setInvRefMonth(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-300 mb-1">Vencimento</label>
              <input
                type="date"
                value={invDueDate}
                onChange={(e) => setInvDueDate(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-300 mb-1">Observações</label>
              <input
                type="text"
                value={invNotes}
                onChange={(e) => setInvNotes(e.target.value)}
                placeholder="Mensalidade plataforma TATAMER"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsInvoiceModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-200 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-[#D9232E] hover:bg-[#B81C26] text-white text-xs font-bold"
              >
                {saving ? "Emitindo..." : "Emitir Cobrança"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Gerenciar Assinatura & Trial */}
      {editingTenant && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveSubscription}
            className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Assinatura: {editingTenant.trade_name}</h3>
              <button type="button" onClick={() => setEditingTenant(null)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-300 mb-1">Plano Contratado</label>
              <select
                value={editPlanId}
                onChange={(e) => setEditPlanId(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white"
              >
                <option value="">Sem plano vinculado</option>
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({formatBrl(p.monthly_price)}/mês)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-300 mb-1">Status de Cobrança / Acesso</label>
              <select
                value={editBillingStatus}
                onChange={(e) => setEditBillingStatus(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white"
              >
                <option value="active">Ativa (Acesso Liberado)</option>
                <option value="trial">Período Trial</option>
                <option value="overdue">Inadimplente (Aviso)</option>
                <option value="suspended">Suspensa (Acesso Bloqueado)</option>
                <option value="cancelled">Cancelada (Acesso Bloqueado)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-300 mb-1">Data Fim do Trial (opcional)</label>
              <input
                type="date"
                value={editTrialEndsAt}
                onChange={(e) => setEditTrialEndsAt(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-300 mb-1">Motivo da Alteração</label>
              <input
                type="text"
                value={editReason}
                onChange={(e) => setEditReason(e.target.value)}
                placeholder="Ex.: Upgrade para Plano Pro, prorrogação de trial..."
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingTenant(null)}
                className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-200 text-xs font-bold"
              >
                Fechar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-[#D9232E] hover:bg-[#B81C26] text-white text-xs font-bold"
              >
                {saving ? "Salvando..." : "Salvar Alterações"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function SuperAdminGlobalUsersSection({ tenants }: { tenants: { id: string; trade_name: string }[] }) {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [tenantId, setTenantId] = useState("all");
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [editFullName, setEditFullName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search) qs.set("search", search);
      if (tenantId !== "all") qs.set("tenantId", tenantId);
      if (role !== "all") qs.set("role", role);
      if (status !== "all") qs.set("status", status);
      const res = await fetch(`/api/admin/monitoring?${qs.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (data.success) setUsers(data.users || []);
    } finally {
      setLoading(false);
    }
  }, [search, tenantId, role, status]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleToggleStatus = async (u: any) => {
    const nextStatus = u.status === "active" ? "inactive" : "active";
    const res = await fetch("/api/admin/monitoring", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: u.id, status: nextStatus }),
    });
    const data = await res.json();
    if (data.success) {
      setFeedback(`Usuário ${u.full_name} ${nextStatus === "active" ? "reativado" : "inativado"} com sucesso.`);
      fetchUsers();
    }
  };

  const handleSaveUserEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    const res = await fetch("/api/admin/monitoring", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: editingUser.id,
        fullName: editFullName,
        email: editEmail,
        phone: editPhone,
      }),
    });
    const data = await res.json();
    if (data.success) {
      setEditingUser(null);
      setFeedback("Dados cadastrais atualizados globalmente.");
      fetchUsers();
    }
  };

  return (
    <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5 space-y-4 animate-in fade-in duration-300">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-[#FF4D58]" />
            Diretório Global de Usuários da Plataforma
          </h3>
          <p className="text-xs text-zinc-400">
            Consulte administradores, professores, alunos e responsáveis em todas as academias sem expor dados a outros tenants.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchUsers}
          className="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 hover:border-zinc-700 flex items-center gap-1.5"
        >
          <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
          Atualizar
        </button>
      </div>

      {feedback && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Nome, e-mail, CPF ou academia..."
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500"
          />
        </div>
        <select
          value={tenantId}
          onChange={(e) => setTenantId(e.target.value)}
          className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white"
        >
          <option value="all">Todas as academias</option>
          {tenants.map((t) => (
            <option key={t.id} value={t.id}>
              {t.trade_name}
            </option>
          ))}
        </select>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white"
        >
          <option value="all">Todos os perfis</option>
          <option value="tenant_admin">Administrador da Academia</option>
          <option value="teacher">Professor</option>
          <option value="student">Aluno</option>
          <option value="guardian">Responsável</option>
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white"
        >
          <option value="all">Todos os status</option>
          <option value="active">Ativo</option>
          <option value="inactive">Inativo</option>
        </select>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-zinc-800 text-zinc-400 uppercase">
              <th className="py-3 px-3">Pessoa</th>
              <th className="py-3 px-3">Academia</th>
              <th className="py-3 px-3">Perfis</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 px-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-zinc-800/30">
                <td className="py-3 px-3">
                  <p className="font-bold text-white">{u.full_name}</p>
                  <p className="text-zinc-400 text-[11px]">{u.email}</p>
                </td>
                <td className="py-3 px-3 text-zinc-200">{u.tenant_name || "Plataforma"}</td>
                <td className="py-3 px-3">
                  <div className="flex flex-wrap gap-1">
                    {(u.roles || []).map((r: string) => (
                      <span
                        key={r}
                        className="px-2 py-0.5 rounded-md bg-zinc-800 border border-zinc-700 text-zinc-200 text-[10px] font-bold uppercase"
                      >
                        {r}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="py-3 px-3">
                  <span
                    className={cn(
                      "px-2.5 py-0.5 rounded-full border text-[11px] font-bold",
                      u.status === "active"
                        ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                        : "bg-red-500/15 text-red-400 border-red-500/30"
                    )}
                  >
                    {u.status === "active" ? "Ativo" : "Inativo"}
                  </span>
                </td>
                <td className="py-3 px-3 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingUser(u);
                      setEditFullName(u.full_name || "");
                      setEditEmail(u.email || "");
                      setEditPhone(u.phone || "");
                    }}
                    className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(u)}
                    className={cn(
                      "px-2.5 py-1 rounded-lg font-semibold inline-flex items-center gap-1",
                      u.status === "active"
                        ? "bg-amber-500/15 text-amber-300 hover:bg-amber-500/25"
                        : "bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                    )}
                  >
                    {u.status === "active" ? <UserX className="w-3 h-3" /> : <UserCheck className="w-3 h-3" />}
                    {u.status === "active" ? "Inativar" : "Ativar"}
                  </button>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-zinc-400">
                  {loading ? "Carregando usuários..." : "Nenhum usuário encontrado para os filtros aplicados."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editingUser && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form onSubmit={handleSaveUserEdit} className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-bold text-white">Editar Usuário Global</h4>
              <button type="button" onClick={() => setEditingUser(null)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-300 mb-1">Nome Completo</label>
              <input
                type="text"
                value={editFullName}
                onChange={(e) => setEditFullName(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-300 mb-1">E-mail</label>
              <input
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(maskEmail(e.target.value))}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-300 mb-1">Telefone / WhatsApp</label>
              <input
                type="text"
                value={editPhone}
                onChange={(e) => setEditPhone(maskPhone(e.target.value))}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingUser(null)} className="px-4 py-2 rounded-xl bg-zinc-800 text-xs font-bold text-zinc-200">
                Cancelar
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#D9232E] hover:bg-[#B81C26] text-xs font-bold text-white">
                Salvar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

interface FormattedAuditLog {
  title: string;
  category: string;
  details: string[];
  tone: "success" | "error" | "warning" | "info";
  filterGroup: "email" | "tenant" | "whatsapp" | "system";
}

function formatAuditLog(log: any): FormattedAuditLog {
  const action = String(log.action || "").toUpperCase();
  const resource = String(log.resource || "").toLowerCase();
  const payload = log.payload && typeof log.payload === "object" ? log.payload : {};

  if (action === "EMAIL_DISPATCHED") {
    const details: string[] = [];
    if (payload.to) details.push(`Destinatário: ${payload.to}`);
    if (payload.subject) details.push(`Assunto: "${payload.subject}"`);
    if (payload.provider) {
      const isMock = String(payload.provider).toLowerCase().includes("mock");
      details.push(`Canal: ${isMock ? "Modo Simulação (Mock)" : payload.provider}`);
    }
    return {
      title: "E-mail disparado com sucesso",
      category: "E-mail",
      details,
      tone: "success",
      filterGroup: "email",
    };
  }

  if (action === "EMAIL_FAILED") {
    const details: string[] = [];
    if (payload.to) details.push(`Destinatário: ${payload.to}`);
    if (payload.subject) details.push(`Assunto: "${payload.subject}"`);
    if (payload.error) details.push(`Motivo: ${payload.error}`);
    return {
      title: "Falha no envio de e-mail",
      category: "Erro de E-mail",
      details,
      tone: "error",
      filterGroup: "email",
    };
  }

  if (action === "TENANT_PROVISIONED") {
    const details: string[] = [];
    if (payload.tradeName || payload.trade_name) {
      details.push(`Academia: ${payload.tradeName || payload.trade_name}`);
    }
    if (payload.slug) details.push(`Endereço: /academia/${payload.slug}`);
    if (payload.plan) details.push(`Plano: ${payload.plan}`);
    return {
      title: "Nova academia ativada na plataforma",
      category: "Onboarding",
      details,
      tone: "success",
      filterGroup: "tenant",
    };
  }

  if (action === "WHATSAPP_BROADCAST_SENT") {
    const details: string[] = [];
    if (payload.totalRecipients !== undefined) {
      details.push(`Destinatários: ${payload.totalRecipients}`);
    }
    if (payload.sentCount !== undefined) {
      details.push(`Enviados: ${payload.sentCount}`);
    }
    return {
      title: "Comunicado enviado via WhatsApp",
      category: "WhatsApp",
      details,
      tone: "info",
      filterGroup: "whatsapp",
    };
  }

  if (action.includes("CHECKIN") || resource === "attendance") {
    const details: string[] = [];
    if (payload.studentName || payload.student_name) {
      details.push(`Atleta: ${payload.studentName || payload.student_name}`);
    }
    if (payload.method) details.push(`Método: ${payload.method}`);
    return {
      title: "Registro de presença no tatame",
      category: "Presença",
      details,
      tone: "info",
      filterGroup: "system",
    };
  }

  if (action.includes("PAYMENT") || action.includes("INVOICE") || resource === "invoice" || resource === "payment") {
    const details: string[] = [];
    if (payload.amount !== undefined) details.push(`Valor: ${formatBrl(Number(payload.amount))}`);
    if (payload.status) details.push(`Status: ${payload.status}`);
    return {
      title: "Movimentação financeira registrada",
      category: "Financeiro",
      details,
      tone: "success",
      filterGroup: "system",
    };
  }

  // Fallback amigável para outros eventos
  const resourceLabels: Record<string, string> = {
    email: "Serviço de E-mail",
    tenant: "Academia",
    tenants: "Academia",
    app_users: "Conta de Usuário",
    user: "Usuário",
    whatsapp: "WhatsApp",
    system: "Sistema",
  };

  const fallbackDetails = Object.entries(payload)
    .filter(([, value]) => value !== null && value !== undefined && typeof value !== "object")
    .slice(0, 3)
    .map(([key, value]) => `${key}: ${String(value)}`);

  return {
    title: log.action ? String(log.action).replace(/_/g, " ") : "Evento de auditoria",
    category: resourceLabels[resource] || resource || "Sistema",
    details: fallbackDetails,
    tone: action.includes("FAIL") || action.includes("ERROR") ? "error" : "info",
    filterGroup: "system",
  };
}

export function SuperAdminMonitoringSection() {
  const [metrics, setMetrics] = useState<any>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [logSearch, setLogSearch] = useState("");
  const [logCategory, setLogCategory] = useState<"all" | "email" | "tenant" | "whatsapp" | "system">("all");
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const fetchMonitoring = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/monitoring", { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setMetrics(data.metrics);
        setLogs(data.auditLogs || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMonitoring();
  }, [fetchMonitoring]);

  const filteredLogs = logs.filter((log) => {
    const formatted = formatAuditLog(log);
    if (logCategory !== "all" && formatted.filterGroup !== logCategory) {
      return false;
    }
    if (!logSearch.trim()) return true;
    const q = logSearch.trim().toLowerCase();
    const haystack = [
      formatted.title,
      formatted.category,
      ...formatted.details,
      log.tenant_name || "Plataforma Global",
      log.action || "",
      log.resource || "",
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });

  const toneStyles: Record<FormattedAuditLog["tone"], string> = {
    success: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
    error: "bg-red-500/10 text-red-400 border-red-500/30",
    warning: "bg-amber-500/10 text-amber-400 border-amber-500/30",
    info: "bg-sky-500/10 text-sky-400 border-sky-500/30",
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase text-zinc-400">Academias Ativas / Inativas</p>
            <Building2 className="w-4 h-4 text-zinc-500" />
          </div>
          <p className="text-2xl font-black text-white mt-2">
            {metrics?.active_tenants ?? 0}{" "}
            <span className="text-sm font-semibold text-zinc-400">/ {metrics?.inactive_tenants ?? 0} inativas</span>
          </p>
        </div>
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase text-zinc-400">Alunos Ativos na Rede</p>
            <Users className="w-4 h-4 text-emerald-400/70" />
          </div>
          <p className="text-2xl font-black text-emerald-400 mt-2">
            {metrics?.active_students ?? 0}{" "}
            <span className="text-sm font-semibold text-zinc-400">de {metrics?.total_students ?? 0}</span>
          </p>
        </div>
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase text-zinc-400">Professores Ativos</p>
            <UserCheck className="w-4 h-4 text-zinc-500" />
          </div>
          <p className="text-2xl font-black text-white mt-2">{metrics?.active_teachers ?? 0}</p>
        </div>
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase text-zinc-400">Contas de Usuários</p>
            <ShieldCheck className="w-4 h-4 text-[#FF4D58]/80" />
          </div>
          <p className="text-2xl font-black text-[#FF4D58] mt-2">{metrics?.total_users ?? 0}</p>
        </div>
      </div>

      <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#FF4D58]" />
              Auditoria de Eventos Críticos e Segurança
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Histórico legível de disparos de e-mail, ativações de academias, comunicados e ações operacionais.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchMonitoring}
            className="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-zinc-700 text-xs text-zinc-200 flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
            Atualizar
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
              placeholder="Buscar por destinatário, assunto, academia ou tipo de evento..."
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#D9232E]"
            />
          </div>
          <select
            value={logCategory}
            onChange={(e) => setLogCategory(e.target.value as any)}
            className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#D9232E]"
          >
            <option value="all">Todos os eventos ({logs.length})</option>
            <option value="email">Notificações por E-mail</option>
            <option value="tenant">Onboarding de Academias</option>
            <option value="whatsapp">Disparos de WhatsApp</option>
            <option value="system">Sistema & Segurança</option>
          </select>
        </div>

        <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
          {filteredLogs.map((log) => {
            const formatted = formatAuditLog(log);
            const isExpanded = expandedLogId === log.id;

            return (
              <div
                key={log.id}
                className="bg-zinc-950 border border-zinc-800 hover:border-zinc-700/80 rounded-xl px-4 py-3 text-xs transition-colors"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider",
                          toneStyles[formatted.tone]
                        )}
                      >
                        {formatted.category}
                      </span>
                      <p className="font-bold text-white text-sm">{formatted.title}</p>
                    </div>

                    {formatted.details.length > 0 && (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-zinc-300 pt-0.5">
                        {formatted.details.map((detail, idx) => (
                          <span key={idx} className="text-[11px] text-zinc-300">
                            {detail}
                          </span>
                        ))}
                      </div>
                    )}

                    <p className="text-zinc-400 text-[11px] pt-0.5">
                      {log.tenant_name ? (
                        <>
                          Academia: <span className="text-zinc-200 font-medium">{log.tenant_name}</span>
                        </>
                      ) : (
                        <>
                          Origem: <span className="text-zinc-200 font-medium">Plataforma Global (Sistema)</span>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span className="text-zinc-400 font-mono text-[11px]">
                      {new Date(log.created_at).toLocaleString("pt-BR")}
                    </span>
                    <button
                      type="button"
                      onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                      className="text-[11px] text-zinc-400 hover:text-white underline-offset-2 hover:underline inline-flex items-center gap-1"
                    >
                      <Info className="w-3 h-3" />
                      {isExpanded ? "Ocultar detalhes técnicos" : "Detalhes técnicos"}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-3 pt-2.5 border-t border-zinc-800/80 text-[11px] font-mono text-zinc-400 space-y-1">
                    <p>
                      <span className="text-zinc-500">Código da ação:</span> {log.action} &bull;{" "}
                      <span className="text-zinc-500">Recurso:</span> {log.resource}
                    </p>
                    {log.payload && (
                      <pre className="bg-zinc-900/90 border border-zinc-800 rounded-lg p-2.5 overflow-x-auto text-[10px] text-zinc-300">
                        {JSON.stringify(log.payload, null, 2)}
                      </pre>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          {filteredLogs.length === 0 && (
            <p className="py-8 text-center text-xs text-zinc-400">
              {loading
                ? "Carregando eventos de auditoria..."
                : "Nenhum evento de auditoria encontrado para os filtros atuais."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
