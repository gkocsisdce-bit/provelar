#!/usr/bin/env bash
# Egyszeri beállítás: a tesztkörnyezet ütemezett feladatai és önfrissítése (5 percenként).
# Futtatás rootként:   bash /opt/provelar-staging/deploy/staging/enable-autoupdate.sh
set -euo pipefail
. "$(dirname "$0")/common.sh"
[ "$(id -u)" -eq 0 ] || die "rootként kell futtatni."
install -m 644 "$APP_DIR/deploy/staging/provelar-staging-cron.service" "$APP_DIR/deploy/staging/provelar-staging-cron.timer" /etc/systemd/system/
install -m 644 "$APP_DIR/deploy/staging/provelar-staging-autoupdate.service" "$APP_DIR/deploy/staging/provelar-staging-autoupdate.timer" /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now provelar-staging-cron.timer provelar-staging-autoupdate.timer >/dev/null
ok "ütemezett feladatok és önfrissítés bekapcsolva"
systemctl list-timers 'provelar-staging-*' --no-pager | head -5
