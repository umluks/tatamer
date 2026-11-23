"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { FightCoreLogo } from "@/components/ui/FightCoreLogo";
import { 
  Menu, 
  X, 
  ArrowRight, 
  ShieldCheck 
} from "lucide-react";

export function LandingHeader() {
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  // Efeito de retração ao rolar a página (Sticky Shrink on Scroll)
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Bloqueio do scroll do body quando o menu lateral estiver aberto
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  // Fechar no teclado ESC
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <>
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          isScrolled
            ? "h-16 bg-[#09090B]/95 backdrop-blur-md border-b border-[#24242F] shadow-2xl"
            : "h-20 bg-[#09090B]/85 backdrop-blur-sm border-b border-[#1E1E26]"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between">
          {/* Logo FightCore Oficial */}
          <Link href="/" className="hover:opacity-95 transition-opacity shrink-0 flex items-center">
            <FightCoreLogo variant="horizontal" size={isScrolled ? "sm" : "md"} />
          </Link>

          {/* Navegação Desktop (lg+) */}
          <nav className="hidden lg:flex items-center space-x-1 xl:space-x-2 text-xs font-semibold text-zinc-300">
            <a
              href="#academias"
              className="py-2 px-3 rounded-xl hover:text-white hover:bg-[#16161D] transition-all"
            >
              Academias Parceiras
            </a>
            <a
              href="#funcionalidades"
              className="py-2 px-3 rounded-xl hover:text-white hover:bg-[#16161D] transition-all"
            >
              Funcionalidades
            </a>
            <a
              href="#modalidades"
              className="py-2 px-3 rounded-xl hover:text-white hover:bg-[#16161D] transition-all"
            >
              Modalidades
            </a>
            <a
              href="#planos"
              className="py-2 px-3 rounded-xl hover:text-white hover:bg-[#16161D] transition-all"
            >
              Planos
            </a>
          </nav>

          {/* Ações à Direita */}
          <div className="flex items-center space-x-2.5">
            {/* Atalho Especial Super Admin (Console Seguro) */}
            <Link
              href="/super-admin"
              className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-300 hover:text-white bg-[#14141A] hover:bg-[#1E1E26] border border-[#24242F] hover:border-zinc-700 shadow-sm transition-all group"
              title="Acesso Seguro ao Painel Geral FightCore Super Admin"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              <ShieldCheck className="w-3.5 h-3.5 text-zinc-400 group-hover:text-[#FF2E4D] transition-colors" />
              <span>Super Admin</span>
            </Link>

            <Link
              href="/cadastrar-academia"
              className="inline-flex items-center justify-center px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-bold text-white transition-all bg-[#FF2E4D] hover:bg-[#E02442] active:bg-[#C91A36] rounded-xl shadow-lg shadow-[#FF2E4D]/20 active:scale-[0.98] shrink-0 cursor-pointer"
            >
              <span className="hidden sm:inline">Cadastrar Minha Academia</span>
              <span className="sm:hidden">Cadastrar Dojô</span>
            </Link>

            {/* Botão Hambúrguer Mobile e Tablet */}
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-[#14141A] border border-[#24242F] hover:border-zinc-600 text-zinc-300 hover:text-white cursor-pointer transition-colors"
              aria-label="Abrir menu de navegação"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Drawer / Menu Retrátil Lateral Completo */}
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          {/* Overlay escuro com clique para fechar */}
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
            onClick={() => setIsOpen(false)}
          />

          {/* Painel Retrátil Deslizante da Direita */}
          <aside className="fixed inset-y-0 right-0 w-full max-w-xs sm:max-w-sm bg-[#0E0E12] border-l border-[#24242F] p-6 flex flex-col justify-between shadow-2xl z-50 overflow-y-auto">
            <div>
              {/* Header do Drawer */}
              <div className="flex items-center justify-between pb-5 border-b border-[#24242F]">
                <Link href="/" onClick={() => setIsOpen(false)} title="Ir para a página inicial" className="hover:opacity-90 transition-opacity">
                  <FightCoreLogo variant="horizontal" size="sm" />
                </Link>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-2 rounded-xl bg-[#14141A] border border-[#24242F] text-zinc-400 hover:text-white cursor-pointer transition-colors"
                  aria-label="Fechar menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Navegação Principal */}
              <div className="py-5 border-b border-[#24242F]">
                <p className="text-[10px] uppercase font-black tracking-widest text-zinc-500 mb-3">
                  Navegação
                </p>
                <div className="space-y-1">
                  <a
                    href="#academias"
                    onClick={() => setIsOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-xl text-xs font-bold text-zinc-200 hover:bg-[#16161D] transition-colors"
                  >
                    <span>🥋 Dojôs & CTs Parceiros</span>
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-600" />
                  </a>
                  <a
                    href="#funcionalidades"
                    onClick={() => setIsOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-xl text-xs font-bold text-zinc-200 hover:bg-[#16161D] transition-colors"
                  >
                    <span>⚡ Funcionalidades & PWA</span>
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-600" />
                  </a>
                  <a
                    href="#modalidades"
                    onClick={() => setIsOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-xl text-xs font-bold text-zinc-200 hover:bg-[#16161D] transition-colors"
                  >
                    <span>🥊 Modalidades de Luta</span>
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-600" />
                  </a>
                  <a
                    href="#planos"
                    onClick={() => setIsOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-xl text-xs font-bold text-zinc-200 hover:bg-[#16161D] transition-colors"
                  >
                    <span>💰 Planos Comerciais</span>
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-600" />
                  </a>

                  <div className="pt-2">
                    <Link
                      href="/super-admin"
                      onClick={() => setIsOpen(false)}
                      className="flex items-center justify-between p-3 rounded-xl bg-[#14141A] border border-[#24242F] hover:border-zinc-700 text-xs font-bold text-zinc-300 hover:text-white transition-all group shadow-sm"
                    >
                      <div className="flex items-center space-x-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                        <ShieldCheck className="w-4 h-4 text-zinc-400 group-hover:text-[#FF2E4D] transition-colors" />
                        <span>Painel Super Admin</span>
                      </div>
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-red-950/60 text-red-400 border border-red-800/50">
                        Root
                      </span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Rodapé do Drawer com Ação Principal */}
            <div className="pt-4 border-t border-[#24242F] space-y-3">
              <Link
                href="/cadastrar-academia"
                onClick={() => setIsOpen(false)}
                className="w-full py-3.5 px-4 rounded-xl bg-[#FF2E4D] hover:bg-[#E02442] text-white font-bold text-xs text-center flex items-center justify-center space-x-2 shadow-lg transition-all active:scale-[0.98] cursor-pointer"
              >
                <span>Cadastrar Minha Academia</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <p className="text-[10px] text-zinc-500 text-center">
                FightCore &bull; Multi-Tenant Martial Arts Platform
              </p>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
