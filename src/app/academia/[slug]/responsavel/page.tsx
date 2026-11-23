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
    // Redireciona automaticamente para o Portal do Aluno
    const timer = setTimeout(() => {
      router.replace(`/academia/${slug}/aluno`);
    }, 1800);

    return () => clearTimeout(timer);
  }, [slug, router]);

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full p-8 rounded-3xl bg-[#14141A] border border-[#24242F] text-center shadow-2xl space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto shadow-lg">
          <Users className="w-8 h-8" />
        </div>

        <span className="text-[10px] uppercase font-bold tracking-widest px-3 py-1 rounded-full bg-emerald-950/50 text-emerald-300 border border-emerald-800/60">
          Acesso Unificado ao Tatame
        </span>

        <h2 className="text-xl font-black text-white">
          Portal do Atleta &bull; Kids e Adultos
        </h2>

        <p className="text-xs text-zinc-400 leading-relaxed">
          O acompanhamento de atletas infantis e juvenis agora é integrado diretamente no <strong>Portal do Aluno</strong>. Alunos menores de 18 anos possuem os dados do seu responsável legal vinculados diretamente à sua ficha de atleta.
        </p>

        <div className="pt-2">
          <Link
            href={`/academia/${slug}/aluno`}
            className="inline-flex items-center justify-center space-x-2 w-full py-3.5 rounded-xl bg-[#FF2E4D] hover:bg-[#E02442] text-white font-bold text-xs shadow-md transition-all cursor-pointer"
          >
            <span>Ir para o Portal do Aluno</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
