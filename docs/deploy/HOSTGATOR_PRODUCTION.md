# Guia de Publicação em Produção — HostGator (`tatamer.com.br`)

## 1. Política de Branch Única para Produção

* **Branch oficial de produção:** `production-hostgator`
* O workflow [.github/workflows/deploy-production-hostgator.yml](file:///g:/Meu%20Drive/GitHub-Lucas/TATAMER/.github/workflows/deploy-production-hostgator.yml) possui trava explícita (`github.ref == 'refs/heads/production-hostgator'`) para garantir que **apenas** a branch `production-hostgator` publique em produção.
* A branch `main` permanece apenas para integração e CI ([.github/workflows/ci.yml](file:///g:/Meu%20Drive/GitHub-Lucas/TATAMER/.github/workflows/ci.yml)).

---

## 2. Configuração de DNS (`tatamer.com.br`)

No painel DNS da HostGator (ou Registro.br / Cloudflare, se utilizado):

| Tipo  | Nome / Host | Valor / Destino             | TTL  |
|-------|-------------|-----------------------------|------|
| `A`   | `@`         | `<IP_PUBLICO_HOSTGATOR>`    | 300  |
| `A`   | `www`       | `<IP_PUBLICO_HOSTGATOR>`    | 300  |
| `A`   | `*`         | `<IP_PUBLICO_HOSTGATOR>`    | 300  |

> O registro curinga (`*`) habilita subdomínios multi-tenant (ex.: `academia.tatamer.com.br`) caso utilizados no roteamento.

---

## 3. GitHub Secrets e Variables Obrigatórios

No repositório GitHub (**Settings → Secrets and variables → Actions**):

### Secrets (obrigatórios)
* `HOSTGATOR_HOST`: IP ou hostname SSH do servidor HostGator
* `HOSTGATOR_USER`: usuário SSH/cPanel da HostGator
* `HOSTGATOR_SSH_KEY`: chave privada SSH (OpenSSH) autorizada no servidor
* `HOSTGATOR_PORT`: porta SSH (ex.: `22` ou `2222` na HostGator compartilhada)
* `HOSTGATOR_DEPLOY_PATH`: caminho absoluto da aplicação no servidor (ex.: `/home/usuario/tatamer-app` ou `/var/www/tatamer`)
* `NEXT_PUBLIC_SUPABASE_URL`: URL do projeto Supabase de produção
* `NEXT_PUBLIC_SUPABASE_ANON_KEY`: chave `anon` do Supabase de produção
* `SUPABASE_SERVICE_ROLE_KEY`: chave `service_role` do Supabase de produção
* `JWT_SECRET`: segredo JWT de produção (mín. 32 caracteres)

### Variables (opcionais — já possuem padrão)
* `NEXT_PUBLIC_APP_URL`: `https://tatamer.com.br`
* `NEXT_PUBLIC_ROOT_DOMAIN`: `tatamer.com.br`
* `HOSTGATOR_DEPLOY_MODE`: `auto` (ou force `docker`, `pm2` ou `passenger`)

---

## 4. Configuração no Servidor HostGator

1. Copie `.env.production.example` para `.env` dentro de `HOSTGATOR_DEPLOY_PATH` e preencha os valores reais.
2. **Proxy Reverso (VPS Nginx/Apache) para porta `3000`:**
   * Encaminhe `https://tatamer.com.br` e `https://www.tatamer.com.br` para `http://127.0.0.1:3000` (use o modelo [nginx-tatamer.conf.example](file:///g:/Meu%20Drive/GitHub-Lucas/TATAMER/scripts/deploy/nginx-tatamer.conf.example) ou [htaccess-cpanel.example](file:///g:/Meu%20Drive/GitHub-Lucas/TATAMER/scripts/deploy/htaccess-cpanel.example)).
   * Ative SSL (AutoSSL / Let's Encrypt).
3. **Gerador de Chave SSH e `JWT_SECRET`:**
   * Execute `powershell -ExecutionPolicy Bypass -File scripts/deploy/prepare-github-secrets.ps1` localmente para gerar o par de chaves SSH de deploy e um `JWT_SECRET` forte.
3. **Se usar cPanel Git Version Control:**
   * Aponte o repositório para a branch `production-hostgator`. O arquivo `.cpanel.yml` automatiza a atualização e o reinício via Passenger (`tmp/restart.txt`).
4. **Validação pós-deploy:**
   * Acesse `https://tatamer.com.br/api/health` e confirme `"status": "ok"`.
