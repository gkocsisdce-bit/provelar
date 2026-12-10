#!/usr/bin/env bash
# ProVelar – első telepítés egy friss Ubuntu (24.04 / 26.04) szerverre.
#
# Előfeltétel: a kód már a /opt/provelar könyvtárban van (git clone a deploy kulccsal).
# Futtatás rootként:   bash /opt/provelar/deploy/install.sh
#
# Mit csinál:
#   1. rendszerfrissítés, alapcsomagok, 2 GB swap, tűzfal, automatikus biztonsági frissítések
#   2. Node.js 22 LTS (a nodejs.org hivatalos csomagja, ellenőrző összeggel) és Yarn (corepack)
#   3. PostgreSQL adatbázis és felhasználó, véletlen jelszóval
#   4. beállítófájl (/etc/provelar/provelar.env) – a jelszavakat itt, a szerveren kéri be
#   5. az alkalmazás telepítése, adatbázis-séma, első admin, build
#   6. szolgáltatások: alkalmazás, 5 percenkénti levél-újrapróbálás, napi adatbázismentés
#   7. webszerver (nginx), és ha a provelar.hu már ide mutat: HTTPS-tanúsítvány
#
# Újrafuttatható: a meglévő beállításokat és adatokat nem írja felül.

set -euo pipefail

APP_DIR=/opt/provelar
APP_USER=provelar
ENV_DIR=/etc/provelar
ENV_FILE=$ENV_DIR/provelar.env
DATA_DIR=/var/lib/provelar
BACKUP_DIR=/var/backups/provelar
DOMAIN=provelar.hu
NODE_MAJOR=22

say()  { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
ok()   { printf '\033[1;32m    ✔ %s\033[0m\n' "$*"; }
warn() { printf '\033[1;33m    ! %s\033[0m\n' "$*"; }
die()  { printf '\033[1;31mHIBA: %s\033[0m\n' "$*" >&2; exit 1; }

[ "$(id -u)" -eq 0 ] || die "rootként kell futtatni."
[ -f "$APP_DIR/package.json" ] || die "nem találom a kódot itt: $APP_DIR"

# ── 1. Rendszer ───────────────────────────────────────────────────────────────
say "Rendszerfrissítés és alapcsomagok (pár perc)"
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get -y -q -o Dpkg::Options::=--force-confold upgrade
apt-get -y -q install curl ca-certificates git ufw nginx postgresql postgresql-contrib \
  certbot python3-certbot-nginx unattended-upgrades fail2ban xz-utils openssl bind9-dnsutils
ok "csomagok telepítve"

if ! swapon --show | grep -q .; then
  say "2 GB swap létrehozása (a build memóriaigénye miatt)"
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
  ok "swap kész"
fi

timedatectl set-timezone Europe/Budapest || true
dpkg-reconfigure -f noninteractive unattended-upgrades >/dev/null 2>&1 || true
systemctl enable --now fail2ban >/dev/null 2>&1 || true

say "Tűzfal: csak SSH, HTTP és HTTPS"
ufw allow OpenSSH >/dev/null
ufw allow 'Nginx Full' >/dev/null
ufw --force enable >/dev/null
ok "tűzfal bekapcsolva"

# ── 2. Node.js és Yarn ────────────────────────────────────────────────────────
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt "$NODE_MAJOR" ]; then
  say "Node.js $NODE_MAJOR LTS telepítése (nodejs.org)"
  tmp=$(mktemp -d)
  base="https://nodejs.org/dist/latest-v${NODE_MAJOR}.x"
  curl -fsSL "$base/SHASUMS256.txt" -o "$tmp/SHASUMS256.txt"
  file=$(grep -o "node-v[0-9.]*-linux-x64.tar.xz" "$tmp/SHASUMS256.txt" | head -1)
  curl -fsSL "$base/$file" -o "$tmp/$file"
  (cd "$tmp" && grep " $file\$" SHASUMS256.txt | sha256sum -c - >/dev/null) || die "a Node.js letöltés ellenőrző összege nem egyezik"
  tar -xJf "$tmp/$file" -C /usr/local --strip-components=1
  rm -rf "$tmp"
fi
corepack enable
ok "Node.js $(node -v)"

