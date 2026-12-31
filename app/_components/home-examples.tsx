'use client';

import { useState } from 'react';
import { ProviderProfileSummary, OfferContent } from '@/components/offer-view';

// Nyitóoldali minta: négy szakterület, mindegyiknél egy valódi, nem rutin megbízás.
// Bal oldalt: amit az ajánlatkérő lát az ajánlatból (névtelen profil + strukturált ajánlat).
// Jobb oldalt: amit a szakember lát az igényből (név és elérhetőség nélkül).
// Fülek kattintásra váltanak – nincs automatikus pörgetés, nincs animáció.

type Example = {
  key: string;
  tab: string;
  request: { title: string; rows: [string, string][]; more: number };
  offer: { alias: string; price: string; provider: any; content: any };
};

// Sorrend itt: Adózás, Jog, Könyvvizsgálat, Könyvelés (Gábor, 2026-12-18).
const EXAMPLES: Example[] = [
  {
    key: 'tax',
    tab: 'Adózás',
    request: {
      title: 'Ingatlan apportja kft.-be, tranzakciós adókérdések',
      rows: [
        ['Ügyfél', 'vállalkozás (Kft., működő)'],
        ['Megbízás', 'eseti, projektdíj'],
        ['Érintett adónemek', 'illeték, társasági adó, ÁFA'],
        ['Ügylet', 'kereskedelmi ingatlan, kapcsolt felek között'],
        ['ÁFA-helyzet', 'ÁFA-alany'],
        ['NAV-eljárás', 'nincs folyamatban'],
        ['Ajánlattétel', '7 napig, 16:00-ig'],
        ['Együttműködés', 'online'],
      ],
      more: 11,
    },
    offer: {
      alias: 'Ajánlattevő 7F3K',
      price: '450 000 Ft nettó, egyszeri',
      provider: {
        verified: true,
        city: 'Budapest',
        credentials: ['Adótanácsadó'],
        yearsInPractice: 14,
        teamSize: '2–5 fős csapat',
        focusAreas: ['Tranzakciós adózás', 'Illetékek'],
        clientSegments: ['Kis- és középvállalkozások'],
        industries: ['Ingatlan'],
        insurance: { perClaim: 50000000, annual: 100000000 },
      },
      content: {
        scopeIncluded: 'Az apport illeték- és társaságiadó-vonzatainak elemzése, a kedvezményes eszközátruházás feltételeinek vizsgálata, a szokásos piaci ár dokumentálásának áttekintése.',
        scopeExcluded: 'Ingatlanértékelés, hatósági eljárásban való képviselet.',
        deliverable: 'Írásos összefoglaló, továbbá 60 perc online egyeztetés',
        deliveryTime: 'A megbízástól 3 hét',
      },
    },
  },
  {
    key: 'law',
    tab: 'Jog',
    request: {
      title: 'Üzletrész-adásvételi szerződés',
      rows: [
        ['Ügyfél', 'vállalkozás (vevő oldal)'],
        ['Jogterület', 'társasági jog, vállalatfelvásárlás'],
        ['Megbízás', 'eseti, projektdíj'],
        ['Ügyérték', 'kb. 350 millió Ft'],
        ['Folyamatban lévő eljárás', 'nincs'],
        ['Szükséges', 'szerződés, ellenjegyzés, cégeljárás'],
        ['Céldátum', '8 héten belül'],
        ['Együttműködés', 'személyes és online'],
      ],
      more: 9,
    },
    offer: {
      alias: 'Ajánlattevő M4PW',
      price: '1 200 000 Ft nettó, egyszeri',
      provider: {
        verified: true,
        city: 'Debrecen',
        credentials: ['Ügyvéd'],
        yearsInPractice: 17,
        teamSize: '2–5 fős csapat',
        focusAreas: ['Társasági jog', 'Vállalatfelvásárlás (M&A)'],
        clientSegments: ['Kis- és középvállalkozások', 'Nagyvállalatok'],
        industries: ['IT és szoftver'],
        insurance: { perClaim: 100000000, annual: 200000000 },
      },
      content: {
        scopeIncluded: 'Jogi átvilágítás összefoglalója, az adásvételi szerződés elkészítése és letárgyalása, ellenjegyzés, a változásbejegyzési eljárás lebonyolítása.',
        deliverable: 'Ellenjegyzett szerződés, cégbírósági bejegyzés',
        deliveryTime: 'Az aláírásig 6 hét, bejegyzés ezt követően',
        priceAssumptions: 'Legfeljebb három tárgyalási kör.',
      },
    },
  },
  {
    key: 'audit',
    tab: 'Könyvvizsgálat',
    request: {
      title: 'Pénzügyi átvilágítás cégvásárlás előtt',
      rows: [
        ['Ügyfél', 'vállalkozás (Kft., működő)'],
        ['Megbízás', 'eseti, projektdíj'],
        ['Szolgáltatás', 'due diligence (átvilágítás)'],
        ['Célcég árbevétele', '1–3 milliárd Ft'],
        ['Célcég létszáma', '45 fő'],
        ['Számviteli rend', 'magyar számviteli törvény'],
        ['Jelentés határideje', '6 héten belül'],
        ['Együttműködés', 'személyes és online'],
      ],
      more: 14,
    },
    offer: {
      alias: 'Ajánlattevő 2KQ8',
      price: '2 400 000 Ft nettó, egyszeri',
      provider: {
        verified: true,
        city: 'Győr',
        credentials: ['Magyar Könyvvizsgálói Kamarai tag'],
        yearsInPractice: 22,
        teamSize: '6–20 fős csapat',
        focusAreas: ['Pénzügyi átvilágítás', 'Átalakulás és apport'],
        clientSegments: ['Kis- és középvállalkozások', 'Nagyvállalatok'],
        industries: ['Gyártás', 'Kereskedelem'],
        insurance: { perClaim: 200000000, annual: 400000000 },
      },
      content: {
        scopeIncluded: 'Az utolsó két lezárt év beszámolójának és a folyó év főkönyvének átvilágítása, készletek, követelések és függő kötelezettségek vizsgálata, vezetői interjúk.',
        deliverable: 'Írásos átvilágítási jelentés, kockázati összefoglalóval',
        deliveryTime: 'Az adatszoba megnyitásától 5 hét',
        priceAssumptions: 'Legfeljebb egy telephely; a dokumentumok elektronikusan rendelkezésre állnak.',
      },
    },
  },
  {
    key: 'acc',
    tab: 'Könyvelés',
    request: {
      title: 'Könyvelőváltás, visszamenőleges rendbetétellel',
      rows: [
        ['Ügyfél', 'vállalkozás (Kft., működő)'],
        ['Megbízás', 'folyamatos, havidíj'],
        ['Bizonylatok', 'kb. 150 db / hó'],
        ['Létszám', '8 fő (bérszámfejtés)'],
        ['Visszamenőleg', 'igen, az év elejétől'],
        ['Árbevétel', '150–300 millió Ft'],
        ['Mikortól', 'a következő hónaptól'],
        ['Együttműködés', 'online'],
      ],
      more: 12,
    },
    offer: {
      alias: 'Ajánlattevő 9RTD',
      price: '180 000 Ft / hó nettó + egyszeri rendbetétel',
      provider: {
        verified: true,
        city: 'Szeged',
        credentials: ['Mérlegképes könyvelő'],
        yearsInPractice: 11,
        teamSize: '6–20 fős csapat',
        focusAreas: ['Könyvelés rendbetétele', 'Bérszámfejtés'],
        clientSegments: ['Mikrovállalkozások', 'Kis- és középvállalkozások'],
        industries: ['Kereskedelem', 'Építőipar'],
        insurance: null,
      },
      content: {
        scopeIncluded: 'Kettős könyvvitel, bérszámfejtés 8 főre, havi és éves bevallások, éves beszámoló. Az év eleji időszak könyvelésének átvizsgálása és javítása.',
        scopeExcluded: 'Könyvvizsgálat, hatósági képviselet.',
        deliverable: 'Rendezett főkönyv, havi zárás és vezetői kimutatás',
        deliveryTime: 'Rendbetétel 6 héten belül, utána havi zárás 15-ig',
      },
    },
  },
];

