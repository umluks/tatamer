# ⚠️ FIGHTCORE — TECHNICAL DEBT & RISK INVENTORY
**Mapeamento de Dívidas Técnicas, Riscos e Ações Mitigadoras**

---

## 1. Inventário de Débitos Técnicos Identificados

| ID | Área | Descrição do Débito | Impacto | Ação Mitigadora Proposta |
|---|---|---|---|---|
| **TD-01** | Testes | Ausência de suíte formal de testes automatizados com execução contínua (ex: Vitest / Playwright). | Médio | Implantar Vitest para testes unitários dos Core Services e Harness RLS. |
| **TD-02** | Tipagem | Algumas chamadas ao Supabase utilizam `.select("*")` sem tipos gerados automaticamente (`Database` type). | Baixo | Gerar tipos TypeScript estritos do banco de dados via Supabase CLI. |
| **TD-03** | Storage | Upload de imagem de logotipo atualmente armazena Data URL (Base64) diretamente no JSON de identidade visual. | Baixo | Adicionar integração opcional com Supabase Storage Bucket para arquivos grandes. |
| **TD-04** | Notificações | Push Notifications e e-mails transacionais ainda operam em modo in-app/mock. | Baixo | Configurar Web Push API nativa no Service Worker e integração com Resend/SendGrid. |

---

## 2. Riscos Arquiteturais Monitorados
1. **Conexões com PostgreSQL:** O Next.js Serverless pode abrir muitas conexões simultâneas se queries forem executadas sem connection pooler. O uso do Supabase PostgREST atenua esse risco.
2. **Armazenamento de Base64:** Imagens muito pesadas no JSON podem inflar o tamanho das linhas no PostgreSQL. O limitador de 5MB imposto no frontend mitiga essa ocorrência.
