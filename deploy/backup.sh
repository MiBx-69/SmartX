#!/usr/bin/env bash
# ============================================================
# Smart Exchange — Automated PostgreSQL Backup
# Installed by setup.sh to run daily at 02:00 via cron.
# Manual run: bash /opt/smartexchange/deploy/backup.sh
# ============================================================
set -euo pipefail

APP_DIR="/opt/smartexchange"
BACKUP_DIR="/opt/backups/smartexchange"
KEEP_DAYS=7

# Load env vars (POSTGRES_USER, POSTGRES_DB)
if [ -f "$APP_DIR/.env" ]; then
    # shellcheck disable=SC1091
    set -a; source "$APP_DIR/.env"; set +a
else
    echo "[$(date -Iseconds)] ERROR: $APP_DIR/.env not found" >&2
    exit 1
fi

DATE=$(date +%Y-%m-%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/db-$DATE.sql.gz"

mkdir -p "$BACKUP_DIR"

echo "[$(date -Iseconds)] Starting backup → $BACKUP_FILE"

# Dump and compress
docker exec smartx_postgres pg_dump \
    -U "$POSTGRES_USER" \
    -d "$POSTGRES_DB" \
    --no-password \
    | gzip > "$BACKUP_FILE"

# Verify backup is non-empty
if [ -s "$BACKUP_FILE" ]; then
    SIZE=$(du -sh "$BACKUP_FILE" | cut -f1)
    echo "[$(date -Iseconds)] Backup OK: $SIZE"
else
    echo "[$(date -Iseconds)] ERROR: backup file is empty, removing" >&2
    rm -f "$BACKUP_FILE"
    exit 1
fi

# Prune backups older than KEEP_DAYS
PRUNED=$(find "$BACKUP_DIR" -name "db-*.sql.gz" -mtime +"$KEEP_DAYS" -print -delete | wc -l)
[ "$PRUNED" -gt 0 ] && echo "[$(date -Iseconds)] Pruned $PRUNED old backup(s)"

echo "[$(date -Iseconds)] Done"
