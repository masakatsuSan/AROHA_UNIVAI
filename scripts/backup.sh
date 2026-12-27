#!/usr/bin/env bash
# AROHA Database Backup Script
# Usage: ./backup.sh [backup-name]

set -euo pipefail

BACKUP_NAME="${1:-aroha-$(date +%Y%m%d-%H%M%S)}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/aroha}"
MONGO_URI="${MONGO_URI:-mongodb://localhost:27017/aroha}"
MONGO_DB="${MONGO_DB:-aroha}"

mkdir -p "${BACKUP_DIR}"

echo "Starting backup: ${BACKUP_NAME}"
echo "Database: ${MONGO_DB}"
echo "Output: ${BACKUP_DIR}/${BACKUP_NAME}.archive"

mongodump \
  --uri="${MONGO_URI}" \
  --db="${MONGO_DB}" \
  --archive="${BACKUP_DIR}/${BACKUP_NAME}.archive" \
  --gzip \
  --quiet

if [ $? -eq 0 ]; then
  SIZE=$(du -h "${BACKUP_DIR}/${BACKUP_NAME}.archive" | cut -f1)
  echo "Backup completed successfully: ${BACKUP_NAME}.archive (${SIZE})"
  
  # Create checksum
  sha256sum "${BACKUP_DIR}/${BACKUP_NAME}.archive" > "${BACKUP_DIR}/${BACKUP_NAME}.sha256"
  echo "Checksum saved to ${BACKUP_DIR}/${BACKUP_NAME}.sha256"
else
  echo "Backup failed!"
  exit 1
fi

# Cleanup old backups (keep last 30 days)
find "${BACKUP_DIR}" -name "aroha-*.archive" -mtime +30 -delete
find "${BACKUP_DIR}" -name "aroha-*.sha256" -mtime +30 -delete
echo "Old backups cleaned up"
