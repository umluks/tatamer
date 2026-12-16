# Guia de Publicação em Produção (`tatamer.com.br`)

## 1. Política de Branch Única para Produção

* **Branch oficial de produção:** `production-hostgator`
* Tanto o [render.yaml](file:///g:/Meu%20Drive/GitHub-Lucas/TATAMER/render.yaml) quanto o workflow [.github/workflows/deploy-production-hostgator.yml](file:///g:/Meu%20Drive/GitHub-Lucas/TATAMER/.github/workflows/deploy-production-hostgator.yml) possuem trava explícita para que **somente** a branch `production-hostgator` publique em produção (`https://tatamer.com.br`).
* A branch `main` permanece apenas para integração e CI ([.github/workflows/ci.yml](file:///g:/Meu%20Drive/GitHub-Lucas/TATAMER/.github/workflows/ci.yml)).

---

## 2. Arquitetura de Produção (Render + DNS HostGator)

* **Aplicação (Next.js 16 + Docker):** hospedada no **Render** usando o [Dockerfile](file:///g:/Meu%20Drive/GitHub-Lucas/TATAMER/Dockerfile) e o blueprint [render.yaml](file:///g:/Meu%20Drive/GitHub-Lucas/TATAMER/render.yaml).
* **Domínio e E-mails (`tatamer.com.br`):** mantidos na **HostGator** (`MX`, `SPF`, `DKIM`), com apontamento DNS para o Render:

| Tipo    | Nome / Host | Valor / Destino          |
| :---    | :---        | :---                     |
| `A`     | `@`         | `216.24.57.1`            |
| `CNAME` | `www`       | `www.tatamer.onrender.com` *(ou alvo exibido no Render)* |

---

## 3. GitHub Secrets

Em **Settings → Secrets and variables → Actions → Repository secrets**:
* `NEXT_PUBLIC_SUPABASE_URL`
* `NEXT_PUBLIC_SUPABASE_ANON_KEY`
* `SUPABASE_SERVICE_ROLE_KEY`
* `JWT_SECRET`
* `RENDER_DEPLOY_HOOK_URL` *(opcional: obtido em Render → Settings → Deploy Hook, para acionar o Render somente após os testes passarem)*

---

## 4. Validação Pós-Deploy
* Verifique o endpoint de saúde: `https://tatamer.com.br/api/health` (retorno esperado: `"status": "ok"` e `"db": "connected"`).
