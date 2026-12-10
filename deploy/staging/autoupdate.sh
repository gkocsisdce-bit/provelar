#!/usr/bin/env bash
# A TESZTKÖRNYEZET önfrissítése: 5 percenként megnézi, van-e új kód a GitHub „staging” ágán,
# és ha van, frissít (update.sh). Ha nincs változás, csak egy kis lekérdezés fut.
# Az éles oldalt NEM frissíti – az továbbra is kézzel megy (deploy/update.sh).
set -euo pipefail
. "$(dirname "$0")/common.sh"
[ -d "$APP_DIR/.git" ] || exit 0

exec 9>/run/provelar-staging-update.lock
flock -n 9 || exit 0   # ha épp fut egy frissítés, most kihagyjuk

git_app fetch -q origin "$BRANCH"
LOCAL=$(git -C "$APP_DIR" rev-parse HEAD)
REMOTE=$(git -C "$APP_DIR" rev-parse "origin/$BRANCH")
[ "$LOCAL" = "$REMOTE" ] && exit 0

echo "Új kód a tesztkörnyezethez: $(git -C "$APP_DIR" log -1 --format='%h %s' "origin/$BRANCH")"
# A friss update.sh-t futtatjuk (a letöltött kódból), alacsony prioritással.
git_app checkout -q "$BRANCH"
git_app reset -q --hard "origin/$BRANCH"
nice -n 15 ionice -c3 bash "$APP_DIR/deploy/staging/update.sh"
