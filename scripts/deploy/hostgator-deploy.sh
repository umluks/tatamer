#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# TATAMER — Script de Deploy em Produção (HostGator / tatamer.com.br)
# Suporta automaticamente:
#   1) Docker Compose (VPS/Dedicado)
#   2) PM2 + Node.js standalone (VPS/cPanel com SSH)
#   3) CloudLinux Passenger / cPanel Node.js App (tmp/restart.txt)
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
  echo "[TATAMER] ERRO: Arquivo .env não encontrado em $APP_DIR. Copie .env.production.example para .env e preencha os segredos."
  exit 1
fi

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

run_passenger_deploy() {
  echo "[TATAMER] Sinalizando reinício para CloudLinux Passenger (cPanel)..."
  mkdir -p tmp
  touch tmp/restart.txt
}

if [ "$DEPLOY_MODE" = "docker" ]; then
  run_docker_deploy
elif [ "$DEPLOY_MODE" = "pm2" ]; then
  run_pm2_deploy
elif [ "$DEPLOY_MODE" = "passenger" ]; then
  run_passenger_deploy
else
  if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
    run_docker_deploy
  elif command -v pm2 >/dev/null 2>&1; then
    run_pm2_deploy
  else
    run_passenger_deploy
  fi
fi

echo "[TATAMER] Verificando healthcheck local em http://127.0.0.1:${PORT}/api/health ..."
for i in 1 2 3 4 5 6; do
  if curl -fsS "http://127.0.0.1:${PORT}/api/health" >/dev/null 2>&1; then
    echo "[TATAMER] Healthcheck OK!"
    exit 0
  fi
  sleep 3
done

echo "[TATAMER] Aviso: healthcheck local na porta ${PORT} não respondeu a tempo (se usar Passenger/cPanel, valide via https://tatamer.com.br/api/health)."
