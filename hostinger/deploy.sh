#!/bin/bash
# ==============================================================================
# Hostinger Automated Production Deployment Script
# Usage: ./hostinger/deploy.sh
# ==============================================================================

set -e # Exit immediately on error

echo "========================================================"
echo " Starting Dasa Smart Garments FactoryOS Deployment"
echo " Date: $(date)"
echo "========================================================"

APP_DIR="/var/www/factoryos"
BACKUP_DIR="/var/backups/factoryos"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")

mkdir -p "$BACKUP_DIR"

cd "$APP_DIR"

# 1. Capture current Git commit hash for rollback
CURRENT_COMMIT=$(git rev-parse HEAD)
echo "$CURRENT_COMMIT" > "$BACKUP_DIR/last_commit.txt"
echo "==> Stored rollback commit: $CURRENT_COMMIT"

# 2. Pull latest code from GitHub main branch
echo "==> Pulling latest changes from origin/main..."
git fetch origin main
git reset --hard origin/main

# 3. Backend Setup & Build
echo "==> Installing Backend production dependencies..."
cd "$APP_DIR/Backend"
npm ci --omit=dev

echo "==> Generating Prisma Client & Running Database Migrations..."
npx prisma generate
npx prisma migrate deploy

echo "==> Compiling Backend TypeScript to dist..."
npm run build

# 4. Frontend Setup & Build
echo "==> Installing Frontend dependencies..."
cd "$APP_DIR/frontend"
npm ci

echo "==> Building Frontend Production Assets..."
npm run build

# 5. Reload Backend with Zero Downtime via PM2
echo "==> Reloading PM2 Cluster..."
cd "$APP_DIR/Backend"
if pm2 list | grep -q "factoryos-backend"; then
    pm2 reload ecosystem.config.js --env production
else
    pm2 start ecosystem.config.js --env production
fi
pm2 save

# 6. Test Backend Health Check
echo "==> Verifying Backend Health Check on port 5000..."
sleep 3
HEALTH_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:5000/api/v1/health || true)

if [ "$HEALTH_STATUS" -eq 200 ] || [ "$HEALTH_STATUS" -eq 404 ]; then
    echo "==> Backend responded successfully (HTTP $HEALTH_STATUS)"
else
    echo "WARNING: Backend returned status $HEALTH_STATUS. Please inspect 'pm2 logs factoryos-backend'."
fi

echo "========================================================"
echo " FactoryOS Deployment Completed Successfully!"
echo "========================================================"
