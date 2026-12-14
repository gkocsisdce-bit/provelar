import { CREDENTIALS } from '@/lib/credentials';

export const CATEGORIES = [
  { id: 'ACCOUNTANT', label: 'Könyvelők', description: 'Egyszeres és kettős könyvvitel, bérszámfejtés, adóbevallások' },
  { id: 'TAX_ADVISOR', label: 'Adózási szakértők', description: 'Adótervezés, adóoptimalizálás, NAV képviselet' },
  { id: 'AUDITOR', label: 'Könyvvizsgálók', description: 'Kötelező és önkéntes könyvvizsgálat, pénzügyi átvilágítás' },
  { id: 'LAWYER', label: 'Ügyvédek', description: 'Cégalapítás, szerződések, peres képviselet, GDPR' },
] as const;

export const CATEGORY_MAP: Record<string, string> = {
  ACCOUNTANT: 'Könyvelők',
  TAX_ADVISOR: 'Adózási szakértők',
  AUDITOR: 'Könyvvizsgálók',
  LAWYER: 'Ügyvédek',
};

// Együttműködés jellege – KÖZÖS MAG (minden szakterületen azonos felirattal/sorrenddel).
// Könyvelő és könyvvizsgáló ág ezt használja; az eltérő ágak kiegészítik (lásd lent).
export const COOPERATION_TYPES = [
  { value: 'CONTINUOUS', label: 'Folyamatos megbízás' },
  { value: 'ONE_TIME', label: 'Eseti / egyszeri megbízás' },
  { value: 'UNKNOWN', label: 'Nem tudom még / kérek javaslatot' },
];

// Ág-specifikus együttműködés – CSAK ott, ahol eltér a közös magtól.
// A `coop` mező a kompatibilis enum-vödör (CooperationType). Könyvelő (ACCOUNTANT) és
// könyvvizsgáló (AUDITOR) itt NEM szerepel → a közös COOPERATION_TYPES-t kapja.
export const COOPERATION_BY_BRANCH: Record<string, { value: string; label: string; coop: string }[]> = {
  // Adótanácsadó: közös mag + NAV képviselet kiegészítés (eseti vödör, NAV-automatizmussal).
  TAX_ADVISOR: [
    { value: 'CONTINUOUS', label: 'Folyamatos megbízás', coop: 'CONTINUOUS' },
    { value: 'ONE_TIME', label: 'Eseti / egyszeri megbízás', coop: 'ONE_TIME' },
    { value: 'TAX_NAV', label: 'NAV ellenőrzés és képviselet', coop: 'ONE_TIME' },
    { value: 'UNKNOWN', label: 'Nem tudom még / kérek javaslatot', coop: 'UNKNOWN' },
  ],
  // Ügyvéd: részletes együttműködés-típusok (szándékosan megtartva, később gyomlálható).
  LAWYER: [
    { value: 'LAW_CONSULT', label: 'Eseti konzultáció / Tanácsadás', coop: 'ONE_TIME' },
    { value: 'LAW_CONTRACT', label: 'Szerződés / Okirat szerkesztése', coop: 'ONE_TIME' },
    { value: 'LAW_ADHOC', label: 'Eseti projekt / ügyintézés', coop: 'ONE_TIME' },
    { value: 'LAW_LITIGATION', label: 'Peres képviselet', coop: 'ONE_TIME' },
    { value: 'LAW_RETAINER', label: 'Tartós megbízás', coop: 'CONTINUOUS' },
    { value: 'LAW_OTHER', label: 'Egyéb', coop: 'UNKNOWN' },
  ],
};

// A "NAV ellenőrzés és képviselet" opció értéke – ehhez kötődik a NAV-eljárás automatizmus (B5).
export const TAX_NAV_COOPERATION = 'TAX_NAV';

