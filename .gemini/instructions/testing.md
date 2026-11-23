# Diretrizes de Testes & Validação — FightCore

## 1. Pirâmide de Validação
- **Verificação Estática:** TypeScript e ESLint como primeira barreira contra erros de sintaxe e tipos.
- **Harness de Segurança:** Testes contínuos em `scripts/harness/validate-rls-isolation.ts` para atestar a inviolabilidade do multi-tenancy.
- **AI Evaluation:** Testes de acurácia em `scripts/harness/eval-ai-agent.ts` para verificar respostas do Tatame Copilot.

## 2. Critérios de Aceitação Obrigatórios
- O comando de build de produção (`npm run build`) deve passar com código de saída 0 antes de qualquer conclusão de tarefa.
- Nenhuma modificação deve causar regressão nas 29 rotas já mapeadas.
