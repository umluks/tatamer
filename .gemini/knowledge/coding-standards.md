# Base de Conhecimento: Padrões de Código

## TypeScript & Next.js
- Proibido uso do tipo `any` sem justificativa técnica explícita.
- Importações devem utilizar o alias `@/` apontando para a pasta `src/`.
- Componentes com estado ou interações no cliente devem iniciar com `"use client"`.
- Handlers de API devem exportar explicitamente `export const dynamic = "force-dynamic";` quando lidarem com cookies de sessão ou parâmetros de query dinâmicos.
