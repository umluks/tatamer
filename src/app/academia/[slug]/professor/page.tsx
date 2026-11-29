"use client";

import { useEffect, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Shield, ArrowRight } from "lucide-react";

interface TeacherPortalProps {
  params: Promise<{ slug: string }>;
}

export default function TeacherPortalPage({ params }: TeacherPortalProps) {
  const { slug } = use(params);
  const router = useRouter();

  useEffect(() => {
    // Redireciona para o Painel Administrativo com visão de professor
    const timer = setTimeout(() => {
      router.replace(`/academia/${slug}/admin`);
    }, 1800);

    return () => clearTimeout(timer);
  }, [slug, router]);

  return (
    <div className="min-h-screen bg-[#1C1C1C] text-zinc-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full p-8 rounded-3xl bg-[#191919] border border-[#414141] text-center shadow-2xl space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-[#292929] border border-[#414141] text-[#FFC107] flex items-center justify-center mx-auto shadow-lg">
          <Shield className="w-8 h-8" />
        </div>

        <span className="text-[10px] uppercase font-bold tracking-widest px-3 py-1 rounded-full bg-[#292929] text-[#FFC107] border border-[#414141]">
          Acesso Docente Integrado
        </span>

        <h2 className="text-xl font-black text-white">
          Área do Professor &bull; Gestão do Tatame
        </h2>

        <p className="text-xs text-zinc-400 leading-relaxed">
          Professores e instrutores acessam o sistema diretamente através da <strong>Área Administrativa</strong>, com permissões focadas em chamadas presenciais, grade de turmas e currículo de técnicas.
        </p>

        <div className="pt-2">
          <Link
            href={`/academia/${slug}/admin`}
            className="inline-flex items-center justify-center space-x-2 w-full py-3.5 rounded-xl bg-[#FFC107] hover:bg-[#E5A900] text-[#191919] font-black text-xs shadow-md transition-all cursor-pointer"
          >
            <span>Ir para a Área Administrativa</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
