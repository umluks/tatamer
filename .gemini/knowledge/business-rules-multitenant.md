# Regras de Negócio Multi-Tenant & Planos SaaS (FightCore)
<!-- Documento de Conhecimento RAG para Indexação e Recuperação Semântica -->

## 1. Princípio Fundamental de Isolamento
1. Cada academia funciona como um silo independente. Nenhum dado, relatório, fatura, aluno, professor ou técnica pode ser visualizado ou modificado por usuários de outro tenant.
2. O super-administrador geral é a única entidade com visibilidade transversal de métricas globais e aprovação de novas academias.

## 2. Planos de Assinatura SaaS
- **Plano Starter (R$ 149/mês):**
  - Até 60 alunos ativos.
  - Até 3 professores cadastrados.
  - Landing page pública própria e PWA instalável.
  - Chamada em tatame e controle de graduações básico.
- **Plano Pro (R$ 279/mês - Mais Escolhido):**
  - Até 200 alunos ativos.
  - Até 8 professores cadastrados.
  - Tudo do Starter + Gestão Financeira com PIX Direto, CRM de Leads, Emissão de Diplomas em PDF e Biblioteca de Técnicas.
- **Plano Business (R$ 449/mês):**
  - Até 500 alunos ativos.
  - Até 20 professores cadastrados.
  - Suporte a até 3 unidades, geração de pacotes ZIP com diplomas em lote e relatórios analíticos executivos.

## 3. Fluxo de Onboarding da Academia
1. Proprietário submete formulário em `/cadastrar-academia` informando nome comercial, CNPJ/CPF, responsável, modalidade principal, plano escolhido e dados de contato.
2. A solicitação entra em fila com status `pending` visível em `/super-admin`.
3. O Super Admin revisa a candidatura e clica em **Aprovar**.
4. O sistema gera automaticamente:
   - Registro em `tenants` com slug amigável (ex: `gracie-barra-matriz`).
   - Usuário administrador da academia em `app_users` com role `tenant_admin`.
   - Vínculo em `tenant_subscriptions` com o plano selecionado.
   - Modalidades e faixas padrão pré-configuradas.
   - Landing page imediata em `/academia/[slug]` pronta para uso.

## 4. Política de Pagamentos via PIX Direto
- A academia não paga taxa de intermediação para gateways bancários.
- A chave PIX cadastrada (CPF, CNPJ, E-mail, Celular ou Aleatória) é formatada segundo o padrão EMV BR Code do BACEN.
- As cobranças geram QR Code dinâmico ou estático com valor exato da fatura.
- A conferência de recebimento no extrato bancário e a baixa são feitas pelo gestor com 1 clique no painel admin.
