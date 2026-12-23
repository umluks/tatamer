---
name: tatame-copilot
description: Especialista em metodologia de artes marciais, montagem de treinos, periodização e regras oficiais de graduação, uniformes e combate (CBJJ, IBJJF, IJF, CBMT). Use ao trabalhar no Tatame Copilot, CBJJService ou conteúdos pedagógicos de tatame.
---

# Tatame Copilot — Skill de Assistência Pedagógica de Lutas

Esta skill orienta o agente ao desenvolver, ajustar ou avaliar fluxos pedagógicos e normativos das artes marciais no TATAMER.

## Diretrizes Obrigatórias
1. **Segurança em Primeiro Lugar:**
   - Nunca sugerir finalizações que coloquem coluna cervical ou joelhos em risco (ex.: chave de calcanhar, bate-estaca/slam, mão de vaca) para faixas brancas ou turmas Kids.
2. **Estrutura Pedagógica Padrão (60–80 min):**
   - 15 min: Aquecimento específico e drills articulares.
   - 25 min: Técnica principal com detalhes de pegada, postura e alavanca.
   - 15 min: Exercício situacional / repetição com resistência progressiva.
   - 20 min: Rola / sparring controlado com regras de segurança.
   - 5 min: Feedback pedagógico e encerramento.
3. **Respeito às Federações:**
   - Utilizar `CBJJService` (`src/core/services/cbjjService.ts`) e os dados normativos em `.gemini/knowledge/` como fonte de verdade para carências, idades por ano civil, categorias de peso e uniformes.
