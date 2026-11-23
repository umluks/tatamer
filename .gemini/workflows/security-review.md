# Workflow: Revisão de Segurança (Security Review)

## Protocolo de Execução
1. **Auditoria de Autorização:** Garantir que rotas administrativas (`/super-admin`, `/academia/[slug]/admin`) exigem sessão válida.
2. **Auditoria de Anti-Vazamento:** Verificar que chamadas às tabelas de alunos, faturas e turmas filtram por `tenant_id`.
3. **Higienização de Entradas:** Verificar se parâmetros de busca e payloads passam por validação com Zod.
4. **Proteção de Segredos:** Checar se nenhuma chave de API ou segredo de assinatura está hardcoded no código.
