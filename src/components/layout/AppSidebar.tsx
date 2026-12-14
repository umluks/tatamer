"use client";

import React, { useState } from "react";
import Link from "next/link";
import { 
  ChevronLeft, 
  ChevronRight, 
  LogOut, 
  Menu, 
  X,
  ExternalLink
} from "lucide-react";
import { TatamerLogo } from "@/components/ui/TatamerLogo";
import { getAccessibleTextColor } from "@/lib/themeTokens";

export interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: string | number;
  category?: string;
  onClick?: () => void;
  href?: string;
}

export interface NavCategory {
  title?: string;
  items: NavItem[];
}

interface AppSidebarProps {
  activeId: string;
  categories: NavCategory[];
  onSelect: (id: string) => void;
  academyName?: string;
  academyLogoUrl?: string | null;
  academyInitials?: string;
  primaryColor?: string;
  user?: {
    name: string;
    roleLabel: string;
    avatarUrl?: string | null;
    email?: string;
  };
  onLogout?: () => void;
  backToHref?: string;
  backToLabel?: string;
  extraHeaderAction?: React.ReactNode;
}

export function AppSidebar({
  activeId,
  categories,
  onSelect,
  academyName = "TATAMER",
  academyLogoUrl,
  academyInitials = "TT",
  primaryColor = "#D9232E",
  user,
  onLogout,
  backToHref,
  backToLabel,
  extraHeaderAction,
}: AppSidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#1F2126] text-[#F4F4F1] border-r border-[#3C4049] select-none">
      {/* Topo: Logo & Identificação */}
      <div className="h-18 px-4 flex items-center justify-between border-b border-[#3C4049] shrink-0 bg-[#1F2126]">
        <div className="flex items-center space-x-3 overflow-hidden">
          {academyLogoUrl ? (
            <div className="w-10 h-10 rounded-xl p-0.5 border border-[#3C4049] bg-[#18191C] flex items-center justify-center shrink-0">
              <img
                src={academyLogoUrl}
                alt={academyName}
                className="w-full h-full rounded-lg object-contain"
              />
            </div>
          ) : (
            <div 
              style={{ backgroundColor: primaryColor, color: getAccessibleTextColor(primaryColor) }}
              className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-base shrink-0 shadow-sm"
            >
              {academyInitials}
            </div>
          )}

          {!isCollapsed && (
            <div className="min-w-0 flex flex-col">
              <span className="text-sm font-black text-white truncate tracking-tight">
                {academyName}
              </span>
              <span className="text-[10px] font-mono text-[#C4C6CC] uppercase tracking-wider flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] inline-block animate-pulse"></span>
                TATAMER SaaS
              </span>
            </div>
          )}
        </div>

        {/* Botão de colapsar (desktop) */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="hidden lg:flex p-1.5 rounded-lg text-[#C4C6CC] hover:text-white hover:bg-[#25272D] transition-colors border border-transparent hover:border-[#3C4049] cursor-pointer"
          title={isCollapsed ? "Expandir menu lateral" : "Recolher menu lateral"}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>

        {/* Botão fechar mobile */}
        <button
          onClick={() => setIsMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#C4C6CC] hover:text-white hover:bg-[#25272D] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navegação por Categorias com Rolagem Independente */}
      <div className="flex-1 overflow-y-auto py-4 px-2 space-y-6 scrollbar-thin">
        {categories.map((cat, idx) => (
          <div key={idx} className="space-y-1">
            {cat.title && !isCollapsed && (
              <div className="px-3 pb-1 text-[10px] font-mono font-bold uppercase tracking-widest text-[#979BA6]">
                {cat.title}
              </div>
            )}
            {cat.title && isCollapsed && (
              <div className="w-full h-px bg-[#2F3239] my-2" />
            )}

            <div className="space-y-1">
              {cat.items.map((item) => {
                const isActive = activeId === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onSelect(item.id);
                      setIsMobileOpen(false);
                    }}
                    title={isCollapsed ? item.label : undefined}
                    className={`w-full flex items-center ${
                      isCollapsed ? "justify-center px-2" : "justify-between px-3"
                    } py-2.5 rounded-xl text-xs font-bold transition-all group relative cursor-pointer ${
                      isActive
                        ? "bg-[#D9232E] text-[#F4F4F1] shadow-md shadow-[#D9232E]/25 font-black"
                        : "text-[#C4C6CC] hover:text-white hover:bg-[#25272D]"
                    }`}
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <div className={`shrink-0 transition-transform ${isActive ? "scale-105 text-[#F4F4F1]" : "group-hover:text-[#FF4D58]"}`}>
                        {item.icon}
                      </div>
                      {!isCollapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </div>

                    {!isCollapsed && item.badge && (
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                        isActive
                          ? "bg-[#F4F4F1] text-[#D9232E]"
                          : "bg-[#D9232E] text-[#F4F4F1]"
                      }`}>
                        {item.badge}
                      </span>
                    )}

                    {isCollapsed && item.badge && (
                      <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#D9232E] animate-pulse" />
                    )}

                    {/* Tooltip flutuante elegante quando menu lateral estiver recolhido */}
                    {isCollapsed && (
                      <div className="absolute left-full ml-3 px-3 py-1.5 rounded-xl bg-[#25272D] border border-[#3C4049] text-[#F4F4F1] text-xs font-bold whitespace-nowrap shadow-2xl opacity-0 pointer-events-none group-hover:opacity-100 transition-all z-50 flex items-center space-x-2">
                        <span>{item.label}</span>
                        {item.badge && (
                          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-[#D9232E] text-[#F4F4F1] font-black">
                            {item.badge}
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Ações Extras / Links */}
      {backToHref && (
        <div className="p-2 border-t border-[#3C4049] bg-[#1F2126]">
          <Link
            href={backToHref}
            className={`w-full flex items-center ${
              isCollapsed ? "justify-center" : "space-x-2 px-3"
            } py-2 rounded-xl text-xs font-medium text-[#C4C6CC] hover:text-white hover:bg-[#25272D] transition-colors`}
            title={backToLabel || "Voltar"}
          >
            <ExternalLink className="w-4 h-4 shrink-0 text-[#FF4D58]" />
            {!isCollapsed && <span className="truncate">{backToLabel || "Voltar"}</span>}
          </Link>
        </div>
      )}

      {extraHeaderAction && (
        <div className="p-2 border-t border-[#3C4049]">
          {extraHeaderAction}
        </div>
      )}

      {/* Rodapé: Usuário e Logout */}
      {user && (
        <div className="p-3 border-t border-[#3C4049] bg-[#18191C] shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center space-x-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#25272D] border border-[#3C4049] text-[#FF4D58] font-bold text-xs flex items-center justify-center shrink-0 overflow-hidden">
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  user.name.substring(0, 2).toUpperCase()
                )}
              </div>
              {!isCollapsed && (
                <div className="min-w-0 flex flex-col">
                  <span className="text-xs font-bold text-white truncate max-w-[120px]">{user.name}</span>
                  <span className="text-[10px] text-[#C4C6CC] truncate max-w-[120px]">{user.roleLabel}</span>
                </div>
              )}
            </div>

            {onLogout && (
              <button
                onClick={onLogout}
                className="p-1.5 rounded-lg text-[#EF4444] hover:bg-[#EF4444]/10 transition-colors cursor-pointer shrink-0"
                title="Sair do sistema"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Barra Superior Mobile com Gatilho */}
      <div className="lg:hidden h-16 bg-[#1F2126] border-b border-[#3C4049] px-4 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setIsMobileOpen(true)}
            className="p-2 rounded-xl bg-[#25272D] border border-[#3C4049] text-white cursor-pointer"
            title="Abrir menu"
          >
            <Menu className="w-5 h-5 text-[#FF4D58]" />
          </button>
          <div className="flex items-center space-x-2">
            <span className="text-sm font-black text-white truncate max-w-[180px]">{academyName}</span>
          </div>
        </div>

        <TatamerLogo variant="icon" size="sm" />
      </div>

      {/* Drawer Mobile com Backdrop */}
      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div 
            className="fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
            onClick={() => setIsMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10 animate-in slide-in-from-left duration-200">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Sidebar Desktop Fixa */}
      <aside 
        className={`hidden lg:block h-screen sticky top-0 shrink-0 transition-all duration-200 z-30 ${
          isCollapsed ? "w-20" : "w-64"
        }`}
      >
        {sidebarContent}
      </aside>
    </>
  );
}