// Kért díjtípus – KÖZÖS MAG (minden szakterületen azonos felirattal/sorrenddel).
// Könyvelő, adótanácsadó és könyvvizsgáló ág ezt használja; az ügyvéd ág kiegészíti (lásd lent).
export const FEE_TYPES = [
  { value: 'HOURLY', label: 'Óradíj' },
  { value: 'MONTHLY', label: 'Havi díj' },
  { value: 'YEARLY', label: 'Éves díj' },
  { value: 'PROJECT', label: 'Egyszeri / projektdíj' },
  { value: 'ADVISOR_SUGGESTED', label: 'Nem tudom / bízom a szakértő javaslatában' },
];

// Ág-specifikus díjtípus – CSAK ott, ahol eltér a közös magtól.
// Könyvelő/adótanácsadó/könyvvizsgáló itt NEM szerepel → a közös FEE_TYPES-t kapja.
export const FEE_BY_BRANCH: Record<string, { value: string; label: string }[]> = {
  // Ügyvéd: közös mag + ügyérték-százalék kiegészítés.
  // Ügyvéd (Gábor döntése, 2026-12-13): az ügyfél díjazási preferenciája, nem feltétel; az ügyvéd a saját díjformáját adja meg.
  // Tiszta sikerdíj nem opció: Üttv. 30. § (3) – a teljes munkadíj kétharmadát meghaladó eredményhez kötött rész bíróság előtt nem érvényesíthető.
  LAWYER: [
    { value: 'HOURLY', label: 'Óradíj' },
    { value: 'PROJECT', label: 'Fix díj' },
    // Folyamatos megbízásnál (konzulens, jogtanácsosi feladatok): havi átalánydíj. Eseti megbízásnál az űrlap nem engedi.
    { value: 'MONTHLY', label: 'Havi átalánydíj (folyamatos megbízásnál)' },
    { value: 'SUCCESS_PARTIAL', label: 'Részben eredményhez (sikerhez) kötött díj' },
    { value: 'ADVISOR_SUGGESTED', label: 'Nincs preferenciám' },
  ],
};

// Minden díjtípus rövid felirata megjelenítéshez (a kiválasztható listáktól függetlenül,
// hogy a korábban mentett kérések/ajánlatok értéke is mindig feloldható legyen).
export const FEE_LABELS: Record<string, string> = {
  HOURLY: 'Óradíj',
  MONTHLY: 'Havi díj',
  YEARLY: 'Éves díj',
  PROJECT: 'Egyszeri / projektdíj',
  PERCENTAGE: 'Ügyérték százaléka',
  ADVISOR_SUGGESTED: 'Bízom a szakértő javaslatában',
  SUCCESS_PARTIAL: 'Részben eredményhez kötött díj',
};

// Pénznem jele az ajánlatokban (az ajánlat pénzneme a kérés célországáé).
export const CURRENCY_SYMBOLS: Record<string, string> = { HUF: 'Ft', EUR: '€', CHF: 'CHF', GBP: '£', CZK: 'Kč', PLN: 'zł', RON: 'lei' };

/** Díjegység pénznemmel, pl. ('MONTHLY','EUR') → '€/hó'; pénznem nélkül forint. */
export function feeUnit(feeType: string | null | undefined, currency?: string | null): string {
  const unit = FEE_TYPE_UNITS[feeType ?? ''] ?? 'Ft';
  const sym = CURRENCY_SYMBOLS[currency || 'HUF'] ?? currency ?? 'Ft';
  return unit.replace(/^Ft/, sym);
}

export const FEE_TYPE_UNITS: Record<string, string> = {
  HOURLY: 'Ft/óra',
  MONTHLY: 'Ft/hó',
  YEARLY: 'Ft/év',
  PROJECT: 'Ft',
  PERCENTAGE: '%',
  SUCCESS_PARTIAL: 'Ft',
  ADVISOR_SUGGESTED: '',
};

// Egységes cégforma-lista (B6)
export const COMPANY_FORMS = [
  'Magánszemély',
  'Adószámos magánszemély',
  'Egyéni vállalkozó',
  'Betéti társaság (Bt.)',
  'Korlátolt felelősségű társaság (Kft.)',
  'Zártkörűen működő részvénytársaság (Zrt.)',
  'Nyilvánosan működő részvénytársaság (Nyrt.)',
  'Alapítvány',
  'Egyesület',
  'Egyéb',
];

