"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  Plus,
  Video,
  Edit2,
  Trash2,
  Search,
  X,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  Play,
} from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";

interface TechniquesLibrarySectionProps {
  slug: string;
  techniques: any[];
  modalities: any[];
  onRefresh: () => void;
}

const TECHNIQUE_CATEGORIES = [
  "Fundamentos",
  "Defesa Pessoal",
  "Finalizações",
  "Raspagens",
  "Passagens de Guarda",
  "Quedas (Takedowns)",
  "Defesas & Escapes",
  "Transições",
  "Golpes",
  "Chutes",
  "Clinch",
];

function extractYouTubeEmbedUrl(url?: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.hostname.includes("youtube.com")) {
      if (parsed.pathname.startsWith("/shorts/")) {
        const id = parsed.pathname.split("/shorts/")[1]?.split("/")[0];
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
      const v = parsed.searchParams.get("v");
      return v ? `https://www.youtube.com/embed/${v}` : null;
    }
    if (parsed.hostname === "youtu.be") {
      const id = parsed.pathname.replace("/", "").split("/")[0];
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

export function TechniquesLibrarySection({
  slug,
  techniques,
  modalities,
  onRefresh,
}: TechniquesLibrarySectionProps) {
  const [search, setSearch] = useState("");
  const [modalityFilter, setModalityFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTech, setEditingTech] = useState<any | null>(null);
  const [videoModalTech, setVideoModalTech] = useState<any | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [form, setForm] = useState({
    title: "",
    category: "Finalizações",
    curriculumFamily: "Ataques & Finalizações",
    difficultyLevel: "Iniciante",
    modalityId: modalities[0]?.id || "",
    recommendedRankId: "",
    description: "",
    videoUrl: "",
  });

  const selectedModality = useMemo(
    () => modalities.find((m) => m.id === (form.modalityId || modalities[0]?.id)),
    [modalities, form.modalityId]
  );

  const availableRanks = selectedModality?.ranks_config || [];

  const filteredTechniques = useMemo(() => {
    return techniques.filter((t) => {
      if (modalityFilter !== "all" && t.modality_id !== modalityFilter && t.modalities?.id !== modalityFilter) {
        return false;
      }
      if (categoryFilter !== "all" && t.category !== categoryFilter) {
        return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          t.title?.toLowerCase().includes(q) ||
          t.description?.toLowerCase().includes(q) ||
          t.category?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [techniques, modalityFilter, categoryFilter, search]);

  const openCreateModal = () => {
    setEditingTech(null);
    setForm({
      title: "",
      category: "Finalizações",
      curriculumFamily: "Fundamentos",
      difficultyLevel: "Iniciante",
      modalityId: modalities[0]?.id || "",
      recommendedRankId: "",
      description: "",
      videoUrl: "",
    });
    setIsModalOpen(true);
  };

  const openEditModal = (tech: any) => {
    setEditingTech(tech);
    setForm({
      title: tech.title || "",
      category: tech.category || "Fundamentos",
      curriculumFamily: tech.curriculum_family || tech.category || "Fundamentos",
      difficultyLevel: tech.difficulty_level || "Iniciante",
      modalityId: tech.modality_id || tech.modalities?.id || modalities[0]?.id || "",
      recommendedRankId: tech.recommended_rank_id || tech.ranks_config?.id || "",
      description: tech.description || "",
      videoUrl: tech.video_url || "",
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);
    try {
      const payload = {
        ...form,
        modalityId: form.modalityId || modalities[0]?.id,
        recommendedRankId: form.recommendedRankId || null,
      };
      const url = editingTech
        ? `/api/tenants/${slug}/techniques/${editingTech.id}`
        : `/api/tenants/${slug}/techniques`;
      const method = editingTech ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Erro ao salvar técnica.");
      }

      setFeedback({
        type: "success",
        text: editingTech ? "Técnica atualizada com sucesso!" : "Técnica adicionada à biblioteca com sucesso!",
      });
      setIsModalOpen(false);
      onRefresh();
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (tech: any) => {
    if (!confirm(`Deseja remover a técnica "${tech.title}" da biblioteca?`)) return;
    setFeedback(null);
    try {
      const res = await fetch(`/api/tenants/${slug}/techniques/${tech.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao excluir técnica.");
      setFeedback({ type: "success", text: "Técnica removida com sucesso." });
      onRefresh();
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <AppHeader
        icon={<BookOpen className="w-6 h-6 text-[#FF4D58]" />}
        title="Biblioteca Técnica & Currículo"
        description="Repositório pedagógico de golpes, posições fundamentais e vídeos demonstrativos integrados."
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2.5 rounded-xl font-black text-xs bg-[#D9232E] hover:bg-[#B51A24] text-[#F4F4F1] shadow-md flex items-center space-x-2 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Técnica</span>
          </button>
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

      {/* Filtros */}
      <div className="p-4 rounded-2xl bg-[#25272D] border border-[#3C4049] grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="md:col-span-2 relative">
          <Search className="w-4 h-4 text-[#979BA6] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar técnica por título ou descrição..."
            className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl pl-10 pr-4 py-2.5 text-xs text-[#F4F4F1] placeholder:text-[#979BA6] focus:outline-none focus:border-[#D9232E]"
          />
        </div>

        <select
          value={modalityFilter}
          onChange={(e) => setModalityFilter(e.target.value)}
          aria-label="Filtrar por modalidade"
          className="bg-[#1F2126] border border-[#3C4049] rounded-xl px-3.5 py-2.5 text-xs text-[#F4F4F1] focus:outline-none focus:border-[#D9232E]"
        >
          <option value="all">Todas as Modalidades</option>
          {modalities.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filtrar por categoria"
          className="bg-[#1F2126] border border-[#3C4049] rounded-xl px-3.5 py-2.5 text-xs text-[#F4F4F1] focus:outline-none focus:border-[#D9232E]"
        >
          <option value="all">Todas as Categorias</option>
          {TECHNIQUE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Grid de Técnicas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTechniques.length === 0 ? (
          <div className="col-span-3 p-12 rounded-2xl bg-[#25272D] border border-[#3C4049] text-center text-xs text-[#C4C6CC]">
            Nenhuma técnica encontrada para os filtros selecionados.
          </div>
        ) : (
          filteredTechniques.map((tech) => {
            const embedUrl = extractYouTubeEmbedUrl(tech.video_url);
            return (
              <div
                key={tech.id}
                className="p-6 rounded-2xl bg-[#25272D] border border-[#3C4049] flex flex-col justify-between hover:border-[#525763] transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded bg-[#1F2126] text-[#FF4D58] border border-[#D9232E]/40">
                      {tech.category} {tech.modalities?.name ? `• ${tech.modalities.name}` : ""}
                    </span>
                    <div className="flex items-center space-x-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(tech)}
                        className="p-1.5 rounded-lg bg-[#1F2126] hover:bg-[#2F3239] text-[#C4C6CC] hover:text-white border border-[#3C4049] cursor-pointer"
                        title="Editar técnica"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(tech)}
                        className="p-1.5 rounded-lg bg-red-950/40 hover:bg-red-900/60 text-red-300 border border-red-700/40 cursor-pointer"
                        title="Remover técnica"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <h4 className="font-bold text-base text-[#F4F4F1] mt-3">{tech.title}</h4>

                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {tech.difficulty_level && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-[#1F2126] text-[#C4C6CC] border border-[#3C4049]">
                        {tech.difficulty_level}
                      </span>
                    )}
                    {tech.ranks_config?.rank_name && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-[#1F2126] text-[#C4C6CC] border border-[#3C4049]">
                        {tech.ranks_config.rank_name}
                      </span>
                    )}
                  </div>

                  {tech.description && (
                    <p className="text-xs text-[#C4C6CC] mt-3 line-clamp-3 leading-relaxed">
                      {tech.description}
                    </p>
                  )}
                </div>

                {tech.video_url && (
                  <div className="mt-4 pt-4 border-t border-[#3C4049] flex items-center justify-between gap-2">
                    {embedUrl ? (
                      <button
                        type="button"
                        onClick={() => setVideoModalTech(tech)}
                        className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-[#D9232E] hover:bg-[#B51A24] text-[#F4F4F1] text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Assistir Vídeo</span>
                      </button>
                    ) : (
                      <a
                        href={tech.video_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center space-x-1.5 text-xs text-[#FF4D58] hover:underline font-semibold"
                      >
                        <Video className="w-4 h-4" />
                        <span>Abrir Vídeo</span>
                      </a>
                    )}
                    <a
                      href={tech.video_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] text-[#C4C6CC] hover:text-white inline-flex items-center space-x-1"
                      title="Abrir no YouTube / origem"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* MODAL CRIAR / EDITAR TÉCNICA */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-lg w-full p-5 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-black text-[#F4F4F1]">
                {editingTech ? "Editar Técnica" : "Adicionar Técnica ao Currículo"}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-[#C4C6CC] hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">Título da Técnica *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Armlock da Guarda Fechada"
                  className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] placeholder:text-[#979BA6] focus:outline-none focus:border-[#D9232E]"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">Modalidade *</label>
                  <select
                    required
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] focus:outline-none focus:border-[#D9232E]"
                    value={form.modalityId}
                    onChange={(e) => setForm({ ...form, modalityId: e.target.value, recommendedRankId: "" })}
                  >
                    {modalities.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">Categoria *</label>
                  <select
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] focus:outline-none focus:border-[#D9232E]"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    {TECHNIQUE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">Nível de Dificuldade</label>
                  <select
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] focus:outline-none focus:border-[#D9232E]"
                    value={form.difficultyLevel}
                    onChange={(e) => setForm({ ...form, difficultyLevel: e.target.value })}
                  >
                    <option value="Iniciante">Iniciante</option>
                    <option value="Intermediário">Intermediário</option>
                    <option value="Avançado">Avançado</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">Faixa Recomendada</label>
                  <select
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] focus:outline-none focus:border-[#D9232E]"
                    value={form.recommendedRankId}
                    onChange={(e) => setForm({ ...form, recommendedRankId: e.target.value })}
                  >
                    <option value="">Todas as faixas (Geral)</option>
                    {availableRanks.map((r: any) => (
                      <option key={r.id} value={r.id}>
                        {r.rank_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">
                  URL do Vídeo Demonstrativo (YouTube/Vimeo)
                </label>
                <input
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] placeholder:text-[#979BA6] focus:outline-none focus:border-[#D9232E]"
                  value={form.videoUrl}
                  onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">Instruções & Detalhes Técnicos</label>
                <textarea
                  rows={3}
                  placeholder="Passo a passo, pegadas e detalhes fundamentais da posição..."
                  className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] placeholder:text-[#979BA6] focus:outline-none focus:border-[#D9232E]"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <div className="flex justify-end space-x-3 pt-6 border-t border-[#3C4049]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold text-[#C4C6CC] hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 rounded-xl bg-[#D9232E] hover:bg-[#B51A24] text-[#F4F4F1] font-black text-xs shadow-lg disabled:opacity-50 cursor-pointer"
                >
                  {isSaving ? "Salvando..." : editingTech ? "Salvar Alterações" : "Salvar Técnica"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL PLAYER DE VÍDEO YOUTUBE */}
      {videoModalTech && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-3xl w-full p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-[#F4F4F1]">{videoModalTech.title}</h3>
                <p className="text-xs text-[#C4C6CC]">
                  {videoModalTech.category} {videoModalTech.modalities?.name ? `• ${videoModalTech.modalities.name}` : ""}
                </p>
              </div>
              <button
                onClick={() => setVideoModalTech(null)}
                className="p-2 rounded-xl bg-[#1F2126] hover:bg-[#2F3239] text-[#C4C6CC] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black border border-[#3C4049]">
              <iframe
                src={extractYouTubeEmbedUrl(videoModalTech.video_url) || ""}
                title={videoModalTech.title}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>

            {videoModalTech.description && (
              <p className="text-xs text-[#C4C6CC] leading-relaxed">{videoModalTech.description}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
