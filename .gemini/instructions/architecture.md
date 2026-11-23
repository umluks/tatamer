# Diretrizes de Arquitetura Multi-Tenant — FightCore

## 1. Princípio do Isolamento Sagrado
Cada academia cliente (Tenant) opera como uma entidade isolada. 
- Alunos, professores, turmas, frequências, graduações, faturas financeiras e leads de uma academia **NUNCA** podem ser acessados por outra academia.
- O `tenant_id` **nunca** é aceito cegamente a partir do payload de requisição do usuário; ele deve ser extraído do contexto autenticado da sessão ou do slug resolvido e validado no servidor.

## 2. Padrão Clean Architecture
- **`src/core/services/`**: Camada de domínio contendo a lógica de negócios pura, sem acoplamento direto com o framework HTTP.
- **`src/app/api/`**: Camada de transporte (Next.js Route Handlers) responsável por validação de entrada, extração de tenant e orquestração de respostas HTTP.
- **`src/app/academia/[slug]/`**: Camada de apresentação das academias, com layouts adaptados à identidade visual do tenant.
- **`src/lib/`**: Utilitários de infraestrutura (Supabase client, gerador PIX EMV BACEN, formatadores).