export const TAX_FORMS = ['KATA', 'Átalányadó', 'VSZJA', 'TAO', 'KIVA'];

// Számviteli rend (B7)
export const ACCOUNTING_STANDARDS = [
  { value: 'MAGYAR', label: 'Magyar számviteli törvény (HAS)' },
  { value: 'IFRS', label: 'IFRS' },
  { value: 'US_GAAP', label: 'US GAAP' },
  { value: 'EGYEB', label: 'Egyéb' },
];

// Érintett adónemek (adószakértő ág, többszörös választás)
export const TAX_TYPES = [
  { value: 'SZJA', label: 'SZJA (pl. ingatlan, kripto)' },
  { value: 'AFA', label: 'ÁFA' },
  { value: 'TAO', label: 'Társasági adó (TAO)' },
  { value: 'KIVA', label: 'KIVA' },
  { value: 'HELYI', label: 'Helyi adók' },
  { value: 'ILLETEK', label: 'Illetékek' },
  { value: 'EGYEB', label: 'Egyéb' },
];

// Magánszemélyre szabott adónemek (magánszemély ág, adótanácsadás)
export const TAX_TYPES_INDIVIDUAL = [
  { value: 'SZJA', label: 'SZJA (pl. ingatlan, kripto, bérbeadás)' },
  { value: 'AFA', label: 'ÁFA' },
  { value: 'HELYI', label: 'Helyi adók' },
  { value: 'ILLETEK', label: 'Illetékek (pl. ajándékozási, öröklési)' },
  { value: 'EGYEB', label: 'Egyéb' },
];

// Könyvvizsgálói eseti szolgáltatások (csak eseti megbízás esetén, többszörös választás)
export const AUDIT_SERVICES = [
  'Cégátalakulás',
  'Apportértékelés',
  'Pályázati elszámolás auditja',
  'Due Diligence (átvilágítás)',
  'Konszolidált beszámoló auditja',
  'Végelszámolás auditja',
  'Egyéb eseti tanúsítás',
];

// Könyvvizsgálói árbevétel-sávok
export const AUDITOR_REVENUE_BANDS = [
  '300 millió Ft alatt',
  '300 millió – 1 milliárd Ft',
  '1 – 3 milliárd Ft',
  '3 milliárd Ft felett',
];

// Könyvvizsgálói mérlegfőösszeg-sávok
export const AUDITOR_BALANCE_BANDS = [
  '150 millió Ft alatt',
  '150 – 500 millió Ft',
  '500 millió Ft felett',
];

export const HUNGARIAN_COUNTIES = [
  'Baranya', 'Bács-Kiskun', 'Békés', 'Borsod-Abaúj-Zemplén',
  'Csongrád-Csanád', 'Fejér', 'Győr-Moson-Sopron', 'Hajdú-Bihar',
  'Heves', 'Jász-Nagykun-Szolnok', 'Komárom-Esztergom', 'Nógrád',
  'Pest', 'Somogy', 'Szabolcs-Szatmár-Bereg', 'Tolna', 'Vas',
  'Veszprém', 'Zala', 'Budapest',
];

// Ügyvéd – ügyféltípus (B: 5 opció)
export const LAWYER_CLIENT_TYPES = [
  { value: 'INDIVIDUAL', label: 'Magánszemély' },
  { value: 'SOLE_PROP', label: 'Egyéni vállalkozó' },
  { value: 'KFT', label: 'Korlátolt felelősségű társaság (Kft.)' },
  { value: 'ZRT', label: 'Részvénytársaság (Zrt./Nyrt.)' },
  { value: 'OTHER_ORG', label: 'Egyéb szervezet' },
];

