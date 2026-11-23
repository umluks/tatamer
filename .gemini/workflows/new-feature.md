# Workflow: Desenvolvimento de Nova Funcionalidade (New Feature)

## Protocolo de Execução
1. **Análise de Requisitos (Product Owner):** Mapear critérios de aceitação e regras de negócio.
2. **Definição Arquitetural (Architect):** Avaliar se a funcionalidade exige novas tabelas com RLS ou alterações em serviços do core.
3. **Avaliação de Segurança (Security Engineer):** Validar se há risco de vazamento entre tenants ou exposição de credenciais.
4. **Implementação (Frontend & Backend):**
   - Criar/alterar serviços em `src/core/services/`.
   - Criar/alterar rotas em `src/app/api/` com validação Zod.
   - Construir interface responsiva no Next.js com Tailwind CSS.
5. **Quality Gate Obrigatório (QA Engineer):**
   - Executar `npm run build` (deve passar com código 0).
   - Validar integridade do isolamento de tenants.
6. **Sincronização de Documentação (Documentation Engineer):** Atualizar `README.md` e `docs/architecture/`.
