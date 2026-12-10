#!/usr/bin/env bash
# Fejlesztés alatti jelszavas védelem be- és kikapcsolása.
#   bash /opt/provelar/deploy/preview.sh on    – bekapcsolás (felhasználónevet és jelszót kér)
#   bash /opt/provelar/deploy/preview.sh off   – kikapcsolás (az oldal mindenki számára elérhető)
set -euo pipefail
ENV_FILE=/etc/provelar/provelar.env
case "${1:-}" in
  on)
    read -rp  "Felhasználónév [provelar]: " U; U=${U:-provelar}
    while :; do
      read -rsp "Jelszó (legalább 8 karakter, ékezet nélkül): " P; echo
      [ ${#P} -ge 8 ] && break; echo "Túl rövid."
    done
    sed -i '/^PREVIEW_USER=/d; /^PREVIEW_PASSWORD=/d' "$ENV_FILE"
    printf 'PREVIEW_USER=%s\nPREVIEW_PASSWORD=%s\n' "$U" "$P" >> "$ENV_FILE"
    systemctl restart provelar
    echo "Védelem BEKAPCSOLVA. Belépés: $U + a megadott jelszó."
    ;;
  off)
    sed -i '/^PREVIEW_USER=/d; /^PREVIEW_PASSWORD=/d' "$ENV_FILE"
    systemctl restart provelar
    echo "Védelem KIKAPCSOLVA. Az oldal mindenki számára elérhető."
    ;;
  *) echo "Használat: bash $0 on|off"; exit 1 ;;
esac