// Ügyvéd – probléma-alapú főterületek (B10)
export const LAWYER_MAIN_AREAS = [
  { value: 'REAL_ESTATE', label: 'Ingatlanjog' },
  { value: 'COMPANY_LAW', label: 'Cégjog' },
  { value: 'FAMILY_INHERITANCE', label: 'Családjog és öröklés' },
  { value: 'LABOR_LAW', label: 'Munkajog' },
  { value: 'CRIMINAL', label: 'Büntetőjog' },
  { value: 'CONTRACTS', label: 'Szerződések' },
  { value: 'DAMAGES_DEBT', label: 'Kártérítés és követeléskezelés' },
  { value: 'MA', label: 'Cégeladás, cégvásárlás' },
  { value: 'OTHER', label: 'Egyéb' },
];

// Ügyvéd – alterületek főterületenként (többszörös választás)
export const LAWYER_SUB_AREAS: Record<string, string[]> = {
  REAL_ESTATE: ['Adásvételi szerződés', 'Bérleti jogviszony', 'Tulajdonjogi vita', 'Társasház / közös tulajdon', 'Építési / ingatlanfejlesztési ügy', 'Termőföld', 'Egyéb'],
  COMPANY_LAW: ['Cégalapítás', 'Cégmódosítás', 'Társasági szerződés', 'Tagi / tulajdonosi vita', 'Végelszámolás / megszűnés', 'Egyéb'],
  FAMILY_INHERITANCE: ['Házasság / válás', 'Vagyonmegosztás', 'Gyermekelhelyezés / tartás', 'Öröklés / hagyaték', 'Végrendelet', 'Egyéb'],
  LABOR_LAW: ['Munkaszerződés', 'Felmondás / jogvita', 'Munkáltatói képviselet', 'Munkavállalói képviselet', 'Egyéb'],
  CRIMINAL: ['Védelem (terhelt)', 'Sértetti képviselet', 'Gazdasági bűncselekmény', 'Közlekedési ügy', 'Egyéb'],
  CONTRACTS: ['Szerződés készítése', 'Szerződés véleményezése', 'Szerződésszegés', 'Általános szerződési feltételek', 'Egyéb'],
  DAMAGES_DEBT: ['Kártérítési igény', 'Követelés behajtása', 'Fizetési meghagyás', 'Végrehajtás', 'Egyéb'],
  MA: ['Cégeladás (eladói oldal)', 'Cégvásárlás (vevői oldal)', 'Átvilágítás (due diligence)', 'Tranzakciós szerződések', 'Egyéb'],
  OTHER: ['Egyéb jogi ügy'],
};

// Ügyvéd – folyamatban lévő eljárás (B12, egyválasztós)
export const ONGOING_PROCEDURES = [
  'Nincs',
  'Peren kívüli',
  'Közigazgatási eljárás',
  'Rendőrségi szakasz',
  'Ügyészségi szakasz',
  'Bírósági szakasz',
  'Fizetési meghagyásos eljárás (FMH)',
  'Végrehajtási eljárás',
  'Felszámolási eljárás',
  'Csődeljárás',
];

// A magyar engedélytípusok (a részletek – kibocsátó, nyilvántartás – a lib/credentials.ts-ben).
export const LICENSE_TYPES = CREDENTIALS.HU.map(({ value, label, categories }) => ({ value, label, categories }));

// Melyik szakterületeket fedi le egy adott engedélytípus
export const LICENSE_CATEGORY_MAP: Record<string, string[]> = LICENSE_TYPES.reduce(
  (acc, lt) => { acc[lt.value] = lt.categories; return acc; },
  {} as Record<string, string[]>
);

// Visszaadja azokat a kiválasztott szakterületeket, amelyekhez NINCS
// érvényes (típus + nyilvántartási szám + felelős személy) engedély megadva.
export function getUncoveredCategories(
  selectedCategories: string[],
  licenses: { licenseType: string; licenseNumber: string; responsiblePerson?: string }[]
): string[] {
  const covered = new Set<string>();
  for (const lic of licenses) {
    if (!lic.licenseType || !lic.licenseNumber?.trim() || !lic.responsiblePerson?.trim()) continue;
    for (const cat of LICENSE_CATEGORY_MAP[lic.licenseType] ?? []) covered.add(cat);
  }
  return selectedCategories.filter((c) => !covered.has(c));
}
