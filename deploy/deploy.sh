#!/usr/bin/env bash
# ============================================================
# Smart Exchange — build & deploy (all-Docker stack, Fedora)
# Run from the repo root:  sudo bash deploy/deploy.sh
#
# Idempotent — use for first deploy and every subsequent update.
# Prerequisites (one-time): run deploy/setup.sh first.
# ============================================================
set -euo pipefail

APP_DIR="/opt/smartexchange"
COMPOSE="docker compose -f docker-compose.prod.yml"

cd "$APP_DIR"

if [ ! -f ".env" ]; then
    echo "ERROR: .env not found. Copy and fill in your secrets:"
    echo "  cp .env.example .env && nano .env"
    exit 1
fi

echo "==> [1/4] Pulling latest code"
git pull --ff-only

echo "==> [2/4] Building Docker images"
$COMPOSE build

echo "==> [3/4] Starting all containers"
$COMPOSE up -d --remove-orphans

echo "==> [4/4] Waiting for backend to be healthy"
echo -n "    "
for i in $(seq 1 30); do
    if docker exec smartx_backend wget -qO- http://localhost:4000/api/v1/health 2>/dev/null; then
        echo ""
        echo "    backend ready"
        break
    fi
    if [ "$i" -eq 30 ]; then
        echo ""
        echo "ERROR: backend did not become healthy after 150s. Check logs:"
        echo "  docker logs smartx_backend --tail=50"
        exit 1
    fi
    echo -n "."
    sleep 5
done

echo ""
echo "✓ Deploy complete."
echo ""
echo "  Container status:  docker compose -f docker-compose.prod.yml ps"
echo "  Frontend logs:     docker logs smartx_frontend -f"
echo "  Backend logs:      docker logs smartx_backend -f"
echo "  Seed DB (1st run): docker exec smartx_backend npm run db:seed"
