#!/usr/bin/env bash
# ProVelar TESZTKÖRNYEZET telepítése ugyanerre a szerverre: https://staging.provelar.hu
#
# Futtatás rootként:   bash /opt/provelar/deploy/staging/install.sh
#
# Az éles oldaltól teljesen külön fut: saját kód (/opt/provelar-staging, „staging” ág),
# saját adatbázis, saját felhasználó, saját port (3001). Kimenő levelet nem küld: a levelek
# az adminban olvashatók (/admin/teszt-levelek). A belépéshez jelszó kell, keresők nem látják.
# Újrafuttatható.
set -euo pipefail
. "$(dirname "$0")/common.sh"

[ "$(id -u)" -eq 0 ] || die "rootként kell futtatni."
[ -f "$LIVE_DIR/package.json" ] || die "előbb az éles oldal legyen telepítve ($LIVE_DIR)."
command -v node >/dev/null || die "nincs Node.js – előbb az éles telepítő fusson."

# ── Felhasználó, könyvtárak ───────────────────────────────────────────────────
say "Felhasználó és könyvtárak"
id "$APP_USER" >/dev/null 2>&1 || useradd --system --home "$DATA_DIR" --shell /usr/sbin/nologin "$APP_USER"
mkdir -p "$DATA_DIR/storage"
ok "kész"

# ── Kód ───────────────────────────────────────────────────────────────────────
say "Kód letöltése (GitHub, „$BRANCH” ág)"
if [ ! -d "$APP_DIR/.git" ]; then
  ORIGIN=$(git -C "$LIVE_DIR" remote get-url origin)
  GIT_SSH_COMMAND="ssh -i $DEPLOY_KEY -o IdentitiesOnly=yes" git clone -q -b "$BRANCH" "$ORIGIN" "$APP_DIR"
else
  git_app fetch -q origin && git_app checkout -q "$BRANCH" && git_app pull -q --ff-only
fi
git config --system --add safe.directory "$APP_DIR" 2>/dev/null || true
chown -R "$APP_USER:$APP_USER" "$DATA_DIR" "$APP_DIR"
ok "$(git -C "$APP_DIR" log -1 --format='%h %s')"

# ── Adatbázis ─────────────────────────────────────────────────────────────────
say "Külön adatbázis a tesztkörnyezetnek"
if [ -f "$ENV_FILE" ] && grep -q '^DATABASE_URL=' "$ENV_FILE"; then
  ok "már be van állítva"
else
  DB_PASS=$(openssl rand -hex 24)
  sudo -u postgres psql -q -v ON_ERROR_STOP=1 <<SQL
DO \$\$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '$DB_NAME') THEN
    CREATE ROLE $DB_NAME LOGIN PASSWORD '$DB_PASS';
  ELSE
    ALTER ROLE $DB_NAME WITH PASSWORD '$DB_PASS';
  END IF;
END \$\$;
SQL
  sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='$DB_NAME'" | grep -q 1 \
    || sudo -u postgres createdb -O "$DB_NAME" "$DB_NAME"

  PREVIEW_PW=$(node -e "process.stdout.write(require('$APP_DIR/deploy/staging/test-accounts.json').previewPassword)")
  umask 027
  cat > "$ENV_FILE" <<ENV
# ProVelar TESZTKÖRNYEZET beállítások – kitalált adatok, kimenő levél nincs.
NODE_ENV=production
APP_ENV=staging
PORT=3001
HOSTNAME=127.0.0.1

DATABASE_URL=postgresql://$DB_NAME:${DB_PASS}@127.0.0.1:5432/$DB_NAME

AUTH_SECRET=$(openssl rand -base64 48 | tr -d '\n')
AUTH_TRUST_HOST=true
UPLOAD_SECRET=$(openssl rand -base64 48 | tr -d '\n')
CRON_SECRET=$(openssl rand -hex 32)

SITE_URL_HU=https://$DOMAIN
DEFAULT_MARKET=HU
NEXT_PUBLIC_BRAND_NAME=ProVelar
UPLOAD_DIR=$DATA_DIR/storage

