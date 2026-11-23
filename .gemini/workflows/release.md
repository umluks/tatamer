# Workflow: Publicação e Release (Release Protocol)

## Protocolo de Execução
1. **Verificação de Integridade:** Confirmar que o build de produção (`npm run build`) compila todas as rotas com código 0.
2. **Auditoria de Variáveis de Ambiente:** Conferir que `.env.local` e o container Docker apontam para o Supabase Cloud oficial.
3. **Container Standalone:** Testar a construção da imagem Docker com `docker compose up --build`.
4. **Validação de Produção:** Testar a resposta da rota raiz (`/`), cadastro (`/cadastrar-academia`) e Super Admin (`/super-admin`).
