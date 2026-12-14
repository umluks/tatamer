"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Users,
  Search,
  Plus,
  Edit2,
  Trash2,
  Power,
  Eye,
  Upload,
  AlertCircle,
  CheckCircle2,
  X,
  RefreshCw,
  Mail,
  Phone,
} from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { maskCpf, maskEmail, maskPhone } from "@/lib/masks";

interface PersonRecord {
  id: string;
  fullName: string;
  email: string;
  cpf: string | null;
  phone: string | null;
  status: string;
  avatarUrl: string | null;
  roles: string[];
  studentId: string | null;
  teacherId: string | null;
  guardianId: string | null;
  birthDate: string | null;
  biography: string | null;
  federationRegistry: string | null;
  dependencies: {
    classes: number;
    invoices: number;
    attendances: number;
  };
  createdAt: string;
}

interface PeopleManagementSectionProps {
  slug: string;
  canManageAdminsAndStaff: boolean;
  onChanged?: () => void;
}

const ROLE_LABELS: Record<string, string> = {
  tenant_admin: "Administrador",
  teacher: "Professor",
  student: "Aluno",
  guardian: "Responsável",
  super_admin: "Super Admin",
};

function isMinorBirthDate(dateStr: string): boolean {
  if (!dateStr) return false;
  const birth = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(birth.getTime())) return false;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  if (
    now.getMonth() < birth.getMonth() ||
    (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate())
  ) {
    age -= 1;
  }
  return age < 18;
}

