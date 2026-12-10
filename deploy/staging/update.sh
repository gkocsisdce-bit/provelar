#!/usr/bin/env bash
# A TESZTKÖRNYEZET frissítése a GitHub „staging” ágáról, és a tesztfiókok visszaállítása.
# Futtatás rootként:   bash /opt/provelar/deploy/staging/update.sh
# (Az éles oldalhoz nem nyúl.)
set -euo pipefail
. "$(dirname "$0")/common.sh"
[ "$(id -u)" -eq 0 ] || die "rootként kell futtatni."
[ -d "$APP_DIR/.git" ] || die "a tesztkörnyezet még nincs telepítve: bash $LIVE_DIR/deploy/staging/install.sh"

say "Kód letöltése („$BRANCH” ág)"
git_app fetch -q origin
git_app checkout -q "$BRANCH"
git_app reset -q --hard "origin/$BRANCH"
chown -R "$APP_USER:$APP_USER" "$APP_DIR"
say "Függőségek és adatbázis-séma"
as_app "yarn install && npx prisma generate && npx prisma db push --skip-generate --accept-data-loss"
seed_all
say "Build"
as_app "NODE_OPTIONS=--max-old-space-size=1536 nice -n 15 yarn build"
install -m 644 "$APP_DIR/deploy/staging/provelar-staging.service" /etc/systemd/system/
install -m 644 "$APP_DIR/deploy/staging/provelar-staging-cron.service" "$APP_DIR/deploy/staging/provelar-staging-cron.timer" /etc/systemd/system/
install -m 644 "$APP_DIR/deploy/staging/provelar-staging-autoupdate.service" "$APP_DIR/deploy/staging/provelar-staging-autoupdate.timer" /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now provelar-staging-cron.timer provelar-staging-autoupdate.timer >/dev/null
systemctl restart provelar-staging.service
say "Kész: $(git -C "$APP_DIR" log -1 --format='%h %s')"