export function HomeExamples() {
  const [active, setActive] = useState(EXAMPLES[0].key);
  const [view, setView] = useState<'client' | 'pro'>('client');
  const ex = EXAMPLES.find((e) => e.key === active)!;

  const offerCard = (
    <div className="rounded-lg border bg-card p-5 sm:p-6">
      <p className="eyebrow mb-4">Minta · amit az ajánlatkérő lát</p>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-display text-lg font-semibold">{ex.offer.alias}</p>
        <p className="text-sm font-semibold">{ex.offer.price}</p>
      </div>
      <div className="mt-4 border-t pt-4">
        <ProviderProfileSummary p={ex.offer.provider} />
      </div>
      <div className="mt-4 border-t pt-4">
        <OfferContent o={ex.offer.content} />
      </div>
      <p className="mt-4 border-t pt-4 text-xs text-muted-foreground">
        Név és elérhetőség a kapcsolatfelvétel után. Igényenként legfeljebb három kapcsolatfelvétel.
      </p>
    </div>
  );

  const requestCard = (
    <div className="rounded-lg border bg-card p-5 sm:p-6">
      <p className="eyebrow mb-4">Minta · amit a szolgáltató lát</p>
      <p className="font-display text-lg font-semibold">{ex.request.title}</p>
      <dl className="mt-4 grid grid-cols-1 gap-x-4 gap-y-2 border-t pt-4 text-sm min-[400px]:grid-cols-2">
        {ex.request.rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-muted-foreground">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm text-gold-text">+ további {ex.request.more} adat és az ügyfél saját leírása</p>
      <p className="mt-4 border-t pt-4 text-xs text-muted-foreground">
        Az ügyfél neve és elérhetősége csak akkor látszik, ha az ügyfél kapcsolatba lép a szolgáltatóval.
      </p>
    </div>
  );

  return (
    <div>
      <div role="tablist" aria-label="Szakterület" className="mb-6 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-center">
        {EXAMPLES.map((e) => (
          <button
            key={e.key}
            role="tab"
            type="button"
            aria-selected={e.key === active}
            onClick={() => setActive(e.key)}
            className={`rounded-sm border px-4 py-2 text-sm transition-colors ${
              e.key === active ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-card hover:border-primary'
            }`}
          >
            {e.tab}
          </button>
        ))}
      </div>

      {/* Telefonon: nézetváltó a két oldal között */}
      <div className="mb-4 grid grid-cols-2 rounded-sm border bg-card p-1 md:hidden" role="tablist" aria-label="Nézet">
        {[
          ['client', 'Ajánlatkérőként'],
          ['pro', 'Szakértőként'],
        ].map(([k, label]) => (
          <button
            key={k}
            role="tab"
            type="button"
            aria-selected={view === k}
            onClick={() => setView(k as 'client' | 'pro')}
            className={`rounded-sm py-2 text-sm ${view === k ? 'bg-primary text-primary-foreground' : ''}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="md:hidden">{view === 'client' ? offerCard : requestCard}</div>
      <div className="hidden grid-cols-2 gap-6 md:grid">
        {offerCard}
        {requestCard}
      </div>
    </div>
  );
}
