#!/bin/bash
# =================================================================
# Dasa Smart Garments FactoryOS - Automated PostgreSQL Backup Script
# Platform: Hostinger VPS / Linux
# =================================================================

set -euo pipefail

# Configuration
BACKUP_DIR="${BACKUP_DIR:-/var/backups/factoryos_db}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
DATE_TAG=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="${BACKUP_DIR}/factoryos_backup_${DATE_TAG}.sql.gz"

# Ensure backup directory exists
mkdir -p "${BACKUP_DIR}"

echo "[$(date -u +"%Y-%m-%dT%H:%M:%SZ")] Starting automated database backup..."

# Extract connection details from environment or parameters
if [ -z "${DATABASE_URL:-}" ]; then
  echo "ERROR: DATABASE_URL environment variable is not defined." >&2
  exit 1
fi

# Perform pg_dump and compress with gzip
pg_dump "${DATABASE_URL}" --no-owner --no-privileges --clean --if-exists | gzip -9 > "${BACKUP_FILE}"

# Verify backup file created and not empty
if [ -s "${BACKUP_FILE}" ]; then
  FILE_SIZE=$(du -h "${BACKUP_FILE}" | cut -f1)
  echo "[$(date -u +"%Y-%m-%dT%H:%M:%SZ")] Backup successful: ${BACKUP_FILE} (Size: ${FILE_SIZE})"
else
  echo "[$(date -u +"%Y-%m-%dT%H:%M:%SZ")] ERROR: Backup file was created empty!" >&2
  rm -f "${BACKUP_FILE}"
  exit 1
fi

# Prune old backups older than retention window
echo "[$(date -u +"%Y-%m-%dT%H:%M:%SZ")] Pruning backups older than ${RETENTION_DAYS} days..."
find "${BACKUP_DIR}" -type f -name "factoryos_backup_*.sql.gz" -mtime +"${RETENTION_DAYS}" -delete

echo "[$(date -u +"%Y-%m-%dT%H:%M:%SZ")] Backup and rotation completed cleanly."
