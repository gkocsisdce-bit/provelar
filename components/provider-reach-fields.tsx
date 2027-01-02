'use client';

// Szolgáltatói beállítások (Gábor, 2026-12-14):
//  - „Ezekre várok ajánlatkérést”: a jogosultságok (szakterületek) közül melyikre kér kérést. Bármikor állítható;
//    csak a bekapcsolt szakterületre kap kérést, és csak ezért fizethet.
//  - Elérés: online kérést országosan vállal-e; személyes munkát a székhelytől hány km-ig (légvonal).

import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { CATEGORY_MAP } from '@/lib/constants';
import { FOUNDER_PRICE_NET, FOUNDER_PRICE_YEARS, LIST_PRICE_NET, PROVIDER_RADIUS_OPTIONS, priceText } from '@/lib/pricing';

type Props = {
  categories: string[];
  acceptingCategories: string[];
  onAcceptingChange: (cats: string[]) => void;
  acceptsOnline: boolean;
  onAcceptsOnlineChange: (v: boolean) => void;
  inPersonRadiusKm: number;
  onRadiusChange: (v: number) => void;
  city?: string | null;
  showPrices?: boolean;
  /** true: alapító (alapítói ár), false: nem alapító (listaár), undefined: még nem dőlt el (mindkettő látszik). */
  founder?: boolean;
};

export function ProviderReachFields(p: Props) {
  const toggle = (cat: string) =>
    p.onAcceptingChange(p.acceptingCategories.includes(cat) ? p.acceptingCategories.filter((c) => c !== cat) : [...p.acceptingCategories, cat]);
  const none = !p.acceptsOnline && p.inPersonRadiusKm === 0;
  return (
    <div className="space-y-5">
      {p.categories.length > 0 && (
        <div className="space-y-2">
          <Label className="text-base font-semibold">Ezekre várok ajánlatkérést</Label>
          <p className="text-xs text-muted-foreground">
            A szakterületei közül csak azokra kap ajánlatkérést, amelyeket itt bejelöl. Bármikor módosíthatja; a jogosultsága akkor is megmarad,
            ha egy szakterületet kikapcsol.
            {p.showPrices && ' Díjat szakterületenként csak abban a hónapban fizet, amelyben arra a szakterületre ajánlatkérést kapott.'}
          </p>
          <div className="space-y-2">
            {p.categories.map((cat) => (
              <label key={cat} className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={p.acceptingCategories.includes(cat)} onCheckedChange={() => toggle(cat)} />
                <span className="text-sm">
                  {CATEGORY_MAP[cat] ?? cat}
                  {p.showPrices && LIST_PRICE_NET[cat] ? (
                    <span className="text-muted-foreground">
                      {' – '}
                      {p.founder === true
                        ? <>{priceText(FOUNDER_PRICE_NET[cat])} (alapítói ár, listaár {priceText(LIST_PRICE_NET[cat])})</>
                        : p.founder === false
                          ? priceText(LIST_PRICE_NET[cat])
                          : <>{priceText(LIST_PRICE_NET[cat])}, alapítóként {FOUNDER_PRICE_YEARS} évig {priceText(FOUNDER_PRICE_NET[cat])}</>}
                      {' '}abban a hónapban, amikor erre ajánlatkérést kap
                    </span>
                  ) : null}
                </span>
              </label>
            ))}
          </div>
          {p.acceptingCategories.length === 0 && (
            <p className="text-xs text-amber-700">Jelenleg egyik szakterületére sem kap ajánlatkérést.</p>
          )}
        </div>
      )}

      <div className="space-y-2">
        <Label className="text-base font-semibold">Hogyan vállal munkát?</Label>
        <label className="flex items-start gap-2 cursor-pointer">
          <Checkbox checked={p.acceptsOnline} onCheckedChange={(v) => p.onAcceptsOnlineChange(v === true)} className="mt-0.5" />
          <span className="text-sm">
            <strong>Online, országosan</strong>
            <span className="block text-xs text-muted-foreground">Az online együttműködést kérő ügyfelek ajánlatkéréseit az ország bármely részéből megkapja.</span>
          </span>
        </label>
        <div className="space-y-1">
          <Label htmlFor="reach-radius" className="text-sm font-medium">Személyesen, a székhelyétől{p.city ? ` (${p.city})` : ''} légvonalban</Label>
          <select
            id="reach-radius"
            value={p.inPersonRadiusKm}
            onChange={(e) => p.onRadiusChange(parseInt(e.target.value, 10))}
            className="flex h-10 w-full max-w-xs rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            {PROVIDER_RADIUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <p className="text-xs text-muted-foreground">
            A személyes együttműködést kérő ügyfél ajánlatkérését akkor kapja meg, ha az ügyfél települése ezen a távolságon belül van, és az ügyfél által
            megadott legnagyobb távolságba is belefér. A távolságot a települések középpontja között, légvonalban számoljuk.
          </p>
        </div>
        {none && <p className="text-xs text-destructive">Jelölje meg, hogy online vagy személyesen (vagy mindkét módon) vállal munkát.</p>}
      </div>
    </div>
  );
}
