# Padrões de Desenvolvimento — FightCore

## 1. Padrões de Código Next.js e React
- Utilize estritamente tipagem TypeScript em todos os arquivos.
- Separe componentes visuais (UI) da lógica de negócios e chamadas de dados.
- Server Components devem ser a escolha padrão; use `"use client"` apenas onde houver estado (`useState`), efeitos (`useEffect`) ou interações do usuário.
- Utilize classes utilitárias do Tailwind CSS e combine classes dinâmicas usando o utilitário `cn` (`clsx` + `tailwind-merge`).

## 2. Padrões de APIs e Backend
- Todas as rotas de API em `src/app/api/` devem validar a entrada de dados com schemas Zod.
- Tratamento explícito de exceções: retorne mensagens de erro claras e status HTTP semânticos (400, 401, 403, 404, 500).
- Lógica de persistência e regras de negócio devem residir em `src/core/services/`.
