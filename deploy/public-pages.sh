#!/usr/bin/env bash
# Nyilvános oldalak kapcsolója (a jelszavas védelem mellett).
#   bash /opt/provelar/deploy/public-pages.sh on    – a kezdőlap, a helyi oldalak, a cikkek és a jogi oldalak
#                                                    jelszó nélkül is elérhetők; az ajánlatkérés, a regisztráció
#                                                    és a belépés helyett a feliratkozó oldal (/hamarosan) jelenik meg
#   bash /opt/provelar/deploy/public-pages.sh off   – minden újra jelszó mögött (alapállapot)
#   bash /opt/provelar/deploy/public-pages.sh       – kiírja, mi a jelenlegi állapot
# A csapat bekapcsolt állapotban a /__elonezet oldalon léphet be a teljes portálra.
set -euo pipefail
ENV_FILE=/etc/provelar/provelar.env
case "${1:-}" in
  on)
    sed -i '/^PUBLIC_PAGES=/d' "$ENV_FILE"
    echo 'PUBLIC_PAGES=on' >> "$ENV_FILE"
    systemctl restart provelar
    echo "Nyilvános oldalak BEKAPCSOLVA. A csapat belépése: /__elonezet"
    ;;
  off)
    sed -i '/^PUBLIC_PAGES=/d' "$ENV_FILE"
    systemctl restart provelar
    echo "Nyilvános oldalak KIKAPCSOLVA. Minden jelszó mögött."
    ;;
  "")
    if grep -q '^PUBLIC_PAGES=on' "$ENV_FILE"; then echo "Jelenleg: BEKAPCSOLVA"; else echo "Jelenleg: KIKAPCSOLVA"; fi
    ;;
  *) echo "Használat: bash $0 on|off"; exit 1 ;;
esac
