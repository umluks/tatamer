# Estratégia de Fine-Tuning & Inteligência Artificial no Produto (FightCore)
<!-- Diretriz Técnica para a Fase 6 do Roadmap de Engenharia AI-Native -->

## 1. Princípio Fundamental de Decisão
> **"Não implemente tecnologias apenas por serem tendências. Fine-tuning somente quando houver casos de uso, dados adequados e resultados que justifiquem essa evolução."**

A plataforma FightCore segue a hierarquia de maturidade de IA:
1. **Prompt Engineering & Context Injection:** Suficiente para 85% das interações (orientações, formatações de saída, geração de planos de aula).
2. **RAG (pgvector no Supabase):** Essencial para precisão em regras oficiais, carências por ano civil, tabela de pontos e uniformes da CBJJ/IBJJF.
3. **Fine-Tuning:** Reservado exclusivamente para adaptação de estilo de linguagem pedagógica e raciocínio marcial avançado após validação empírica.

---

## 2. Critérios e Gatilhos para Início do Fine-Tuning
O fine-tuning só será acionado quando **todos** os seguintes critérios forem atingidos:
- [ ] **Massa Crítica de Dados:** Mínimo de 1.000 pares (Prompt + Resposta Pedagógica Ideal) aprovados por mestres faixas-pretas diplomados.
- [ ] **Insuficiência do RAG:** Constatação de que a injeção semântica de contexto via RAG não é suficiente para capturar a cadência e o jargão do tatame.
- [ ] **Estabilidade das Regras:** Nenhuma alteração pendente no livro de regras oficial da entidade de luta.
- [ ] **Justificativa de Custo/Benefício:** O modelo ajustado deve reduzir a latência de resposta ou o consumo de tokens de contexto em no mínimo 30%.

---

## 3. Formato do Dataset de Treinamento (JSONL)
Os dados curados devem seguir o padrão de Chat Completion:

```json
{"messages": [{"role": "system", "content": "Você é o FightCore Tatame Copilot. Formule treinos de Jiu-Jitsu com foco em segurança motora e progressão pedagógica oficial da CBJJ."}, {"role": "user", "content": "Monte um treino de transição de guarda para faixa branca adulto."}, {"role": "assistant", "content": "🥋 **Treino Estruturado FightCore (Fundamentos de Guarda)**:\n1. **Aquecimento (15 min):** Fugas de quadril laterais (10x cada lado), rolamento de ombro e postura em base aberta.\n2. **Técnica Central (25 min):** Raspagem de Gancho (Hook Sweep) partindo da guarda borboleta com controle de tríceps e esgrima.\n3. **Drill Situacional (15 min):** O passador tenta cruzar o joelho e o guardeiro aplica a alavanca de gancho com resistência moderada.\n4. **Rola Educativo (20 min):** Inicia na guarda borboleta; quem raspar ou passar ganha o round (3 minutos por combate).\n5. **Feedback do Mestre (5 min):** Correção do alinhamento da coluna na raspagem."}]}
```

---

## 4. Casos de Uso no Produto (IA no Tatame)

### 4.1. Tatame Copilot no PWA do Professor
- O professor digita o tema da semana (ex: *"passagem de guarda emborcando"*) e o assistente monta o cronograma de 60 minutos adaptado para a turma (Kids ou Adultos).

### 4.2. Detecção Preditiva de Risco de Evasão
- Análise semântica da frequência: alunos que faltam 3 aulas consecutivas ou reduzem a assiduidade em 50% são sinalizados para ação preventiva da recepção.

### 4.3. Auditor de Graduações e Certificados
- Validação em lote das candidaturas de graduação, checando carências mínimas de tempo e frequência antes da geração dos diplomas em PDF e pacotes ZIP.
