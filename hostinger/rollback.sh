#!/bin/bash
# ==============================================================================
# Hostinger Instant Rollback Script
# Usage: ./hostinger/rollback.sh [optional_target_commit_hash]
# ==============================================================================

set -e

APP_DIR="/var/www/factoryos"
BACKUP_DIR="/var/backups/factoryos"

cd "$APP_DIR"

if [ -n "$1" ]; then
    TARGET_COMMIT="$1"
elif [ -f "$BACKUP_DIR/last_commit.txt" ]; then
    TARGET_COMMIT=$(cat "$BACKUP_DIR/last_commit.txt")
else
    echo "ERROR: No target commit specified and no backup record found!"
    exit 1
fi

echo "========================================================"
echo " Initiating Emergency Rollback to: $TARGET_COMMIT"
echo "========================================================"

# Reset git state
git checkout -f "$TARGET_COMMIT"

# Rebuild backend
cd "$APP_DIR/Backend"
npm ci --omit=dev
npx prisma generate
npm run build

# Rebuild frontend
cd "$APP_DIR/frontend"
npm ci
npm run build

# Reload PM2 processes
cd "$APP_DIR/Backend"
pm2 reload ecosystem.config.js --env production
pm2 save

echo "========================================================"
echo " Rollback completed successfully to commit $TARGET_COMMIT!"
echo "========================================================"