# Levelek: semmi nem megy ki, az adminban olvashatók (/admin/teszt-levelek).
MAIL_MODE=capture
MAIL_FROM_HU=ProVelar TESZT <ertesites@$DOMAIN>
ADMIN_EMAIL=admin@$DOMAIN

# Belépés a tesztkörnyezetbe: jelszavas belépő oldal.
PREVIEW_PASSWORD=$PREVIEW_PW
PREVIEW_MODE=form
ENV
  AS=$(grep '^AUTH_SECRET=' "$ENV_FILE" | cut -d= -f2-)
  echo "NEXTAUTH_SECRET=$AS" >> "$ENV_FILE"
  chown root:"$APP_USER" "$ENV_FILE"; chmod 640 "$ENV_FILE"
  umask 022
  ok "adatbázis: $DB_NAME, beállítófájl: $ENV_FILE"
fi

# ── Alkalmazás ────────────────────────────────────────────────────────────────
say "Függőségek (több perc)"
as_app "yarn install"
say "Adatbázis-séma"
as_app "npx prisma generate && npx prisma db push --skip-generate"
seed_all
say "Build (3–8 perc)"
as_app "NODE_OPTIONS=--max-old-space-size=1536 yarn build"
ok "build kész"

# ── Szolgáltatás és webszerver ────────────────────────────────────────────────
say "Szolgáltatás és webszerver"
install -m 644 "$APP_DIR/deploy/staging/provelar-staging.service" /etc/systemd/system/
install -m 644 "$APP_DIR/deploy/staging/provelar-staging-cron.service" "$APP_DIR/deploy/staging/provelar-staging-cron.timer" /etc/systemd/system/
install -m 644 "$APP_DIR/deploy/staging/provelar-staging-autoupdate.service" "$APP_DIR/deploy/staging/provelar-staging-autoupdate.timer" /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now provelar-staging.service provelar-staging-cron.timer provelar-staging-autoupdate.timer >/dev/null
systemctl restart provelar-staging.service
install -m 644 "$APP_DIR/deploy/staging/nginx-staging.conf" /etc/nginx/sites-available/provelar-staging.conf
ln -sf /etc/nginx/sites-available/provelar-staging.conf /etc/nginx/sites-enabled/provelar-staging.conf
nginx -t -q && systemctl reload nginx
for i in $(seq 1 30); do curl -fsS -o /dev/null http://127.0.0.1:3001/robots.txt 2>/dev/null && break; sleep 2; done
curl -s -o /dev/null http://127.0.0.1:3001/robots.txt && ok "a tesztkörnyezet fut" || warn "nem válaszol – napló: journalctl -u provelar-staging -n 100"

# ── HTTPS ─────────────────────────────────────────────────────────────────────
say "HTTPS"
MY_IP=$(curl -fsS -4 https://api.ipify.org 2>/dev/null || hostname -I | awk '{print $1}')
DNS_IP=$(dig +short A "$DOMAIN" @1.1.1.1 | tail -1)
if [ "$DNS_IP" = "$MY_IP" ]; then
  EMAIL=$(grep '^ADMIN_EMAIL=' /etc/provelar/provelar.env | cut -d= -f2- | cut -d, -f1)
  certbot --nginx -n --agree-tos -m "$EMAIL" -d "$DOMAIN" --redirect && systemctl reload nginx
  ok "https://$DOMAIN"
else
  warn "a $DOMAIN még nem erre a szerverre mutat (DNS: ${DNS_IP:-nincs}, szerver: $MY_IP)."
  warn "Ha a Rackhostnál beállítottad, várj 10–30 percet, és futtasd újra ezt a szkriptet."
fi

say "Kész. Tesztkörnyezet: https://$DOMAIN"
echo "    Frissítés:            bash $LIVE_DIR/deploy/staging/update.sh"
echo "    Teljes visszaállítás: bash $LIVE_DIR/deploy/staging/reset.sh"
