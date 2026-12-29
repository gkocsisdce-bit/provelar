#!/usr/bin/env bash
# Biztonsági és üzemeltetési állapotfelmérés. Csak olvas, semmit nem módosít, jelszót vagy kulcsot nem ír ki.
# Futtatás rootként:   bash /opt/provelar/deploy/allapot.sh
D=provelar.hu
sec() { echo; echo "=== $1"; }

sec "SSH beállítások"
sshd -T 2>/dev/null | grep -E '^(port|permitrootlogin|passwordauthentication|kbdinteractiveauthentication|pubkeyauthentication|maxauthtries) '
echo "root kulcsok száma: $(grep -cE '^(ssh-|ecdsa-|sk-)' /root/.ssh/authorized_keys 2>/dev/null || echo 0)"
echo "felhasználók belépő héjjal: $(awk -F: '$7 ~ /(bash|sh|zsh)$/ {print $1}' /etc/passwd | tr '\n' ' ')"
echo "sikertelen SSH-próbák az elmúlt 24 órában: $(journalctl -u ssh -u sshd --since -24h 2>/dev/null | grep -ciE 'failed password|invalid user')"

sec "Tűzfal és fail2ban"
ufw status | sed -n 1,12p
fail2ban-client status sshd 2>/dev/null | grep -E 'Currently banned|Total banned' || echo "fail2ban sshd: nem fut"

sec "Frissítések"
systemctl is-enabled unattended-upgrades 2>/dev/null
[ -f /var/run/reboot-required ] && echo "ÚJRAINDÍTÁS SZÜKSÉGES" || echo "újraindítás nem szükséges"
echo "rendszer fut: $(uptime -p)"

sec "Mentések"
systemctl list-timers provelar-backup.timer --no-pager | sed -n 1,2p
ls -lh /var/backups/provelar 2>/dev/null | tail -n 4
echo "mentések száma: $(ls /var/backups/provelar 2>/dev/null | wc -l)"
df -h / | tail -n 1

sec "Tanúsítványok"
certbot certificates 2>/dev/null | grep -E 'Certificate Name|Expiry'

sec "DNS: e-mail védelem ($D)"
echo "MX:    $(dig +short MX $D | tr '\n' ' ')"
echo "SPF:   $(dig +short TXT $D | grep -i spf1)"
echo "DMARC: $(dig +short TXT _dmarc.$D)"
for s in smtp20261209 smtp0120261209 mx0820261209 default mail selector1; do r=$(dig +short TXT $s._domainkey.$D); [ -n "$r" ] && echo "DKIM ($s): megvan"; done
echo "staging SPF:   $(dig +short TXT staging.$D | grep -i spf1)"
echo "staging DMARC: $(dig +short TXT _dmarc.staging.$D)"

sec "Szolgáltatások"
for u in provelar provelar-staging nginx postgresql fail2ban; do printf '%-18s %s\n' "$u" "$(systemctl is-active $u 2>/dev/null)"; done
echo; echo "Kész."
