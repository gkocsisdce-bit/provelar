import { getCurrentMarket } from '@/lib/markets';
import { BRAND_NAME } from '@/lib/brand';
import { CATEGORY_MAP } from '@/lib/constants';

export const dynamic = 'force-dynamic';

// llms.txt: rövid, géppel olvasható összefoglaló az AI-alapú keresőknek és asszisztenseknek.
export async function GET() {
  const m = await getCurrentMarket();
  const cats = m.categories.map((c) => `- ${CATEGORY_MAP[c] ?? c}`).join('\n');
  const body = `# ${BRAND_NAME}

> ${BRAND_NAME} – ${m.tagline}. Független ajánlatkérő platform: az ügyfél leírja az igényét, és ellenőrzött engedéllyel rendelkező szolgáltatók küldenek személyre szabott árajánlatot.

Ország: ${m.country} · Nyelv: ${m.locale} · Pénznem: ${m.currency}

## Szakterületek
${cats}

## Fő oldalak
- [Ajánlatkérés](${m.url}/igeny): igény leírása, ajánlatok fogadása
- [Szolgáltatói regisztráció](${m.url}/szolgaltato-regisztracio): engedéllyel rendelkező szolgáltatók csatlakozása
- [Adatvédelem](${m.url}/adatvedelem)

## Működés
- A szolgáltatók engedélyét regisztrációkor a nyilvános szakmai nyilvántartások alapján ellenőrizzük.
- Az ügyfél elérhetősége csak annak a szolgáltatónak jut el, akinek az ajánlatát elfogadja.
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
