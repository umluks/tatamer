# Workflow: Correção de Bugs (Bug Fix)

## Protocolo de Execução
1. **Diagnóstico e Reprodução:** Identificar o cenário exato e a mensagem de erro (ex: `invalid input syntax for type uuid`).
2. **Identificação da Causa Raiz:** Isolar a linha de código e a incompatibilidade entre dados/schema.
3. **Modificação Cirúrgica:** Aplicar a alteração com menor raio de impacto (*blast radius*).
4. **Verificação de Regressão:** Garantir que fluxos adjacentes não foram afetados.
5. **Quality Gate:** Compilar com `npm run build` e validar status 0.
