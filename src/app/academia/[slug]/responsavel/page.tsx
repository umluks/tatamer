"use client";

import { useEffect, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Users, ArrowRight, ShieldCheck } from "lucide-react";

interface GuardianPortalProps {
  params: Promise<{ slug: string }>;
}

export default function GuardianPortalPage({ params }: GuardianPortalProps) {
  const { slug } = use(params);
  const router = useRouter();

  useEffect(() => {
    // Redireciona automaticamente para o Minha Jornada
    const timer = setTimeout(() => {
      router.replace(`/academia/${slug}/aluno`);
    }, 1800);

    return () => clearTimeout(timer);
  }, [slug, router]);

  return (
    <div className="min-h-screen bg-[#1C1C1C] text-[#F5F5F5] flex items-center justify-center p-4">
      <div className="max-w-md w-full p-8 rounded-3xl bg-[#191919] border border-[#414141] text-center shadow-2xl space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-[#292929] border border-[#414141] text-[#FFC107] flex items-center justify-center mx-auto shadow-lg">
          <Users className="w-8 h-8" />
        </div>

        <span className="text-[10px] uppercase font-bold tracking-widest px-3 py-1 rounded-full bg-[#292929] text-[#FFC107] border border-[#414141]">
          Acesso Unificado ao Tatame
        </span>

        <h2 className="text-xl font-black text-white">
          Minha Jornada &bull; Kids e Adultos
        </h2>

        <p className="text-xs text-[#A5A5A5] leading-relaxed">
          O acompanhamento de atletas infantis e juvenis agora é integrado diretamente no <strong>Minha Jornada</strong>. Alunos menores de 18 anos possuem os dados do seu responsável legal vinculados diretamente à sua ficha de atleta.
        </p>

        <div className="pt-2">
          <Link
            href={`/academia/${slug}/aluno`}
            className="inline-flex items-center justify-center space-x-2 w-full py-3.5 rounded-xl bg-[#FFC107] hover:bg-[#E5A900] text-[#191919] font-black text-xs shadow-md transition-all cursor-pointer"
          >
            <span>Ir para o Minha Jornada</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
