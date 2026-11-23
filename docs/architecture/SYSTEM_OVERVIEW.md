# 🥋 FIGHTCORE — SYSTEM OVERVIEW
**Visão Geral do Sistema e Arquitetura de Negócio**

---

## 1. Identidade e Propósito
O **FightCore** (*"The Core of Every Fight Academy"*) é uma plataforma SaaS B2B Multi-Tenant projetada especificamente para modernizar, profissionalizar e automatizar a gestão integral de academias, dojos e centros de treinamento de artes marciais.

Diferente de sistemas genéricos de academia que tratam musculação e aulas coletivas da mesma forma, o FightCore é construído com profundidade nas necessidades pedagógicas, de graduação e de segurança próprias dos esportes de combate.

---

## 2. Modalidades Atendidas
A plataforma é multi-modalidade por design, desacoplando regras fixas e permitindo configuração dinâmica de faixas, graus e carências para:
- **Jiu-Jitsu Brasileiro (BJJ):** Sistema infantil (Kids) e adulto conforme as normas da IBJJF / CBJJ.
- **Judô:** Sistema de Kyus e Dans conforme normas da CBJ / IJF.
- **Muay Thai:** Sistema de Prajieds (braçadeiras) conforme CBMT / WMBF.
- **Boxe Olímpico e Profissional:** Categorias por peso e experiência de combate.
- **Karatê:** Kyus e Dans com katas e kumite.
- **Taekwondo, Kickboxing, MMA, Wrestling e Capoeira.**

---

## 3. Personas e Portais do Ecossistema

```
                          ┌─────────────────────────┐
                          │   SUPER ADMINISTRATOR   │
                          │ Governança SaaS Global  │
                          └────────────┬────────────┘
                                       │
                ┌──────────────────────┴──────────────────────┐
                ▼                                             ▼
     ┌──────────────────────┐                      ┌──────────────────────┐
     │  ACADEMIA ALPHA      │                      │  ACADEMIA BETA       │
     │  (Tenant Isolado)    │                      │  (Tenant Isolado)    │
     └──────────┬───────────┘                      └──────────┬───────────┘
                │                                             │
   ┌────────────┼────────────┐                   ┌────────────┼────────────┐
   ▼            ▼            ▼                   ▼            ▼            ▼
[ADMIN]    [PROFESSOR]   [ALUNO/RESP]         [ADMIN]    [PROFESSOR]   [ALUNO/RESP]
```

1. **Super Administrador (FightCore):** Controla as candidaturas de onboarding, ativação de planos, suspensão e saúde global do SaaS.
2. **Administrador da Academia:** Controla turmas, professores, atletas, cobranças PIX, comunicados, CRM e emite diplomas em lote.
3. **Professor / Instrutor:** Acessa interface mobile-first de tatame para chamada instantânea de presença e consulta técnica.
4. **Aluno / Atleta:** Visualiza sua jornada de graduação, tempo restante para a próxima faixa, frequência e faturas PIX com QR Code.
5. **Responsável Legal (Kids):** Acompanha os dependentes no dojo, monitora frequência em tempo real, fichas médicas e faturas.

---

## 4. Pilares de Engenharia do FightCore
- **Multi-Tenancy Sagrado:** Isolamento de dados inviolável garantido via PostgreSQL Row Level Security (RLS). Nenhuma academia pode consultar ou vazar dados para outra.
- **Zero Taxa de Intermediação Financeira:** Geração nativa de BR Code PIX EMV BACEN com baixa manual pelo administrador.
- **Clean Architecture Modular:** Domínio puro isolado em `src/core/services/` desacoplado da camada de transporte HTTP.
- **AI-Native Workspace:** Agentes inteligentes especializados integrados às regras oficiais das federações esportivas.
