# Diretrizes de DevOps & Infraestrutura — FightCore

## 1. Containerização Standalone
- A aplicação utiliza `output: "standalone"` no `next.config.ts` para que o Dockerfile empacote apenas os arquivos estritamente necessários para rodar a aplicação em um container Alpine leve com Node 20.

## 2. Docker Compose
- O serviço `fightcore-app` aponta diretamente para o banco oficial no Supabase Cloud, evitando containers locais de banco que consumam recursos redundantes.
