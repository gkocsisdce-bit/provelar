#!/usr/bin/env bash
# Frissítés a GitHubról: kód letöltése, függőségek, adatbázis-séma, build, újraindítás.
# Futtatás rootként:   bash /opt/provelar/deploy/update.sh
set -euo pipefail
APP_DIR=/opt/provelar
ENV_FILE=/etc/provelar/provelar.env
as_app() { sudo -u provelar -H bash -c "set -a; . '$ENV_FILE'; set +a; cd '$APP_DIR'; export COREPACK_ENABLE_DOWNLOAD_PROMPT=0 HOME=/var/lib/provelar; $*"; }

echo "==> Mentés a frissítés előtt"
/usr/local/sbin/provelar-backup
echo "==> Kód letöltése"
GIT_SSH_COMMAND="ssh -i /root/.ssh/provelar_deploy -o IdentitiesOnly=yes" git -C "$APP_DIR" pull --ff-only
chown -R provelar:provelar "$APP_DIR"
echo "==> Függőségek és adatbázis-séma"
as_app "yarn install && npx prisma generate && npx prisma db push --skip-generate"
echo "==> Build"
as_app "NODE_OPTIONS=--max-old-space-size=2048 yarn build"
# A rendszerfájlok (szolgáltatások, nginx) frissítése, ha változtak.
install -m 644 "$APP_DIR"/deploy/systemd/*.service "$APP_DIR"/deploy/systemd/*.timer /etc/systemd/system/
install -m 755 "$APP_DIR/deploy/backup.sh" /usr/local/sbin/provelar-backup
mkdir -p /etc/systemd/journald.conf.d
install -m 644 "$APP_DIR/deploy/journald/provelar.conf" /etc/systemd/journald.conf.d/provelar.conf
systemctl restart systemd-journald || true
systemctl daemon-reload
systemctl restart provelar.service
echo "==> Kész: $(git -C "$APP_DIR" log -1 --format='%h %s')"
