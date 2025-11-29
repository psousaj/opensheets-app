#!/bin/bash

# Script wrapper para carregar variáveis de ambiente e executar migração

# Carrega .env se existir
if [ -f .env ]; then
    echo "Carregando variáveis de ambiente de .env..."
    set -a
    source .env
    set +a
fi

# Executa o script de migração
npx tsx scripts/migrate-grupos.ts