# ── 3. Felhasználó és könyvtárak ──────────────────────────────────────────────
id "$APP_USER" >/dev/null 2>&1 || useradd --system --home "$DATA_DIR" --shell /usr/sbin/nologin "$APP_USER"
mkdir -p "$DATA_DIR/storage" "$BACKUP_DIR" "$ENV_DIR"
chown -R "$APP_USER:$APP_USER" "$DATA_DIR" "$APP_DIR"
chown "postgres:postgres" "$BACKUP_DIR" && chmod 750 "$BACKUP_DIR"
git config --system --add safe.directory "$APP_DIR" 2>/dev/null || true

# ── 4. Adatbázis ──────────────────────────────────────────────────────────────
say "PostgreSQL adatbázis"
systemctl enable --now postgresql >/dev/null
if [ -f "$ENV_FILE" ] && grep -q '^DATABASE_URL=' "$ENV_FILE"; then
  ok "már be van állítva"
else
  DB_PASS=$(openssl rand -hex 24)
  sudo -u postgres psql -q -v ON_ERROR_STOP=1 <<SQL
DO \$\$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '$APP_USER') THEN
    CREATE ROLE $APP_USER LOGIN PASSWORD '$DB_PASS';
  ELSE
    ALTER ROLE $APP_USER WITH PASSWORD '$DB_PASS';
  END IF;
END \$\$;
SQL
  sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='$APP_USER'" | grep -q 1 \
    || sudo -u postgres createdb -O "$APP_USER" "$APP_USER"
  ok "adatbázis: $APP_USER"
fi

