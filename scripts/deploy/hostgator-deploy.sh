#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# TATAMER — Script de Deploy em Produção (HostGator / tatamer.com.br)
# Suporta automaticamente:
#   1) Docker Compose (VPS/Dedicado)
#   2) PM2 + Node.js standalone (VPS/cPanel com SSH)
#   3) cPanel Compartilhado sem Setup Node.js App (Node standalone + .htaccess)
# ==============================================================================

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
DEPLOY_MODE="${DEPLOY_MODE:-auto}"
PORT="${PORT:-3000}"

cd "$APP_DIR"

echo "[TATAMER] Iniciando deploy em $APP_DIR (modo: $DEPLOY_MODE)..."

if [ ! -f ".env" ] && [ -f ".env.local" ]; then
  echo "[TATAMER] Aviso: usando .env.local como .env de produção."
  cp .env.local .env
fi

if [ ! -f ".env" ]; then
  echo "[TATAMER] ERRO: Arquivo .env não encontrado em $APP_DIR."
  exit 1
fi

find_or_install_node() {
  if command -v node >/dev/null 2>&1; then
    command -v node
    return 0
  fi

  for candidate in \
    /opt/cpanel/ea-nodejs22/bin/node \
    /opt/cpanel/ea-nodejs20/bin/node \
    /usr/local/bin/node \
    "$HOME/.tatamer-node/bin/node"; do
    if [ -x "$candidate" ]; then
      echo "$candidate"
      return 0
    fi
  done

  echo "[TATAMER] Node.js não encontrado no servidor. Instalando Node.js v22 em $HOME/.tatamer-node ..." >&2
  mkdir -p "$HOME/.tatamer-node"
  curl -fsSL "https://nodejs.org/dist/v22.14.0/node-v22.14.0-linux-x64.tar.xz" -o /tmp/node-v22.tar.xz
  tar -xJf /tmp/node-v22.tar.xz --strip-components=1 -C "$HOME/.tatamer-node"
  rm -f /tmp/node-v22.tar.xz
  echo "$HOME/.tatamer-node/bin/node"
}

configure_cpanel_htaccess() {
  local target_dirs=("$HOME/tatamer.com.br" "$HOME/public_html")
  for pub_dir in "${target_dirs[@]}"; do
    if [ ! -d "$pub_dir" ]; then
      continue
    fi

    local htaccess="$pub_dir/.htaccess"
    if [ -f "$htaccess" ] && grep -q "127.0.0.1:${PORT}" "$htaccess" 2>/dev/null; then
      echo "[TATAMER] .htaccess em $pub_dir já configurado para porta ${PORT}."
      continue
    fi

    if [ -f "$htaccess" ]; then
      cp "$htaccess" "${htaccess}.bak.$(date +%Y%m%d%H%M%S)"
    fi

    echo "[TATAMER] Configurando proxy reverso em $htaccess para 127.0.0.1:${PORT}..."
    cat > "$htaccess" <<EOF
RewriteEngine On
RewriteCond %{HTTPS} !=on
RewriteRule ^(.*)$ https://%{HTTP_HOST}/\$1 [R=301,L]
RewriteRule ^(.*)$ http://127.0.0.1:${PORT}/\$1 [P,L]
EOF
  done
}

run_docker_deploy() {
  echo "[TATAMER] Executando deploy via Docker Compose (docker-compose.prod.yml)..."
  docker compose -f docker-compose.prod.yml up -d --build --remove-orphans
}

run_pm2_deploy() {
  echo "[TATAMER] Executando deploy via PM2 (server.js standalone)..."
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a

  if pm2 describe tatamer-prod >/dev/null 2>&1; then
    pm2 restart tatamer-prod --update-env
  else
    PORT="$PORT" HOSTNAME="0.0.0.0" NODE_ENV="production" pm2 start server.js --name tatamer-prod
  fi
  pm2 save
}

run_standalone_daemon_deploy() {
  echo "[TATAMER] Executando deploy Node.js standalone em background..."
  local node_bin
  node_bin="$(find_or_install_node)"
  echo "[TATAMER] Usando Node.js: $node_bin ($("$node_bin" -v))"

  set -a
  # shellcheck disable=SC1091
  source .env
  set +a

  if [ -f "$APP_DIR/tatamer.pid" ]; then
    local old_pid
    old_pid="$(cat "$APP_DIR/tatamer.pid" || true)"
    if [ -n "$old_pid" ] && kill -0 "$old_pid" 2>/dev/null; then
      echo "[TATAMER] Encerrando processo anterior (PID $old_pid)..."
      kill "$old_pid" || true
      sleep 2
    fi
  fi

  PORT="$PORT" HOSTNAME="127.0.0.1" NODE_ENV="production" \
    nohup "$node_bin" "$APP_DIR/server.js" > "$APP_DIR/tatamer.log" 2>&1 < /dev/null &
  echo $! > "$APP_DIR/tatamer.pid"
  echo "[TATAMER] Processo iniciado com PID $(cat "$APP_DIR/tatamer.pid")."

  configure_cpanel_htaccess
}

if [ "$DEPLOY_MODE" = "docker" ]; then
  run_docker_deploy
elif [ "$DEPLOY_MODE" = "pm2" ]; then
  run_pm2_deploy
elif [ "$DEPLOY_MODE" = "standalone" ] || [ "$DEPLOY_MODE" = "passenger" ]; then
  run_standalone_daemon_deploy
else
  if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
    run_docker_deploy
  elif command -v pm2 >/dev/null 2>&1; then
    run_pm2_deploy
  else
    run_standalone_daemon_deploy
  fi
fi

echo "[TATAMER] Verificando healthcheck local em http://127.0.0.1:${PORT}/api/health ..."
for i in 1 2 3 4 5 6; do
  if curl -fsS "http://127.0.0.1:${PORT}/api/health" >/dev/null 2>&1; then
    echo "[TATAMER] Healthcheck local OK!"
    exit 0
  fi
  sleep 3
done

echo "[TATAMER] ERRO: Healthcheck local na porta ${PORT} falhou. Últimas linhas do log:"
tail -n 30 "$APP_DIR/tatamer.log" 2>/dev/null || true
exit 1
