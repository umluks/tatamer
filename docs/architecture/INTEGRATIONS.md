# 🔌 FIGHTCORE — INTEGRATIONS & PROTOCOLS
**Integrações Externas, Protocolos de Pagamento e Serviços**

---

## 1. PIX Direto (BR Code EMV / Padrão Banco Central do Brasil)
- **Objetivo:** Permitir que as academias recebam pagamentos diretamente em suas contas bancárias sem intermediários ou tarifas.
- **Implementação:** Arquivo `src/lib/pix.ts`.
- **Especificação Técnica:**
  - Padrão EMV QR Code (TLV - Tag Length Value) conforme o Manual de Padrões de Iniciação do Pix do Banco Central do Brasil (BACEN).
  - Cálculo de integridade de payload com algoritmo CRC-16 (polinômio `0x1021`, inicial `0xFFFF`).
  - Geração de QR Code e chave Copia e Cola com identificador e valor exato da fatura.

---

## 2. Supabase Cloud (Backend as a Service)
- **Protocolo:** HTTPS / PostgREST e WebSocket para realtime.
- **Camada SSR:** `@supabase/ssr` gerenciando cookies de autenticação em Server Components do Next.js.
- **Extensão pgvector:** Suporte a embeddings vetoriais para indexação semântica de regras esportivas.

---

## 3. Disparo de WhatsApp para CRM (Web Links)
- **Protocolo:** URI Scheme `https://wa.me/{numero}?text={mensagem_codificada}`.
- **Funcionalidade:** Permite ao gestor da academia disparar mensagens personalizadas de confirmação de aula experimental com 1 clique direto no navegador ou smartphone.

---

## 4. Integração Normativa CBJJ / IBJJF (LLM & RAG de Graduação)
- **Fonte Oficial:** [https://cbjj.com.br/graduation-system](https://cbjj.com.br/graduation-system).
- **Serviço de Domínio:** `src/core/services/cbjjService.ts`.
- **API Endpoint:** `/api/ai/cbjj-graduation` (POST).
- **Capacidades Integradas:**
  - **Consultor Inteligente via LLM:** Responde a qualquer dúvida de regras de faixas, carências e federações com fundamentação normativa.
  - **Validador Determinístico de Elegibilidade:** Validação automática de idade civil (`Ano Vigente - Ano de Nascimento`) e carência de meses antes de promover alunos a novas faixas e graus.
  - **RAG Vetorial:** Regras indexadas no PostgreSQL com extensão `pgvector` e busca por similaridade semântica.