# ── 5. Beállítások ────────────────────────────────────────────────────────────
if [ ! -f "$ENV_FILE" ]; then
  say "Beállítások – néhány adatot most kérek be (a jelszavak nem jelennek meg gépeléskor)"
  read -rp  "    Az admin fiók e-mail-címe (ezzel lépsz be a portálra): " ADMIN_LOGIN
  while :; do
    read -rsp "    Az admin fiók jelszava (legalább 12 karakter): " ADMIN_PASS; echo
    [ ${#ADMIN_PASS} -ge 12 ] && break; warn "túl rövid, legalább 12 karakter kell"
  done
  read -rp  "    Hova menjenek az adminnak szóló értesítések? [$ADMIN_LOGIN]: " ADMIN_NOTIFY
  ADMIN_NOTIFY=${ADMIN_NOTIFY:-$ADMIN_LOGIN}
  read -rsp "    Az ertesites@provelar.hu postafiók jelszava: " SMTP_PASS; echo

  umask 027
  cat > "$ENV_FILE" <<EOF
# ProVelar beállítások – csak root és a provelar felhasználó olvashatja.
NODE_ENV=production
PORT=3000
HOSTNAME=127.0.0.1

DATABASE_URL=postgresql://$APP_USER:${DB_PASS}@127.0.0.1:5432/$APP_USER

AUTH_SECRET=$(openssl rand -base64 48 | tr -d '\n')
NEXTAUTH_SECRET=\${AUTH_SECRET}
AUTH_TRUST_HOST=true
UPLOAD_SECRET=$(openssl rand -base64 48 | tr -d '\n')
CRON_SECRET=$(openssl rand -hex 32)

SITE_URL_HU=https://$DOMAIN
DEFAULT_MARKET=HU
NEXT_PUBLIC_BRAND_NAME=ProVelar
UPLOAD_DIR=$DATA_DIR/storage

SMTP_HOST=smtp.rackhost.hu
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=ertesites@$DOMAIN
SMTP_PASS=$SMTP_PASS
MAIL_FROM_HU=ProVelar <ertesites@$DOMAIN>
MAIL_MAX_PER_HOUR=100
ADMIN_EMAIL=$ADMIN_NOTIFY
EOF
  # A NEXTAUTH_SECRET ugyanaz legyen, mint az AUTH_SECRET (a fájl nem értelmez változókat).
  AS=$(grep '^AUTH_SECRET=' "$ENV_FILE" | cut -d= -f2-)
  sed -i "s|^NEXTAUTH_SECRET=.*|NEXTAUTH_SECRET=$AS|" "$ENV_FILE"
  chown root:"$APP_USER" "$ENV_FILE"; chmod 640 "$ENV_FILE"
  umask 022
  ok "beállítófájl: $ENV_FILE"
else
  ok "beállítófájl már létezik: $ENV_FILE (nem írom felül)"
fi

# ── Levelezés ellenőrzése ─────────────────────────────────────────────────────
say "Levelezőszerver elérhetősége (smtp.rackhost.hu:587)"
if timeout 8 bash -c '</dev/tcp/smtp.rackhost.hu/587' 2>/dev/null; then
  ok "a 587-es port elérhető"
else
  warn "a 587-es port nem érhető el innen – a levelek a sorban várnak, amíg ez nem rendeződik"
fi

# ── 6. Alkalmazás ─────────────────────────────────────────────────────────────
as_app() { sudo -u "$APP_USER" -H bash -c "set -a; . '$ENV_FILE'; set +a; cd '$APP_DIR'; export COREPACK_ENABLE_DOWNLOAD_PROMPT=0 HOME='$DATA_DIR'; $*"; }

say "Függőségek telepítése (több perc)"
as_app "yarn install"
ok "függőségek kész"

say "Adatbázis-séma"
as_app "npx prisma generate && npx prisma db push --skip-generate"
ok "séma kész"

if [ -n "${ADMIN_LOGIN:-}" ]; then
  say "Alapadatok és admin fiók"
  sudo -u "$APP_USER" -H bash -c "set -a; . '$ENV_FILE'; set +a; cd '$APP_DIR'; \
    SEED_ADMIN_EMAIL='$ADMIN_LOGIN' SEED_ADMIN_PASSWORD=\"\$0\" HOME='$DATA_DIR' npx tsx scripts/seed.ts" "$ADMIN_PASS"
  unset ADMIN_PASS
  ok "admin fiók: $ADMIN_LOGIN"
else
  as_app "npx tsx scripts/seed.ts" >/dev/null && ok "alapadatok rendben"
fi

say "Az alkalmazás fordítása (build, 3–8 perc)"
as_app "NODE_OPTIONS=--max-old-space-size=2048 yarn build"
ok "build kész"

# ── 7. Szolgáltatások ─────────────────────────────────────────────────────────
say "Szolgáltatások beállítása"
install -m 644 "$APP_DIR/deploy/systemd/provelar.service"        /etc/systemd/system/
install -m 644 "$APP_DIR/deploy/systemd/provelar-outbox.service" /etc/systemd/system/
install -m 644 "$APP_DIR/deploy/systemd/provelar-outbox.timer"   /etc/systemd/system/
install -m 644 "$APP_DIR/deploy/systemd/provelar-backup.service" /etc/systemd/system/
install -m 644 "$APP_DIR/deploy/systemd/provelar-backup.timer"   /etc/systemd/system/
install -m 755 "$APP_DIR/deploy/backup.sh" /usr/local/sbin/provelar-backup
mkdir -p /etc/systemd/journald.conf.d
install -m 644 "$APP_DIR/deploy/journald/provelar.conf" /etc/systemd/journald.conf.d/provelar.conf
systemctl restart systemd-journald || true
systemctl daemon-reload
systemctl enable --now provelar.service provelar-outbox.timer provelar-backup.timer >/dev/null
systemctl restart provelar.service
ok "alkalmazás, levél-újrapróbálás (5 percenként), napi mentés (03:30)"

say "Webszerver (nginx)"
install -m 644 "$APP_DIR/deploy/nginx/provelar.conf" /etc/nginx/sites-available/provelar.conf
ln -sf /etc/nginx/sites-available/provelar.conf /etc/nginx/sites-enabled/provelar.conf
rm -f /etc/nginx/sites-enabled/default
nginx -t -q && systemctl reload nginx
ok "nginx kész"

# Megvárjuk, míg az alkalmazás válaszol.
for i in $(seq 1 30); do
  curl -fsS -o /dev/null http://127.0.0.1:3000/robots.txt && break; sleep 2
done
curl -fsS -o /dev/null http://127.0.0.1:3000/robots.txt && ok "az alkalmazás fut" || warn "az alkalmazás nem válaszol – napló: journalctl -u provelar -n 100"

# ── HTTPS ─────────────────────────────────────────────────────────────────────
MY_IP=$(curl -fsS -4 https://api.ipify.org 2>/dev/null || hostname -I | awk '{print $1}')
DNS_IP=$(dig +short A "$DOMAIN" @1.1.1.1 | tail -1)
say "HTTPS"
if [ "$DNS_IP" = "$MY_IP" ]; then
  bash "$APP_DIR/deploy/enable-https.sh"
else
  warn "a $DOMAIN még nem erre a szerverre mutat (DNS: ${DNS_IP:-nincs}, szerver: $MY_IP)"
  warn "amíg nem állítod át, a portál itt érhető el: http://$MY_IP"
  warn "a DNS átállítása után futtasd:  bash $APP_DIR/deploy/enable-https.sh"
fi

say "Kész."
echo "    Frissítés később:   bash $APP_DIR/deploy/update.sh"
echo "    Napló:              journalctl -u provelar -f"
