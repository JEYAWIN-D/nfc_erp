#!/bin/bash
# =================================================================
# Dasa Smart Garments FactoryOS - PostgreSQL Restoration Script
# Platform: Hostinger VPS / Linux
# =================================================================

set -euo pipefail

if [ "$#" -lt 1 ]; then
  echo "Usage: $0 <path-to-backup-file.sql.gz> [DATABASE_URL]"
  exit 1
fi

BACKUP_FILE="$1"
TARGET_DB="${2:-${DATABASE_URL:-}}"

if [ ! -f "${BACKUP_FILE}" ]; then
  echo "ERROR: Backup archive '${BACKUP_FILE}' not found." >&2
  exit 1
fi

if [ -z "${TARGET_DB}" ]; then
  echo "ERROR: Target DATABASE_URL is not specified." >&2
  exit 1
fi

echo "================================================================="
echo "CAUTION: This will overwrite data in the target database!"
echo "Target: ${TARGET_DB}"
echo "Archive: ${BACKUP_FILE}"
echo "================================================================="
read -p "Are you sure you want to proceed with database restoration? (yes/no): " CONFIRM

if [ "${CONFIRM}" != "yes" ]; then
  echo "Restoration aborted by operator."
  exit 0
fi

echo "[$(date -u +"%Y-%m-%dT%H:%M:%SZ")] Decompressing and executing SQL restoration..."
gunzip -c "${BACKUP_FILE}" | psql "${TARGET_DB}" --single-transaction

echo "[$(date -u +"%Y-%m-%dT%H:%M:%SZ")] Database restoration completed successfully."
