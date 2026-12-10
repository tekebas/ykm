#!/bin/sh
# Günlük yedek: PostgreSQL dökümü + CMS görselleri. cron örneği (sunucuda, 03:40):
#   40 3 * * * cd /opt/ykm/deploy && ./backup.sh >> /var/log/ykm-backup.log 2>&1
# Yedekler kişisel veri içerir: şifreli ve erişimi kısıtlı bir yere kopyalayın (rclone/restic vb.).
# Talep imhası yedeklere de yansır: BACKUP_KEEP_DAYS geçince eski yedek silinir.
set -eu
COMPOSE="docker compose -f docker-compose.prod.yml --env-file .env.prod"
DEST="${BACKUP_DIR:-/var/backups/ykm}"
KEEP="${BACKUP_KEEP_DAYS:-14}"
STAMP="$(date +%Y%m%d-%H%M%S)"
umask 077
mkdir -p "$DEST"

$COMPOSE exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom' > "$DEST/db-$STAMP.dump"
$COMPOSE exec -T backend tar -C /app/media -czf - . > "$DEST/media-$STAMP.tar.gz"

find "$DEST" -type f -mtime +"$KEEP" -delete
echo "$(date -Is) yedek tamam: $DEST/*-$STAMP.*"
