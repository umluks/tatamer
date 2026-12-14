import React from "react";
import { Search, X } from "lucide-react";

interface FilterBarProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  filters?: React.ReactNode;
  actions?: React.ReactNode;
  onClearFilters?: () => void;
  showClear?: boolean;
  className?: string;
}

export function FilterBar({
  searchTerm,
  onSearchChange,
  searchPlaceholder = "Buscar...",
  filters,
  actions,
  onClearFilters,
  showClear = false,
  className = "",
}: FilterBarProps) {
  return (
    <div
      className={`p-3 rounded-2xl bg-[#25272D] border border-[#3C4049] flex flex-col md:flex-row md:items-center justify-between gap-3 ${className}`}
    >
      <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        {/* Campo de Busca */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#C4C6CC]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full pl-10 pr-9 py-2 rounded-xl bg-[#1F2126] border border-[#3C4049] text-xs text-white placeholder-[#979BA6] focus:outline-none focus:border-[#D9232E] transition-colors"
          />
          {searchTerm && (
            <button
              onClick={() => onSearchChange("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#C4C6CC] hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filtros Contextuais */}
        {filters && (
          <div className="flex items-center gap-2 flex-wrap">
            {filters}
          </div>
        )}

        {/* Limpar Filtros */}
        {showClear && onClearFilters && (
          <button
            onClick={onClearFilters}
            className="px-3 py-2 rounded-xl bg-[#1F2126] border border-[#3C4049] text-xs font-bold text-[#C4C6CC] hover:text-white transition-colors flex items-center space-x-1.5 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            <span>Limpar</span>
          </button>
        )}
      </div>

      {/* Ações Rápidas */}
      {actions && (
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {actions}
        </div>
      )}
    </div>
  );
}
