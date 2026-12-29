// Kizárt szolgáltatók (függetlenségi szabályzat, Gábor 2026-12-29): az üzemeltető tulajdonosa, közeli hozzátartozói és a
// hozzájuk kapcsolódó vállalkozások nem lehetnek szolgáltatók. A tiltólista NEM a kódtárban van, hanem a szerver
// környezeti változójában (személyes adatok):
//   PROVIDER_BLOCKLIST="12345678,8123456789,@pelda.hu,valaki@pelda.hu"
// Elemei: adószám törzsszáma (8 számjegy) vagy adóazonosító jel (10 számjegy), e-mail-domain (@-cal kezdve), e-mail-cím.

function entries(): string[] {
  return (process.env.PROVIDER_BLOCKLIST || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

const digits = (s: string) => s.replace(/\D/g, '');

/** Igaz, ha az e-mail-cím vagy az adószám a tiltólistán van. */
export function isBlockedProvider({ email, taxNumber }: { email?: string | null; taxNumber?: string | null }): boolean {
  const list = entries();
  if (!list.length) return false;
  const mail = (email || '').trim().toLowerCase();
  const tax = digits(taxNumber || '');
  for (const e of list) {
    if (e.startsWith('@')) {
      if (mail && mail.endsWith(e)) return true;
    } else if (e.includes('@')) {
      if (mail && mail === e) return true;
    } else {
      const d = digits(e);
      if (!d || !tax) continue;
      // 8 számjegy: az adószám törzsszáma (az első 8 számjegy); 10 számjegy: adóazonosító jel, teljes egyezés.
      if (d.length === 8 && tax.slice(0, 8) === d) return true;
      if (d.length !== 8 && tax === d) return true;
    }
  }
  return false;
}

export const BLOCKED_PROVIDER_MESSAGE =
  'Ezzel az adattal nem lehet szolgáltatóként regisztrálni (függetlenségi szabályzat). Kérdés esetén írjon nekünk.';
