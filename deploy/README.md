# Telepítés és frissítés

## Első telepítés (friss Ubuntu-szerver, rootként)

1. Deploy kulcs létrehozása, majd a kiírt sort felvenni a GitHub-tároló
   Settings → Deploy keys részébe (csak olvasási jog):

       ssh-keygen -t ed25519 -N "" -f /root/.ssh/provelar_deploy -C provelar-server && cat /root/.ssh/provelar_deploy.pub

2. Kód letöltése és telepítés:

       GIT_SSH_COMMAND="ssh -i /root/.ssh/provelar_deploy -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new" git clone git@github.com:gkocsisdce-bit/provelar.git /opt/provelar && bash /opt/provelar/deploy/install.sh

3. Amikor a provelar.hu és a www.provelar.hu A rekordja a szerver IP-címére mutat:

       bash /opt/provelar/deploy/enable-https.sh

## Frissítés

    bash /opt/provelar/deploy/update.sh

## Hasznos parancsok

- Napló: `journalctl -u provelar -f`
- Újraindítás: `systemctl restart provelar`
- Beállítások: `/etc/provelar/provelar.env` (módosítás után újraindítás kell)
- Mentések: `/var/backups/provelar` (14 nap), plusz a Hetzner napi mentése

## Fejlesztés alatti jelszavas védelem

    bash /opt/provelar/deploy/preview.sh on     # bekapcsolás
    bash /opt/provelar/deploy/preview.sh off    # kikapcsolás (élesítéskor)

## Nyilvános oldalak a jelszavas védelem mellett (alapból kikapcsolva)

    bash /opt/provelar/deploy/public-pages.sh on    # kezdőlap, helyi oldalak, cikkek, jogi oldalak jelszó nélkül; a többi helyett feliratkozó oldal
    bash /opt/provelar/deploy/public-pages.sh off   # minden újra jelszó mögött
    bash /opt/provelar/deploy/public-pages.sh       # jelenlegi állapot
