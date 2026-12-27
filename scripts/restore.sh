#!/usr/bin/env bash
# AROHA Database Restore Script
# Usage: ./restore.sh <backup-file.archive>

set -euo pipefail

BACKUP_FILE="${1:-}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/aroha}"
MONGO_URI="${MONGO_URI:-mongodb://localhost:27017/aroha}"
MONGO_DB="${MONGO_DB:-aroha}"

if [ -z "${BACKUP_FILE}" ]; then
  echo "Usage: $0 <backup-file.archive>"
  echo "Available backups:"
  ls -lh "${BACKUP_DIR}"/aroha-*.archive 2>/dev/null || echo "No backups found"
  exit 1
fi

FULL_PATH="${BACKUP_DIR}/${BACKUP_FILE}"

if [ ! -f "${FULL_PATH}" ]; then
  echo "Backup file not found: ${FULL_PATH}"
  exit 1
fi

# Verify checksum if exists
if [ -f "${FULL_PATH}.sha256" ]; then
  echo "Verifying checksum..."
  sha256sum -c "${FULL_PATH}.sha256"
  if [ $? -ne 0 ]; then
    echo "Checksum verification failed!"
    exit 1
  fi
  echo "Checksum verified"
fi

echo "Restoring from: ${FULL_PATH}"
echo "Target database: ${MONGO_DB}"

# Confirm before proceeding
read -p "This will REPLACE the current database. Continue? (yes/no): " CONFIRM
if [ "${CONFIRM}" != "yes" ]; then
  echo "Restore cancelled"
  exit 1
fi

mongorestore \
  --uri="${MONGO_URI}" \
  --db="${MONGO_DB}" \
  --archive="${FULL_PATH}" \
  --gzip \
  --drop \
  --quiet

if [ $? -eq 0 ]; then
  echo "Restore completed successfully"
else
  echo "Restore failed!"
  exit 1
fi
