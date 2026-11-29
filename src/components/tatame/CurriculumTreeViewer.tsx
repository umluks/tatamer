"use client";

import React, { useState, useEffect } from "react";
import { BookOpen, Layers, Award, ChevronDown, ChevronRight, Video, Sparkles, Filter, Plus } from "lucide-react";

interface CurriculumTreeViewerProps {
  slug: string;
  modalities: any[];
  canEdit?: boolean;
  onAddTechnique?: (rankId?: string, family?: string) => void;
}

export function CurriculumTreeViewer({ slug, modalities, canEdit = false, onAddTechnique }: CurriculumTreeViewerProps) {
  const [selectedModalityId, setSelectedModalityId] = useState<string>("");
  const [tree, setTree] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedBelts, setExpandedBelts] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (modalities && modalities.length > 0 && !selectedModalityId) {
      setSelectedModalityId(modalities[0].id);
    }
  }, [modalities, selectedModalityId]);

  useEffect(() => {
    if (!selectedModalityId) return;

    let isMounted = true;
    setIsLoading(true);

    fetch(`/api/tenants/${slug}/techniques/curriculum?modalityId=${selectedModalityId}`)
      .then((res) => res.json())
      .then((data) => {
        if (isMounted && data.success) {
          setTree(data.tree || []);
          // Expande todos por padrão
          const initialExpanded: Record<string, boolean> = {};
          (data.tree || []).forEach((belt: any, idx: number) => {
            initialExpanded[belt.rankName || `level-${idx}`] = true;
          });
          setExpandedBelts(initialExpanded);
        }
      })
      .catch((err) => console.error("Erro ao carregar currículo:", err))
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [slug, selectedModalityId]);

  const toggleBelt = (name: string) => {
    setExpandedBelts((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const totalTechniquesCount = tree.reduce((acc, belt) => acc + (belt.totalTechniques || 0), 0);

  return (
    <div className="space-y-6">
      {/* Barra de Seleção de Modalidade e Resumo */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-[#14141A] border border-[#24242F]">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <span>Árvore Curricular Pedagógica</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-950/60 text-cyan-300 border border-cyan-800/40">
                {totalTechniquesCount} Técnicas Mapeadas
              </span>
            </h3>
            <p className="text-xs text-zinc-400">Currículo oficial estruturado por Faixa e Família de Golpes.</p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2 bg-[#0C0C0E] px-3 py-1.5 rounded-xl border border-[#24242F]">
            <Filter className="w-3.5 h-3.5 text-zinc-400" />
            <select
              value={selectedModalityId}
              onChange={(e) => setSelectedModalityId(e.target.value)}
              className="bg-transparent text-xs text-white font-medium focus:outline-none cursor-pointer"
            >
              {modalities.map((mod) => (
                <option key={mod.id} value={mod.id} className="bg-[#14141A] text-white">
                  {mod.name}
                </option>
              ))}
            </select>
          </div>

          {canEdit && onAddTechnique && (
            <button
              onClick={() => onAddTechnique()}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-bold text-xs transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nova Técnica</span>
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="p-12 text-center rounded-2xl bg-[#14141A] border border-[#24242F]">
          <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-zinc-400">Carregando árvore curricular do tatame...</p>
        </div>
      ) : tree.length === 0 ? (
        <div className="p-10 text-center rounded-2xl bg-[#14141A] border border-[#24242F] space-y-3">
          <BookOpen className="w-10 h-10 text-zinc-600 mx-auto" />
          <p className="text-sm font-bold text-zinc-300">Nenhum currículo encontrado para esta modalidade.</p>
          <p className="text-xs text-zinc-500 max-w-sm mx-auto">
            Cadastre as primeiras posições ou faixas para habilitar o currículo pedagógico estruturado.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {tree.map((belt) => {
            const isExpanded = expandedBelts[belt.rankName] ?? true;
            return (
              <div
                key={belt.rankName}
                className="rounded-2xl bg-[#14141A] border border-[#24242F] overflow-hidden transition-all shadow-md"
              >
                {/* Cabeçalho da Faixa */}
                <button
                  type="button"
                  onClick={() => toggleBelt(belt.rankName)}
                  className="w-full flex items-center justify-between p-4 bg-[#181820] hover:bg-[#1C1C26] transition text-left cursor-pointer border-b border-[#24242F]/50"
                >
                  <div className="flex items-center space-x-3">
                    <div
                      className="w-4 h-8 rounded-sm shadow-sm border border-black/30"
                      style={{ backgroundColor: belt.beltColor || "#FFFFFF" }}
                    />
                    <div>
                      <h4 className="text-sm font-black text-white flex items-center space-x-2">
                        <span>{belt.rankName}</span>
                        <span className="text-[10px] font-semibold text-zinc-400">
                          ({belt.totalTechniques} {belt.totalTechniques === 1 ? "posição" : "posições"})
                        </span>
                      </h4>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <span className="text-[11px] font-bold text-zinc-400">
                      {belt.families.length} {belt.families.length === 1 ? "família" : "famílias"}
                    </span>
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-zinc-400" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-zinc-400" />
                    )}
                  </div>
                </button>

                {/* Conteúdo Expansível (Famílias e Técnicas) */}
                {isExpanded && (
                  <div className="p-5 space-y-6">
                    {belt.families.length === 0 ? (
                      <p className="text-xs text-zinc-500 italic py-2">
                        Nenhuma técnica vinculada diretamente a este nível.
                      </p>
                    ) : (
                      belt.families.map((node: any) => (
                        <div key={node.family} className="space-y-3">
                          <div className="flex items-center space-x-2 pb-1 border-b border-zinc-800/80">
                            <span className="w-2 h-2 rounded-full bg-cyan-400" />
                            <h5 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                              {node.family}
                            </h5>
                            <span className="text-[10px] text-zinc-500">
                              ({node.techniques.length})
                            </span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {node.techniques.map((tech: any) => (
                              <div
                                key={tech.id}
                                className="p-3.5 rounded-xl bg-[#0C0C0E] border border-[#24242F] hover:border-cyan-500/40 transition group flex flex-col justify-between"
                              >
                                <div>
                                  <div className="flex items-start justify-between gap-2 mb-1.5">
                                    <h6 className="text-xs font-bold text-white group-hover:text-cyan-300 transition line-clamp-1">
                                      {tech.title}
                                    </h6>
                                    {tech.difficulty_level && (
                                      <span
                                        className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase shrink-0 ${
                                          tech.difficulty_level === "Iniciante"
                                            ? "bg-emerald-950/60 text-emerald-300 border border-emerald-800/40"
                                            : tech.difficulty_level === "Intermediário"
                                            ? "bg-blue-950/60 text-blue-300 border border-blue-800/40"
                                            : "bg-purple-950/60 text-purple-300 border border-purple-800/40"
                                        }`}
                                      >
                                        {tech.difficulty_level}
                                      </span>
                                    )}
                                  </div>

                                  {tech.description && (
                                    <p className="text-[11px] text-zinc-400 line-clamp-2 leading-relaxed mb-3">
                                      {tech.description}
                                    </p>
                                  )}
                                </div>

                                <div className="flex items-center justify-between pt-2 border-t border-zinc-800/40 text-[10px] text-zinc-500">
                                  <span>{tech.category}</span>
                                  {tech.video_url && (
                                    <a
                                      href={tech.video_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center space-x-1 text-cyan-400 hover:text-cyan-300"
                                    >
                                      <Video className="w-3 h-3" />
                                      <span>Vídeo Aula</span>
                                    </a>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
