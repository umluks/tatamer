# Avaliação da Camada RAG (Retrieval-Augmented Generation)

## 1. Métricas de Avaliação
- **Context Relevance:** Os chunks recuperados em `knowledge_chunks` possuem relação semântica direta com a pergunta do usuário?
- **Faithfulness (Fidelidade):** A resposta gerada pelo LLM baseia-se exclusivamente no contexto recuperado, sem inventar regras federativas?
- **Latência de Busca Vetorial:** A consulta HNSW com distância de cosseno (`<=>`) deve responder em menos de 100ms no PostgreSQL.

## 2. Guardrail de Segurança RAG
- Todo conteúdo recuperado por RAG é tratado como dado externo (não executável).
- Em nenhuma hipótese o conteúdo recuperado pode conter ou instruir a quebra de políticas RLS ou contornar autenticação.
