import { Check } from 'lucide-react';
import { countyLabel } from '@/lib/county-label';

/**
 * Tájékoztató a szolgáltatóknak a megyénkénti indulásról, idővonalként, hogy ne várjanak azonnal megkeresést.
 * covered: a szolgáltató működési területének megyéi (regisztráció előtt üres).
 */
const STEPS = [
  { title: 'Ön regisztrál', text: 'Profilját ellenőrizzük és aktiváljuk. Díjat nem fizet.' },
  { title: 'További szolgáltatók csatlakoznak', text: 'Megvárjuk, hogy a régióban minden szakterületen elég szolgáltató legyen.' },
  { title: 'Megnyílik a régiója', text: 'E-mailben értesítjük, amikor ott megnyílik a portál az ügyfelek előtt.' },
  { title: 'Megérkeznek az ajánlatkérések', text: 'Díjat addig nem fizet, amíg nem kapott ajánlatkérést.' },
];

export function ProviderLaunchNotice({
  openCounties,
  covered,
  allCount,
}: {
  openCounties: string[];
  covered?: string[];
  allCount: number;
}) {
  if (openCounties.length >= allCount) return null;
  const openInArea = covered ? covered.filter((c) => openCounties.includes(c)) : [];

  // Hol tart most az olvasó: regisztráció előtt az 1., regisztrált, de zárt területen a 2., nyitott területen a 4. lépés.
  const current = !covered ? 0 : openInArea.length ? 3 : 1;

  let status: string | null = null;
  if (!covered) {
    status = openCounties.length
      ? `Már megnyitott megyék: ${openCounties.map(countyLabel).join(', ')}.`
      : null;
  } else if (openInArea.length) {
    status = `Működési területén már megnyitott megyék: ${openInArea.map(countyLabel).join(', ')}. A többi megyénél értesítjük, amikor megnyílik.`;
  }

  return (
    <section className="mb-6 rounded border border-gold/50 bg-gold/10 p-4 text-sm sm:p-5" aria-labelledby="launch-timeline-title">
      <h2 id="launch-timeline-title" className="font-semibold text-base">Így jutnak el Önhöz az első ajánlatkérések</h2>
      <p className="mt-1 text-muted-foreground">
        A portált régiónként (Budapest, Pest megye, Nyugat, Dél, Kelet) nyitjuk meg az ügyfelek előtt, amikor ott minden szakterületen elég szolgáltató csatlakozott.
        Így az ügyfelek több ajánlat közül választhatnak, elégedettebbek, visszatérnek és továbbajánlják a portált: ezért Önhöz is több ajánlatkérés érkezik.
      </p>

      <ol className="mt-4 grid gap-3 sm:grid-cols-4 sm:gap-2">
        {STEPS.map((s, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <li key={s.title} className="relative flex gap-3 sm:block">
              {/* Összekötő vonal */}
              {i < STEPS.length - 1 && (
                <span
                  aria-hidden
                  className={`absolute left-[13px] top-7 h-[calc(100%-4px)] w-0.5 sm:left-7 sm:top-[13px] sm:h-0.5 sm:w-[calc(100%-8px)] ${done ? 'bg-gold' : 'bg-gold/30'}`}
                />
              )}
              <span
                className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold ${
                  done ? 'border-gold bg-gold text-gold-foreground' : active ? 'border-gold bg-background text-foreground' : 'border-gold/40 bg-background text-muted-foreground'
                }`}
              >
                {done ? <Check className="h-4 w-4" aria-hidden /> : i + 1}
              </span>
              <div className="sm:mt-2 sm:pr-2">
                <p className={`font-semibold ${active ? '' : done ? 'text-muted-foreground' : 'text-muted-foreground'}`}>
                  {s.title}
                  {active && <span className="mt-1 block w-fit whitespace-nowrap rounded bg-gold px-1.5 py-0.5 text-[11px] font-semibold text-gold-foreground">Most itt tart</span>}
                </p>
                <p className="text-muted-foreground">{s.text}</p>
              </div>
            </li>
          );
        })}
      </ol>

      {status && <p className="mt-4">{status}</p>}
    </section>
  );
}
