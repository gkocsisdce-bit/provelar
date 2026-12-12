import { Info } from 'lucide-react';

/**
 * Tájékoztató a szolgáltatóknak a megyénkénti indulásról, hogy ne várjanak azonnal megkeresést.
 * covered: a szolgáltató működési területének megyéi (regisztráció előtt üres).
 */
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
  const nationwide = covered && covered.length >= allCount;

  let status: string;
  if (!covered) {
    status = openCounties.length
      ? `Jelenleg ezekben a megyékben kérhetnek ajánlatot az ügyfelek: ${openCounties.join(', ')}.`
      : 'Az ügyfelek számára az ajánlatkérés még egyik megyében sem nyílt meg: most a szakértők csatlakoznak.';
  } else if (!openInArea.length) {
    status = 'Az Ön működési területén az ügyfelek még nem kérhetnek ajánlatot: most a szakértők csatlakoznak.';
  } else if (nationwide) {
    status = `Ügyfelek jelenleg ezekben a megyékben kérhetnek ajánlatot: ${openInArea.join(', ')}.`;
  } else {
    status = `Az Ön működési területén ezekben a megyékben már kérhetnek ajánlatot az ügyfelek: ${openInArea.join(', ')}.`;
  }

  return (
    <div className="mb-6 flex gap-3 rounded border border-gold/50 bg-gold/10 p-4 text-sm" role="note">
      <Info className="mt-0.5 h-5 w-5 shrink-0 text-gold-text" aria-hidden />
      <div className="space-y-1">
        <p className="font-semibold">A ProVelar megyénként indul</p>
        <p>
          Azért, hogy az ügyfelek minden kérésükre elegendő ajánlatot kapjanak, egy megyében akkor nyitjuk meg az ajánlatkérést,
          amikor ott már elég szakértő csatlakozott. Ez Önnek is érdeke: az elégedett ügyfél visszatér és továbbajánlja a portált, így több megkeresés érkezik.
        </p>
        <p>{status}</p>
        <p className="text-muted-foreground">
          {openInArea.length
            ? 'A többi megye megnyitása az ott csatlakozott szakértők számától függ. Amikor újabb megye nyílik meg az Ön működési területén, e-mailben automatikusan értesítjük.'
            : 'A regisztráció már nyitva van, de az első megkeresésekre a megnyitásig várni kell. A megnyitás az ott csatlakozott szakértők számától függ. Amikor az Ön működési területén megnyílik az ajánlatkérés, e-mailben automatikusan értesítjük.'}
        </p>
      </div>
    </div>
  );
}
