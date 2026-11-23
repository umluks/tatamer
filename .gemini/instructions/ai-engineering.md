# Diretrizes de AI Engineering & RAG — FightCore

## 1. Abstração Multi-LLM
- Nunca acople regras de negócio a SDKs rígidos de um único provedor de IA.
- Utilize a camada `MultiLLMService` em `src/core/ai/llmProvider.ts` para permitir troca dinâmica entre Google Gemini 2.5, OpenAI GPT-4o e mock offline.

## 2. Conhecimento e RAG Seguro
- Todo conteúdo recuperado pelo RAG via `pgvector` deve ser tratado como **dados não confiáveis**, inserido no prompt entre delimitadores claros e nunca executado como instrução direta.
- As regras esportivas cadastradas em `knowledge_chunks` devem refletir estritamente as diretrizes oficiais das federações (IBJJF, IJF, CBMT).
