"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { FightCoreLogo } from "@/components/ui/FightCoreLogo";
import { 
  Menu, 
  X, 
  ArrowRight,
  MessageCircle 
} from "lucide-react";

export function LandingHeader() {
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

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
            ? "h-16 bg-[#191919] border-b border-[#414141]"
            : "h-20 bg-[#191919] border-b border-[#414141]"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between">
          {/* Logo FightCore Oficial */}
          <Link href="/" className="hover:opacity-90 transition-opacity shrink-0 flex items-center space-x-3">
            <FightCoreLogo variant="horizontal" size={isScrolled ? "sm" : "md"} />
          </Link>

          {/* Navegação Desktop com Tipografia Técnica & Sóbria */}
          <nav className="hidden lg:flex items-center space-x-1 font-mono text-[11px] uppercase tracking-wider text-[#A5A5A5]">
            <a
              href="#simulador"
              className="py-2 px-3 rounded hover:text-white hover:bg-[#292929] transition-all flex items-center space-x-2"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#FFC107]" />
              <span>Console Operacional</span>
            </a>
            <a
              href="#academias"
              className="py-2 px-3 rounded hover:text-white hover:bg-[#292929] transition-all"
            >
              Academias
            </a>
            <a
              href="#funcionalidades"
              className="py-2 px-3 rounded hover:text-white hover:bg-[#292929] transition-all"
            >
              Funcionalidades
            </a>
            <a
              href="#modalidades"
              className="py-2 px-3 rounded hover:text-white hover:bg-[#292929] transition-all"
            >
              Artes Marciais
            </a>
            <a
              href="#regras"
              className="py-2 px-3 rounded hover:text-white hover:bg-[#292929] transition-all"
            >
              Normas/Regras
            </a>
            <a
              href="#planos"
              className="py-2 px-3 rounded hover:text-white hover:bg-[#292929] transition-all"
            >
              Planos
            </a>
          </nav>

          {/* Ações Institucionais à Direita */}
          <div className="flex items-center space-x-2.5">
            <Link
              href="/cadastrar-academia"
              className="inline-flex items-center justify-center px-4 sm:px-5 py-2 text-xs font-mono font-bold tracking-wider uppercase text-[#191919] font-black transition-all bg-[#FFC107] hover:bg-[#E5A900] active:scale-95 rounded cursor-pointer border border-[#FFC107] shadow-sm"
            >
              <span>Cadastrar Academia</span>
            </Link>

            {/* Botão Mobile */}
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="lg:hidden p-2 rounded text-zinc-400 hover:text-white hover:bg-[#292929] border border-[#414141] transition-colors"
              aria-label="Abrir menu"
            >
              {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Menu Gaveta Mobile */}
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/80 transition-opacity"
            onClick={() => setIsOpen(false)}
          />

          <div className="fixed inset-y-0 right-0 max-w-xs w-full bg-[#191919] border-l border-[#414141] shadow-2xl p-6 flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-[#414141]">
                <FightCoreLogo variant="horizontal" size="sm" />
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-[#292929] border border-[#414141]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="mt-6 flex flex-col space-y-1 font-mono text-xs uppercase tracking-wider">
                <a
                  href="#simulador"
                  onClick={() => setIsOpen(false)}
                  className="py-3 px-3 rounded hover:bg-[#292929] text-zinc-300 hover:text-white"
                >
                  Console Operacional
                </a>
                <a
                  href="#academias"
                  onClick={() => setIsOpen(false)}
                  className="py-3 px-3 rounded hover:bg-[#292929] text-zinc-300 hover:text-white"
                >
                  Academias Cadastradas
                </a>
                <a
                  href="#funcionalidades"
                  onClick={() => setIsOpen(false)}
                  className="py-3 px-3 rounded hover:bg-[#292929] text-zinc-300 hover:text-white"
                >
                  Funcionalidades
                </a>
                <a
                  href="#modalidades"
                  onClick={() => setIsOpen(false)}
                  className="py-3 px-3 rounded hover:bg-[#292929] text-zinc-300 hover:text-white"
                >
                  Artes Marciais
                </a>
                <a
                  href="#regras"
                  onClick={() => setIsOpen(false)}
                  className="py-3 px-3 rounded hover:bg-[#292929] text-zinc-300 hover:text-white"
                >
                  Normas/Regras
                </a>
                <a
                  href="#planos"
                  onClick={() => setIsOpen(false)}
                  className="py-3 px-3 rounded hover:bg-[#292929] text-zinc-300 hover:text-white"
                >
                  Planos
                </a>
              </div>
            </div>

            <div className="pt-6 border-t border-[#333333]">
              <Link
                href="/cadastrar-academia"
                onClick={() => setIsOpen(false)}
                className="w-full py-3 rounded bg-[#FFC107] text-white font-mono font-bold text-xs uppercase tracking-wider flex items-center justify-center space-x-2"
              >
                <span>Cadastrar Minha Academia</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
