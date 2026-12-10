#!/usr/bin/env bash
# HTTPS-tanúsítvány (Let's Encrypt) a provelar.hu-ra, automatikus megújítással.
# Akkor futtasd, amikor a provelar.hu és a www.provelar.hu A rekordja már erre a szerverre mutat.
set -euo pipefail
DOMAIN=provelar.hu
EMAIL=$(grep '^ADMIN_EMAIL=' /etc/provelar/provelar.env | cut -d= -f2- | cut -d, -f1)
certbot --nginx -n --agree-tos -m "$EMAIL" -d "$DOMAIN" -d "www.$DOMAIN" --redirect
systemctl reload nginx
echo "HTTPS kész: https://$DOMAIN"
