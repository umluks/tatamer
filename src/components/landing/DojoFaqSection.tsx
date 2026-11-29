"use client";

import React, { useState } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";

export function DojoFaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs = [
    {
      q: "O FightCore cobra percentual ou taxa sobre as mensalidades dos alunos?",
      a: "Não. O FightCore não atua como intermediário financeiro. A cobrança via PIX é gerada no padrão EMV oficial do Banco Central com os dados da sua própria chave. Todo o dinheiro pago pelo aluno é liquidado integralmente na conta bancária do seu tatame, com zero comissões para a plataforma.",
    },
    {
      q: "Como é feita a instalação do aplicativo para alunos e professores?",
      a: "O aplicativo utiliza tecnologia Progressive Web App (PWA). Alunos e responsáveis acessam o endereço da sua academia pelo navegador e adicionam o app à tela inicial do celular com 1 toque. Não é necessário baixar pacotes pesados em lojas de aplicativos.",
    },
    {
      q: "Como o sistema valida as regras oficiais de graduação (CBJJ, IBJJF, IJF)?",
      a: "O FightCore conta com um motor com as regras oficiais das principais confederações cadastradas. Ele calcula a data de nascimento para verificar idade mínima regulamentar, cruza o tempo de carência da faixa atual e o volume de presenças registradas em aula, impedindo incongruências e gerando diplomas com assinatura e chancela oficial.",
    },
    {
      q: "Minha academia ensina mais de uma arte marcial. O sistema suporta?",
      a: "Sim. O FightCore possui arquitetura multi-modalidade nativa. Você pode gerenciar turmas separadas de Jiu-Jitsu e Judô, cada uma com sua respectiva escala de faixas, graus e tempos de carência oficiais.",
    },
    {
      q: "Como é realizado o isolamento de dados entre diferentes academias?",
      a: "A plataforma opera com arquitetura multi-tenant robusta e Row Level Security (RLS) no PostgreSQL. Cada academia possui isolamento estrito em nível de banco de dados, assegurando privacidade total e conformidade integral com a LGPD.",
    },
  ];

  return (
    <section className="py-20 bg-[#191919] border-t border-[#414141]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#FFC107] block mb-2">
            ESCLARECIMENTOS OPERACIONAIS
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight uppercase">
            Perguntas Frequentes de Mestres e Gestores
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-[#A5A5A5]">
            Fundamentos técnicos e operacionais sobre a plataforma FightCore.
          </p>
        </div>

        <div className="space-y-2.5">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className="rounded-lg bg-[#292929] border border-[#414141] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-[#292929] transition-colors"
                >
                  <span className="text-xs sm:text-sm font-bold text-white leading-snug">
                    {faq.q}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-[#FFC107]" : ""
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="px-4 sm:px-5 pb-4 sm:pb-5 text-xs text-[#A5A5A5] leading-relaxed border-t border-[#292929] pt-3.5">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
