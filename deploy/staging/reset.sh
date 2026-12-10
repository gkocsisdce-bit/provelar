#!/usr/bin/env bash
# A TESZTKÖRNYEZET adatainak teljes törlése és a tesztfiókok újralétrehozása (tiszta lap).
# Futtatás rootként:   bash /opt/provelar/deploy/staging/reset.sh
# (Csak a tesztadatbázist törli – az éles oldalhoz nem nyúl.)
set -euo pipefail
. "$(dirname "$0")/common.sh"
[ "$(id -u)" -eq 0 ] || die "rootként kell futtatni."
grep -q '^APP_ENV=staging' "$ENV_FILE" || die "a $ENV_FILE nem tesztkörnyezeti beállítás – megállok."
grep -q "/$DB_NAME\$" <(grep '^DATABASE_URL=' "$ENV_FILE") || die "az adatbázis neve nem $DB_NAME – megállok."

say "Tesztadatok törlése"
systemctl stop provelar-staging.service
as_app "npx prisma db push --force-reset --skip-generate --accept-data-loss"
rm -rf "$DATA_DIR/storage" && mkdir -p "$DATA_DIR/storage" && chown -R "$APP_USER:$APP_USER" "$DATA_DIR"
seed_all
systemctl start provelar-staging.service
say "Kész: tiszta tesztkörnyezet, alap tesztfiókokkal."