export function PeopleManagementSection({
  slug,
  canManageAdminsAndStaff,
  onChanged,
}: PeopleManagementSectionProps) {
  const [people, setPeople] = useState<PersonRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [viewingPerson, setViewingPerson] = useState<PersonRecord | null>(null);
  const [editingPerson, setEditingPerson] = useState<PersonRecord | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [pendingCreatePhotoFile, setPendingCreatePhotoFile] = useState<File | null>(null);
  const [pendingCreatePhotoPreview, setPendingCreatePhotoPreview] = useState<string>("");

  const [createForm, setCreateForm] = useState({
    fullName: "",
    email: "",
    cpf: "",
    phone: "",
    role: "teacher",
    password: "",
    birthDate: "",
    guardianName: "",
    guardianPhone: "",
    biography: "",
    federationRegistry: "",
  });

  const [editForm, setEditForm] = useState({
    fullName: "",
    email: "",
    cpf: "",
    phone: "",
    status: "active",
    password: "",
    biography: "",
    federationRegistry: "",
    avatarUrl: "",
  });

  const fetchPeople = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (roleFilter !== "all") params.set("role", roleFilter);
      if (statusFilter !== "all") params.set("status", statusFilter);

      const res = await fetch(`/api/tenants/${slug}/people?${params.toString()}`);
      const json = await res.json();
      if (res.ok && json.success) {
        setPeople(json.people || []);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [slug, search, roleFilter, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPeople();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchPeople]);

  const openEditModal = (person: PersonRecord) => {
    setEditingPerson(person);
    setEditForm({
      fullName: person.fullName || "",
      email: person.email || "",
      cpf: person.cpf ? maskCpf(person.cpf) : "",
      phone: person.phone ? maskPhone(person.phone) : "",
      status: person.status || "active",
      password: "",
      biography: person.biography || "",
      federationRegistry: person.federationRegistry || "",
      avatarUrl: person.avatarUrl || "",
    });
  };

  const handleCreatePerson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      createForm.role === "student" &&
      isMinorBirthDate(createForm.birthDate) &&
      (!createForm.guardianName.trim() || !createForm.guardianPhone.trim())
    ) {
      setFeedback({
        type: "error",
        text: "Para aluno menor de idade, informe obrigatoriamente o nome e o telefone de contato do responsável.",
      });
      return;
    }

    setIsSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/tenants/${slug}/people`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(createForm),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Erro ao cadastrar pessoa.");
      }

      if (pendingCreatePhotoFile && json.userId) {
        const fd = new FormData();
        fd.append("file", pendingCreatePhotoFile);
        fd.append("ownerType", "user_avatar");
        fd.append("ownerId", json.userId);
        await fetch(`/api/tenants/${slug}/upload`, { method: "POST", body: fd });
      }

      setFeedback({ type: "success", text: json.message || "Pessoa cadastrada com sucesso!" });
      setIsCreateModalOpen(false);
      setPendingCreatePhotoFile(null);
      setPendingCreatePhotoPreview("");
      setCreateForm({
        fullName: "",
        email: "",
        cpf: "",
        phone: "",
        role: "teacher",
        password: "",
        birthDate: "",
        guardianName: "",
        guardianPhone: "",
        biography: "",
        federationRegistry: "",
      });
      fetchPeople();
      onChanged?.();
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPerson) return;
    setIsSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/tenants/${slug}/people/${editingPerson.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Erro ao atualizar cadastro.");
      }
      setFeedback({ type: "success", text: json.message || "Cadastro atualizado com sucesso." });
      setEditingPerson(null);
      fetchPeople();
      onChanged?.();
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleStatus = async (person: PersonRecord) => {
    const nextStatus = person.status === "active" ? "inactive" : "active";
    try {
      const res = await fetch(`/api/tenants/${slug}/people/${person.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Falha ao alterar status.");
      setFeedback({
        type: "success",
        text: `${person.fullName} foi ${nextStatus === "active" ? "ativado(a)" : "inativado(a)"} com sucesso.`,
      });
      fetchPeople();
      onChanged?.();
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message });
    }
  };

  const handleDeletePerson = async (person: PersonRecord) => {
    const hasHistory =
      person.dependencies.classes > 0 ||
      person.dependencies.invoices > 0 ||
      person.dependencies.attendances > 0;

    const msg = hasHistory
      ? `${person.fullName} possui vínculos históricos (turmas, presenças ou cobranças). O sistema fará a INATIVAÇÃO LÓGICA para preservar a integridade dos registros. Deseja continuar?`
      : `Deseja excluir permanentemente o cadastro de ${person.fullName}?`;

    if (!confirm(msg)) return;

    try {
      const res = await fetch(`/api/tenants/${slug}/people/${person.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Não foi possível excluir.");
      setFeedback({ type: "success", text: json.message });
      fetchPeople();
      onChanged?.();
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message });
    }
  };

  const handleUploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>, userId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp", "image/svg+xml"].includes(file.type)) {
      setFeedback({ type: "error", text: "Formato inválido. Utilize PNG, JPEG, WebP ou SVG." });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setFeedback({ type: "error", text: "A foto de perfil deve ter no máximo 2MB." });
      return;
    }

    setIsUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("ownerType", "user_avatar");
      fd.append("ownerId", userId);
      const res = await fetch(`/api/tenants/${slug}/upload`, { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Falha no upload.");

      setEditForm((prev) => ({ ...prev, avatarUrl: json.url }));
      setFeedback({ type: "success", text: "Foto de perfil atualizada com sucesso!" });
      fetchPeople();
      onChanged?.();
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setIsUploadingPhoto(false);
      e.target.value = "";
    }
  };

  const handleRemoveAvatar = async (userId: string) => {
    setIsUploadingPhoto(true);
    try {
      const res = await fetch(`/api/tenants/${slug}/upload?ownerType=user_avatar&ownerId=${userId}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao remover foto.");
      setEditForm((prev) => ({ ...prev, avatarUrl: "" }));
      setFeedback({ type: "success", text: "Foto de perfil removida." });
      fetchPeople();
      onChanged?.();
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  return (
    <div className="space-y-6">
      <AppHeader
        icon={<Users className="w-6 h-6 text-[#FF4D58]" />}
        title="Cadastro Centralizado de Pessoas"
        description="Gerencie administradores, professores, alunos e responsáveis em um único diretório sem cadastros duplicados."
        actions={
          canManageAdminsAndStaff ? (
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="px-4 py-2.5 rounded-xl font-black text-xs bg-[#D9232E] hover:bg-[#B51A24] text-[#F4F4F1] shadow-md flex items-center space-x-2 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nova Pessoa</span>
            </button>
          ) : undefined
        }
      />

      {feedback && (
        <div
          role="status"
          className={`p-4 rounded-xl border text-xs flex items-center justify-between gap-3 ${
            feedback.type === "success"
              ? "bg-emerald-950/50 border-emerald-500/40 text-emerald-200"
              : "bg-red-950/50 border-red-500/40 text-red-200"
          }`}
        >
          <span className="flex items-center space-x-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </span>
          <button onClick={() => setFeedback(null)} aria-label="Fechar aviso" className="text-[#C4C6CC] hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Barra de Pesquisa e Filtros */}
      <div className="p-4 rounded-2xl bg-[#25272D] border border-[#3C4049] grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="md:col-span-2 relative">
          <Search className="w-4 h-4 text-[#979BA6] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome, e-mail ou CPF..."
            className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl pl-10 pr-4 py-2.5 text-xs text-[#F4F4F1] placeholder:text-[#979BA6] focus:outline-none focus:border-[#D9232E]"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          aria-label="Filtrar por perfil"
          className="bg-[#1F2126] border border-[#3C4049] rounded-xl px-3.5 py-2.5 text-xs text-[#F4F4F1] focus:outline-none focus:border-[#D9232E]"
        >
          <option value="all">Todos os Perfis</option>
          <option value="tenant_admin">Administradores</option>
          <option value="teacher">Professores</option>
          <option value="student">Alunos</option>
          <option value="guardian">Responsáveis</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filtrar por status"
          className="bg-[#1F2126] border border-[#3C4049] rounded-xl px-3.5 py-2.5 text-xs text-[#F4F4F1] focus:outline-none focus:border-[#D9232E]"
        >
          <option value="all">Todos os Status</option>
          <option value="active">Ativos</option>
          <option value="inactive">Inativos</option>
          <option value="pending">Pendentes</option>
        </select>
      </div>

      {/* Lista de Pessoas */}
      <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-[#C4C6CC] text-xs flex items-center justify-center space-x-2">
            <RefreshCw className="w-4 h-4 animate-spin text-[#FF4D58]" />
            <span>Carregando diretório de pessoas...</span>
          </div>
        ) : people.length === 0 ? (
          <div className="p-12 text-center text-[#C4C6CC] text-xs">
            Nenhuma pessoa encontrada para os filtros aplicados.
          </div>
        ) : (
          <div className="divide-y divide-[#3C4049]">
            {people.map((person) => (
              <div
                key={person.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#2F3239]/40 transition-colors"
              >
                <div className="flex items-start space-x-4">
                  {person.avatarUrl ? (
                    <img
                      src={person.avatarUrl}
                      alt={person.fullName}
                      className="w-12 h-12 rounded-2xl object-cover border border-[#3C4049] shrink-0 bg-[#18191C]"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-2xl bg-[#1F2126] border border-[#3C4049] flex items-center justify-center font-black text-xs text-[#F4F4F1] shrink-0">
                      {person.fullName?.substring(0, 2).toUpperCase() || "US"}
                    </div>
                  )}

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-bold text-sm text-[#F4F4F1]">{person.fullName}</h4>

                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase inline-flex items-center space-x-1 border ${
                          person.status === "active"
                            ? "bg-emerald-950/80 text-emerald-300 border-emerald-700"
                            : person.status === "pending"
                            ? "bg-amber-950/80 text-amber-300 border-amber-700"
                            : "bg-zinc-800 text-[#C4C6CC] border-zinc-600"
                        }`}
                      >
                        {person.status === "active" ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <AlertCircle className="w-3 h-3" />
                        )}
                        <span>
                          {person.status === "active"
                            ? "Ativo"
                            : person.status === "pending"
                            ? "Pendente"
                            : "Inativo"}
                        </span>
                      </span>

                      {person.roles.map((r) => (
                        <span
                          key={r}
                          className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#1F2126] text-[#C4C6CC] border border-[#3C4049]"
                        >
                          {ROLE_LABELS[r] || r}
                        </span>
                      ))}
                    </div>

                    <p className="text-xs text-[#C4C6CC]">
                      {person.email}
                      {person.phone ? ` • ${maskPhone(person.phone)}` : ""}
                      {person.cpf ? ` • CPF: ${maskCpf(person.cpf)}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-end lg:self-center">
                  <button
                    type="button"
                    onClick={() => setViewingPerson(person)}
                    className="p-2 rounded-xl bg-[#1F2126] hover:bg-[#2F3239] border border-[#3C4049] text-[#C4C6CC] hover:text-[#F4F4F1] transition-colors cursor-pointer"
                    title="Visualizar detalhes"
                  >
                    <Eye className="w-4 h-4" />
                  </button>

                  {canManageAdminsAndStaff && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditModal(person)}
                        className="px-3 py-2 rounded-xl bg-[#1F2126] hover:bg-[#2F3239] border border-[#3C4049] text-[#F4F4F1] text-xs font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer"
                        title="Editar pessoa e foto de perfil"
                      >
                        <Edit2 className="w-3.5 h-3.5 text-[#FF4D58]" />
                        <span>Editar</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleStatus(person)}
                        className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                          person.status === "active"
                            ? "bg-amber-950/50 border-amber-700/60 text-amber-300 hover:bg-amber-900/60"
                            : "bg-emerald-950/50 border-emerald-700/60 text-emerald-300 hover:bg-emerald-900/60"
                        }`}
                        title={person.status === "active" ? "Inativar conta" : "Ativar conta"}
                      >
                        <Power className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeletePerson(person)}
                        className="p-2 rounded-xl bg-red-950/50 hover:bg-red-900/60 border border-red-700/50 text-red-300 transition-colors cursor-pointer"
                        title="Excluir ou inativar com segurança"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL VISUALIZAR PESSOA */}
      {viewingPerson && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#3C4049]">
              <h3 className="text-lg font-black text-[#F4F4F1]">Ficha Cadastral</h3>
              <button onClick={() => setViewingPerson(null)} className="text-[#C4C6CC] hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center space-x-4">
              {viewingPerson.avatarUrl ? (
                <img
                  src={viewingPerson.avatarUrl}
                  alt={viewingPerson.fullName}
                  className="w-16 h-16 rounded-2xl object-cover border border-[#3C4049]"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-[#1F2126] border border-[#3C4049] flex items-center justify-center font-black text-lg text-[#F4F4F1]">
                  {viewingPerson.fullName?.substring(0, 2).toUpperCase()}
                </div>
              )}
              <div>
                <h4 className="text-base font-black text-[#F4F4F1]">{viewingPerson.fullName}</h4>
                <p className="text-xs text-[#C4C6CC]">
                  Perfis: {viewingPerson.roles.map((r) => ROLE_LABELS[r] || r).join(", ")}
                </p>
              </div>
            </div>

            <div className="bg-[#1F2126] border border-[#3C4049] rounded-2xl p-4 space-y-2 text-xs text-[#C4C6CC]">
              <p className="flex items-center space-x-2">
                <Mail className="w-3.5 h-3.5 text-[#FF4D58]" />
                <span>{viewingPerson.email}</span>
              </p>
              <p className="flex items-center space-x-2">
                <Phone className="w-3.5 h-3.5 text-[#FF4D58]" />
                <span>{viewingPerson.phone ? maskPhone(viewingPerson.phone) : "Não informado"}</span>
              </p>
              <p>
                <strong>CPF:</strong> {viewingPerson.cpf ? maskCpf(viewingPerson.cpf) : "Não informado"}
              </p>
              {viewingPerson.federationRegistry && (
                <p>
                  <strong>Registro Federação:</strong> {viewingPerson.federationRegistry}
                </p>
              )}
              <p className="pt-2 border-t border-[#3C4049] text-[11px] text-[#979BA6]">
                Vínculos: {viewingPerson.dependencies.classes} turma(s) • {viewingPerson.dependencies.attendances} presença(s) • {viewingPerson.dependencies.invoices} cobrança(s)
              </p>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CRIAR PESSOA */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#3C4049] mb-4">
              <h3 className="text-lg font-black text-[#F4F4F1]">Cadastrar Nova Pessoa</h3>
              <button onClick={() => setIsCreateModalOpen(false)} className="text-[#C4C6CC] hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePerson} className="space-y-4">
              {/* Upload opcional de Foto de Perfil já no Cadastro */}
              <div className="flex items-center space-x-4 p-3.5 rounded-2xl bg-[#1F2126] border border-[#3C4049]">
                {pendingCreatePhotoPreview ? (
                  <img
                    src={pendingCreatePhotoPreview}
                    alt="Pré-visualização"
                    className="w-14 h-14 rounded-2xl object-cover border border-[#3C4049] shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-[#25272D] border border-[#3C4049] flex items-center justify-center font-black text-xs text-[#C4C6CC] shrink-0">
                    {createForm.fullName?.substring(0, 2).toUpperCase() || "FT"}
                  </div>
                )}
                <div className="flex-1 space-y-1">
                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-[#25272D] hover:bg-[#2F3239] border border-[#3C4049] text-xs font-semibold text-[#F4F4F1] cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-[#FF4D58]" />
                      <span>{pendingCreatePhotoPreview ? "Trocar Foto" : "Selecionar Foto"}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          if (f.size > 2 * 1024 * 1024) {
                            setFeedback({ type: "error", text: "A foto deve ter no máximo 2MB." });
                            return;
                          }
                          setPendingCreatePhotoFile(f);
                          setPendingCreatePhotoPreview(URL.createObjectURL(f));
                        }}
                      />
                    </label>
                    {pendingCreatePhotoPreview && (
                      <button
                        type="button"
                        onClick={() => {
                          setPendingCreatePhotoFile(null);
                          setPendingCreatePhotoPreview("");
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-red-950/50 border border-red-600/40 text-xs font-semibold text-red-200 cursor-pointer"
                      >
                        Remover
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] text-[#979BA6]">Foto de perfil para administrador, professor ou aluno (até 2MB).</p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">Perfil de Acesso *</label>
                <select
                  value={createForm.role}
                  onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })}
                  className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] focus:outline-none focus:border-[#D9232E]"
                >
                  <option value="teacher">Professor / Instrutor</option>
                  <option value="tenant_admin">Administrador da Academia</option>
                  <option value="student">Aluno</option>
                  <option value="guardian">Responsável Legal</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">Nome Completo *</label>
                <input
                  type="text"
                  required
                  value={createForm.fullName}
                  onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })}
                  className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] focus:outline-none focus:border-[#D9232E]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">E-mail *</label>
                  <input
                    type="email"
                    required
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: maskEmail(e.target.value) })}
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] focus:outline-none focus:border-[#D9232E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">Telefone / WhatsApp</label>
                  <input
                    type="tel"
                    maxLength={15}
                    value={createForm.phone}
                    onChange={(e) => setCreateForm({ ...createForm, phone: maskPhone(e.target.value) })}
                    placeholder="(00) 00000-0000"
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] placeholder:text-[#979BA6] focus:outline-none focus:border-[#D9232E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">CPF</label>
                  <input
                    type="text"
                    maxLength={14}
                    value={createForm.cpf}
                    onChange={(e) => setCreateForm({ ...createForm, cpf: maskCpf(e.target.value) })}
                    placeholder="000.000.000-00"
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] placeholder:text-[#979BA6] font-mono focus:outline-none focus:border-[#D9232E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">Senha Inicial</label>
                  <PasswordInput
                    value={createForm.password}
                    onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                    placeholder="Padrão: Tatame@2026"
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] placeholder:text-[#979BA6] focus:outline-none focus:border-[#D9232E]"
                  />
                </div>
              </div>

              {createForm.role === "student" && (
                <div className="space-y-3 pt-2 border-t border-[#3C4049]">
                  <div>
                    <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">Data de Nascimento *</label>
                    <input
                      type="date"
                      required={createForm.role === "student"}
                      value={createForm.birthDate}
                      onChange={(e) => setCreateForm({ ...createForm, birthDate: e.target.value })}
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] focus:outline-none focus:border-[#D9232E]"
                    />
                  </div>
                  {isMinorBirthDate(createForm.birthDate) && (
                    <div className="p-3.5 rounded-2xl bg-amber-950/30 border border-amber-500/40 space-y-3">
                      <p className="text-[11px] font-bold text-amber-300">
                        Aluno menor de 18 anos — Preencha os dados obrigatórios do responsável:
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#C4C6CC] mb-1">Nome do Responsável *</label>
                          <input
                            type="text"
                            required
                            value={createForm.guardianName}
                            onChange={(e) => setCreateForm({ ...createForm, guardianName: e.target.value })}
                            placeholder="Nome completo do responsável"
                            className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-3 py-2 text-xs text-[#F4F4F1]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#C4C6CC] mb-1">Telefone do Responsável *</label>
                          <input
                            type="tel"
                            required
                            maxLength={15}
                            value={createForm.guardianPhone}
                            onChange={(e) => setCreateForm({ ...createForm, guardianPhone: maskPhone(e.target.value) })}
                            placeholder="(00) 00000-0000"
                            className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-3 py-2 text-xs text-[#F4F4F1]"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {createForm.role === "teacher" && (
                <div className="space-y-3 pt-2 border-t border-[#3C4049]">
                  <div>
                    <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">Registro na Federação</label>
                    <input
                      type="text"
                      value={createForm.federationRegistry}
                      onChange={(e) => setCreateForm({ ...createForm, federationRegistry: e.target.value })}
                      placeholder="Ex: CBJJ #12458"
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">Biografia Docente</label>
                    <textarea
                      rows={2}
                      value={createForm.biography}
                      onChange={(e) => setCreateForm({ ...createForm, biography: e.target.value })}
                      placeholder="Resumo da trajetória nas artes marciais..."
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1]"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end space-x-3 pt-4 border-t border-[#3C4049]">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#C4C6CC] hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2.5 rounded-xl bg-[#D9232E] hover:bg-[#B51A24] text-[#F4F4F1] text-xs font-black disabled:opacity-50 cursor-pointer"
                >
                  {isSaving ? "Salvando..." : "Salvar Cadastro"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL EDITAR PESSOA + UPLOAD DE FOTO */}
      {editingPerson && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#3C4049] mb-4">
              <h3 className="text-lg font-black text-[#F4F4F1]">Editar Cadastro</h3>
              <button onClick={() => setEditingPerson(null)} className="text-[#C4C6CC] hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              {/* Foto de Perfil */}
              <div className="flex items-center space-x-4 p-4 rounded-2xl bg-[#1F2126] border border-[#3C4049]">
                {editForm.avatarUrl ? (
                  <img
                    src={editForm.avatarUrl}
                    alt={editForm.fullName}
                    className="w-16 h-16 rounded-2xl object-cover border border-[#3C4049] shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-[#25272D] border border-[#3C4049] flex items-center justify-center font-black text-[#F4F4F1] shrink-0">
                    {editForm.fullName?.substring(0, 2).toUpperCase() || "US"}
                  </div>
                )}
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-[#25272D] hover:bg-[#2F3239] border border-[#3C4049] text-xs font-semibold text-[#F4F4F1] cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-[#FF4D58]" />
                      <span>{isUploadingPhoto ? "Enviando..." : editForm.avatarUrl ? "Alterar Foto" : "Enviar Foto"}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        className="hidden"
                        disabled={isUploadingPhoto}
                        onChange={(e) => handleUploadAvatar(e, editingPerson.id)}
                      />
                    </label>
                    {editForm.avatarUrl && (
                      <button
                        type="button"
                        disabled={isUploadingPhoto}
                        onClick={() => handleRemoveAvatar(editingPerson.id)}
                        className="px-3 py-1.5 rounded-xl bg-red-950/50 hover:bg-red-900/60 border border-red-600/40 text-xs font-semibold text-red-200 cursor-pointer"
                      >
                        Remover Foto
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-[#979BA6]">PNG, JPG, WebP ou SVG até 2MB.</p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">Nome Completo *</label>
                <input
                  type="text"
                  required
                  value={editForm.fullName}
                  onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                  className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] focus:outline-none focus:border-[#D9232E]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">E-mail *</label>
                  <input
                    type="email"
                    required
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: maskEmail(e.target.value) })}
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] focus:outline-none focus:border-[#D9232E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">Telefone</label>
                  <input
                    type="tel"
                    maxLength={15}
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: maskPhone(e.target.value) })}
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] focus:outline-none focus:border-[#D9232E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">CPF</label>
                  <input
                    type="text"
                    maxLength={14}
                    value={editForm.cpf}
                    onChange={(e) => setEditForm({ ...editForm, cpf: maskCpf(e.target.value) })}
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] font-mono focus:outline-none focus:border-[#D9232E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">Status</label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] focus:outline-none focus:border-[#D9232E]"
                  >
                    <option value="active">Ativo</option>
                    <option value="inactive">Inativo</option>
                  </select>
                </div>
              </div>

              {editingPerson.roles.includes("teacher") && (
                <div className="space-y-3 pt-2 border-t border-[#3C4049]">
                  <div>
                    <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">Registro na Federação</label>
                    <input
                      type="text"
                      value={editForm.federationRegistry}
                      onChange={(e) => setEditForm({ ...editForm, federationRegistry: e.target.value })}
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] focus:outline-none focus:border-[#D9232E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">Biografia Docente</label>
                    <textarea
                      rows={2}
                      value={editForm.biography}
                      onChange={(e) => setEditForm({ ...editForm, biography: e.target.value })}
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] focus:outline-none focus:border-[#D9232E]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">Nova Senha (opcional)</label>
                <PasswordInput
                  value={editForm.password}
                  onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                  placeholder="Deixe em branco para manter a senha atual"
                  className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] placeholder:text-[#979BA6] focus:outline-none focus:border-[#D9232E]"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-[#3C4049]">
                <button
                  type="button"
                  onClick={() => setEditingPerson(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#C4C6CC] hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2.5 rounded-xl bg-[#D9232E] hover:bg-[#B51A24] text-[#F4F4F1] text-xs font-black disabled:opacity-50 cursor-pointer"
                >
                  {isSaving ? "Salvando..." : "Salvar Alterações"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
