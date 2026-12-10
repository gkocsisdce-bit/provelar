#!/usr/bin/env bash
# Napi mentés: adatbázis (pg_dump) és feltöltött fájlok, 14 napig megőrizve.
# A teljes szerver napi mentését a Hetzner Backups is elvégzi; ez gyors, fájlszintű visszaállítást ad.
set -euo pipefail
DIR=/var/backups/provelar
STAMP=$(date +%Y-%m-%d)
mkdir -p "$DIR"
sudo -u postgres pg_dump -Fc provelar > "$DIR/db-$STAMP.dump"
tar -czf "$DIR/files-$STAMP.tar.gz" -C /var/lib/provelar storage
chmod 640 "$DIR"/*-"$STAMP".*
find "$DIR" -type f -mtime +14 -delete
