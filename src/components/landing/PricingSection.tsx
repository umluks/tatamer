"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";

export function PricingSection() {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("annual");

  const plans = [
    {
      name: "Starter",
      monthlyPrice: 149,
      annualPrice: 119,
      desc: "Para tatames e centros de treinamento em estruturação inicial de turmas e histórico de tatame.",
      features: [
        "Até 60 praticantes ativos no tatame",
        "Até 3 professores credenciados",
        "Landing page pública com a sua identidade",
        "App PWA instalável no smartphone",
        "Chamada presencial ágil em 1 toque",
        "Graduações & Faixas oficiais por modalidade",
        "Mural de comunicados oficiais",
      ],
      highlight: false,
    },
    {
      name: "Pro",
      monthlyPrice: 279,
      annualPrice: 229,
      desc: "O padrão para escolas consolidadas e centros de treinamento de alto rendimento.",
      features: [
        "Até 200 praticantes ativos no tatame",
        "Até 8 professores credenciados",
        "Tudo do plano Starter incluso",
        "Gestão financeira de mensalidades",
        "Geração de QR Code PIX direto sem taxas",
        "Emissão de diplomas oficiais em PDF",
        "CRM & Captação de aulas experimentais",
        "Biblioteca de técnicas e posições",
        "Portal do Praticante & Passaporte Marcial",
      ],
      highlight: true,
      badge: "PADRÃO INSTITUCIONAL",
    },
    {
      name: "Business",
      monthlyPrice: 449,
      annualPrice: 359,
      desc: "Para grandes equipes, filiais e redes com múltiplos polos de treino.",
      features: [
        "Até 500 praticantes ativos no tatame",
        "Até 20 professores credenciados",
        "Tudo do plano Pro incluso",
        "Suporte a até 3 unidades do tatame",
        "Emissão de diplomas em lote (ZIP)",
        "Relatórios de retenção de atletas",
        "Consultor de regras oficiais",
        "Suporte operacional prioritário",
      ],
      highlight: false,
    },
  ];

  return (
    <section id="planos" className="py-20 bg-[#1C1C1C] border-t border-[#414141]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <span className="text-[11px] font-tech font-bold uppercase tracking-widest text-[#FFC107] block mb-2">
            PLANOS
          </span>
          <h2 className="text-2xl sm:text-4xl font-monolith font-bold text-white tracking-wide uppercase">
            Aliança Institucional Clara e Transparente
          </h2>
          <p className="mt-3 text-xs sm:text-sm text-[#A5A5A5] leading-relaxed font-mono">
            Sem fidelidade abusiva, sem comissões sobre as suas mensalidades. Escolha a escala da sua academia.
          </p>

          {/* Toggle Sólido Mensal / Anual */}
          <div className="mt-6 inline-flex items-center p-1 rounded bg-[#292929] border border-[#414141]">
            <button
              type="button"
              onClick={() => setBillingCycle("monthly")}
              className={`px-4 py-1.5 rounded text-xs font-mono font-bold transition-colors cursor-pointer ${
                billingCycle === "monthly"
                  ? "bg-[#292929] text-white"
                  : "text-[#A5A5A5] hover:text-white"
              }`}
            >
              MENSAL
            </button>

            <button
              type="button"
              onClick={() => setBillingCycle("annual")}
              className={`px-4 py-1.5 rounded text-xs font-mono font-bold transition-colors cursor-pointer flex items-center space-x-1.5 ${
                billingCycle === "annual"
                  ? "bg-[#FFC107] text-white"
                  : "text-[#A5A5A5] hover:text-white"
              }`}
            >
              <span>ANUAL</span>
              <span className="text-[10px] bg-black/40 px-1.5 py-0.5 rounded font-mono">
                ECONOMIZE 20%
              </span>
            </button>
          </div>
        </div>

        {/* Cards de Preços Sólidos */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {plans.map((plan) => {
            const price = billingCycle === "annual" ? plan.annualPrice : plan.monthlyPrice;

            return (
              <div
                key={plan.name}
                className={`p-6 sm:p-8 rounded flex flex-col justify-between transition-colors ${
                  plan.highlight
                    ? "bg-[#292929] border-2 border-[#FFC107]"
                    : "bg-[#191919] border border-[#414141]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-white uppercase font-mono">{plan.name}</h3>
                    {plan.badge && (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#FFC107] text-white uppercase">
                        {plan.badge}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#A5A5A5] mt-2 leading-relaxed min-h-[36px]">
                    {plan.desc}
                  </p>

                  <div className="mt-6 pb-6 border-b border-[#414141]">
                    <div className="flex items-baseline space-x-1">
                      <span className="text-xs font-mono text-[#A5A5A5]">R$</span>
                      <span className="text-3xl sm:text-4xl font-mono font-bold text-white">
                        {price}
                      </span>
                      <span className="text-xs font-mono text-[#A5A5A5]">/mês</span>
                    </div>
                    <p className="text-[10px] font-mono text-[#A5A5A5] mt-1">
                      {billingCycle === "annual" ? "Faturamento anual garantido" : "Cobrança mensal sem fidelidade"}
                    </p>
                  </div>

                  {/* Lista de Recursos */}
                  <div className="mt-6 space-y-3">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#A5A5A5] block">
                      Capacidades Inclusas:
                    </span>
                    {plan.features.map((feature, fIdx) => (
                      <div key={fIdx} className="flex items-start space-x-2.5 text-xs">
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span className="text-zinc-300">{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-8 pt-4 border-t border-[#414141]">
                  <Link
                    href="/cadastrar-academia"
                    className={`w-full py-2.5 rounded font-mono font-bold text-xs uppercase tracking-wider transition-colors flex items-center justify-center cursor-pointer ${
                      plan.highlight
                        ? "bg-[#FFC107] hover:bg-[#E5A900] text-white border border-[#FFC107]"
                        : "bg-[#292929] hover:bg-[#292929] text-white border border-[#414141]"
                    }`}
                  >
                    Cadastrar no {plan.name}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
