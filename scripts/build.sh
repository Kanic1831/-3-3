#!/bin/bash
set -Eeuo pipefail

COZE_WORKSPACE_PATH="${COZE_WORKSPACE_PATH:-$(pwd)}"

cd "${COZE_WORKSPACE_PATH}"

echo "Installing dependencies..."
pnpm install --prefer-frozen-lockfile --prefer-offline --loglevel debug --reporter=append-only

echo "Loading environment variables..."
if [ -f .env ]; then
  export $(cat .env | grep -v '^#' | xargs)
fi

echo "Running database migrations..."
npx drizzle-kit push

echo "Initializing database with knowledge base data..."
npx tsx scripts/init-database-direct.ts || echo "Warning: Database initialization failed or already initialized"

echo "Building the project..."
npx next build

echo "Build completed successfully!"