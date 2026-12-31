// Helyi aloldalak (Gábor, 2026-12-15): szakterület × helyszín, Budapest, Pest megye és a 19 megyeszékhely.
// Tiszta adat, adatbázis nélkül. A kérdés-válaszok szakmai átnézésre várnak (Gábor).

export type SeoProfession = {
  slug: string;
  category: 'ACCOUNTANT' | 'TAX_ADVISOR' | 'AUDITOR' | 'LAWYER';
  name: string; // Könyvelő
  nameAcc: string; // Könyvelőt
  plural: string; // könyvelők
  pluralAcc: string; // könyvelőktől
  possAcc: string; // könyvelőjét („Találja meg könyvelőjét”)
  adj: string; // Könyvelői („Könyvelői ajánlatot kérek”)
  services: string[];
  intro: string;
  faqs: { q: string; a: string }[];
};

export type SeoLocation = {
  slug: string;
  name: string; // Szeged, Pest megye
  inForm: string; // Szegeden, Pest megyében
  county: string; // a HUNGARIAN_COUNTIES szerinti név
  isCountySeat: boolean;
  subtitle?: string; // az áttekintő oldalon a név alatt, ha nem megyeszékhely
  towns: string[]; // a megye további nagyobb települései
};

const PROFESSIONS_BY_SLUG: SeoProfession[] = [
  {
    slug: 'konyvelo',
    category: 'ACCOUNTANT',
    name: 'Könyvelő',
    nameAcc: 'Könyvelőt',
    possAcc: 'könyvelőjét',
    adj: 'Könyvelői',
    plural: 'könyvelők',
    pluralAcc: 'könyvelőktől',
    services: ['egyszeres és kettős könyvvitel', 'bérszámfejtés', 'adó- és járulékbevallások', 'éves beszámoló'],
    intro: 'Egyéni vállalkozás, Bt. vagy Kft. könyvelését keresi, esetleg könyvelőt váltana? Írja le, mire van szüksége, és engedéllyel rendelkező, ellenőrzött könyvelők küldenek Önnek ajánlatot.',
    faqs: [
      { q: 'Mennyibe kerül egy könyvelő?', a: 'A díj a cégformától, a havi bizonylatok számától, a bérszámfejtéstől, az áfás státusztól, a külföldi kapcsolatoktól és még sok egyéb tényezőtől függ. Röviden: a feladat mennyisége, összetettsége és a kapcsolódó adókockázat befolyásolja. Az ajánlatkérésben ezeket megadja, a könyvelők pedig konkrét díjjal válaszolnak, így egy helyen hasonlíthatja össze őket.' },
      { q: 'Kell-e személyesen találkoznom a könyvelővel?', a: 'Nem feltétlenül. A könyvelők többsége ma már online, elektronikus bizonylatkezeléssel dolgozik. Az ajánlatkérésben megadhatja, hogy személyes vagy online együttműködést szeretne, illetve mekkora távolságon belül.' },
      { q: 'Válthatok könyvelőt év közben?', a: 'Igen, könyvelőt év közben is lehet váltani; ilyenkor a korábbi könyvelő átadja az iratokat az újnak. Ha váltani szeretne, jelezze az ajánlatkérésben, hogy a könyvelők ezzel is számolhassanak.' },
      { q: 'Mi a különbség a könyvelő és az adótanácsadó között?', a: 'A legfontosabb, hogy a könyveléshez és az adótanácsadáshoz két teljesen különböző tevékenységi engedély szükséges. Mindkettőt a Pénzügyminisztérium adja ki azoknak, akik megfelelnek a szakmai követelményeknek. A könyvelő vezeti a könyveket és elkészíti a bevallásokat, az adótanácsadó adótervezéssel, összetett adókérdésekkel és hatósági képviselettel is foglalkozik. Egy ajánlatkérésben mindkettőre kérhet ajánlatot.' },
    ],
  },
  {
    slug: 'adotanacsado',
    category: 'TAX_ADVISOR',
    name: 'Adótanácsadó',
    nameAcc: 'Adótanácsadót',
    possAcc: 'adótanácsadóját',
    adj: 'Adótanácsadói',
    plural: 'adótanácsadók',
    pluralAcc: 'adótanácsadóktól',
    services: ['adótervezés', 'NAV-ellenőrzés és képviselet', 'magánszemélyek adóügyei', 'tranzakciók és ingatlanügyletek adózása'],
    intro: 'Vállalkozása vagy magánszemélyként felmerült adókérdése van, NAV-ellenőrzés előtt áll, vagy egy ügyletet tervez? Írja le a helyzetet, és ellenőrzött, nyilvántartásba vett adótanácsadók, adószakértők és okleveles adószakértők küldenek Önnek ajánlatot.',
    faqs: [
      { q: 'Mikor érdemes adótanácsadót megbízni?', a: 'Jellemzően akkor, ha adótervezésre vagy jogszerű adóoptimalizálásra van szüksége, vállalkozást indít vagy alakít át, ingatlan- vagy cégügyletet tervez, kapcsolt vállalkozások közötti ügyletei vannak (transzferár-kérdések), külföldi jövedelme van, illetve NAV-ellenőrzés előtt vagy alatt. Minél korábban kér tanácsot, annál több lehetőség marad a jó megoldásra.' },
      { q: 'Képviselhet-e az adótanácsadó a NAV előtt?', a: 'Igen, a nyilvántartásba vett adótanácsadó, adószakértő és okleveles adószakértő meghatalmazás alapján képviselheti Önt az adóhatóság előtt. Adóügyben ügyvéd is képviselheti, például adójogi szakjogász végzettséggel rendelkező ügyvéd.' },
      { q: 'Magánszemélyként is kérhetek ajánlatot?', a: 'Igen. Az ajánlatkérés elején megadhatja, hogy magánszemélyként vagy vállalkozásként keres szakértőt.' },
      { q: 'Mennyibe kerül egy adótanácsadó?', a: 'A díjat főként az befolyásolja, hogy magánszemély vagy vállalkozás kéri, mennyire összetett az adókérdés, mekkora az ügylet értéke és az adókockázat, kell-e speciális szakértelem (például külföldi jövedelem, kriptoeszközök, ingatlan), valamint a feladat időigénye és sürgőssége. Számít az is, hogy egyszeri tanácsról vagy tartós megbízásról van szó: van, aki óradíjjal, van, aki fix díjjal dolgozik. Az ajánlatokban a szolgáltatók megadják a díjukat, így össze tudja hasonlítani őket.' },
    ],
  },
  {
    slug: 'konyvvizsgalo',
    category: 'AUDITOR',
    name: 'Könyvvizsgáló',
    nameAcc: 'Könyvvizsgálót',
    possAcc: 'könyvvizsgálóját',
    adj: 'Könyvvizsgálói',
    plural: 'könyvvizsgálók',
    pluralAcc: 'könyvvizsgálóktól',
    services: ['kötelező könyvvizsgálat', 'önkéntes könyvvizsgálat', 'pénzügyi átvilágítás', 'apportértékelés'],
    intro: 'Kötelező vagy önkéntes könyvvizsgálatra, átvilágításra vagy apportértékelésre keres szakembert? Írja le, mire van szüksége, és kamarai tag, ellenőrzött könyvvizsgálók küldenek Önnek ajánlatot.',
    faqs: [
      { q: 'Miben segíthet egy könyvvizsgáló?', a: 'Elvégzi az éves (egyedi vagy összevont) beszámoló kötelező vagy önkéntes könyvvizsgálatát, ellenőrzi az átalakulás, egyesülés és szétválás vagyonmérleg-tervezeteit, értékeli a nem pénzbeli hozzájárulást (apportot), ellenőrzi a közbenső mérleget (például osztalékelőleghez), átvilágítja a céget adásvétel vagy befektetés előtt, ellenőrzi a fenntarthatósági (ESG) jelentést, valamint a támogatási és pályázati elszámolásokat.' },
      { q: 'Kötelező-e a könyvvizsgálat a cégemnél?', a: 'Ez a törvényi értékhatároktól, a cégformától és a tevékenységtől függ. Ha nem biztos benne, az ajánlatkérésben jelezze, és a könyvvizsgálók ezt is megválaszolják.' },
      { q: 'Ki adhat ajánlatot könyvvizsgálatra?', a: 'Csak a Magyar Könyvvizsgálói Kamara nyilvántartásában szereplő, általunk ellenőrzött könyvvizsgáló vagy könyvvizsgáló cég.' },
      { q: 'Mire jó az önkéntes könyvvizsgálat?', a: 'Gyakran bank, befektető vagy vevő kéri, illetve a tulajdonosok szeretnének független megerősítést a beszámolóról. Ilyenkor is kérhet ajánlatot.' },
      { q: 'Mikor érdemes megbízni a könyvvizsgálót?', a: 'Időben, jóval a beszámoló elkészítése előtt, hogy a könyvvizsgáló meg tudja tervezni a munkát. Az ajánlatkérésben megadhatja a határidőt.' },
    ],
  },
  {
    slug: 'ugyved',
    category: 'LAWYER',
    name: 'Ügyvéd',
    nameAcc: 'Ügyvédet',
    possAcc: 'ügyvédjét',
    adj: 'Ügyvédi',
    plural: 'ügyvédek',
    pluralAcc: 'ügyvédektől',
    services: ['cégalapítás és cégügyek', 'szerződések', 'ingatlan-adásvétel', 'munkajog', 'peres és nemperes képviselet'],
    intro: 'Cégalapításhoz, szerződéshez, ingatlanügylethez vagy jogvitához keres ügyvédet? Írja le az ügyet, és kamarai tag, ellenőrzött ügyvédek küldenek Önnek ajánlatot.',
    faqs: [
      { q: 'Milyen ügyekben kérhetek ajánlatot?', a: 'Többek között cégalapításra és cégmódosításra, szerződések elkészítésére vagy átnézésére, ingatlan-adásvételre, munkajogi és családjogi ügyekre, valamint peres és nemperes képviseletre.' },
      { q: 'Kell-e ügyvéd a cégalapításhoz?', a: 'A cégbejegyzési eljárásban a jogi képviselet kötelező, ezért a cégalapításhoz ügyvéd (vagy közjegyző) közreműködése szükséges.' },
      { q: 'Kell-e ügyvéd az ingatlan-adásvételhez?', a: 'Az adásvételhez, a tulajdonjog bejegyzése érdekében, ügyvédi ellenjegyzéssel ellátott magánokirat vagy közokirat (például közjegyzői okirat) kell, a megfelelő elektronikus formában. A szerződés önmagában nem szerzi meg a tulajdonjogot, ahhoz a bejegyzés is kell.' },
      { q: 'Ügyvéd vagy közjegyző kell?', a: 'Ingatlan-adásvételhez, ajándékozáshoz, tartási szerződéshez, cégalapításhoz és házassági vagyonjogi szerződéshez a jogszabály az ügyvéd által ellenjegyzett okiratot és a közjegyzői okiratot egyaránt elfogadja. Ügyvédtől ajánlatot is kérhet, így a díjakat össze tudja hasonlítani.' },
      { q: 'Mennyibe kerül egy ügyvéd?', a: 'Az ügyvédi díjban szabadon lehet megállapodni. A díjat főként az ügy típusa és bonyolultsága, az ügy értéke, a feladat időigénye, a szükséges szakterület és a sürgősség befolyásolja. Az ajánlatokban az ügyvédek megadják a díjukat, így össze tudja hasonlítani őket.' },
    ],
  },
];

// Megjelenési sorrend mindenhol, mint a nyitóképen: a könyvelés a többi mellett, nem élen (Gábor, 2026-12-15).
const PROFESSION_ORDER = ['konyvvizsgalo', 'adotanacsado', 'ugyved', 'konyvelo'];
export const SEO_PROFESSIONS: SeoProfession[] = [...PROFESSIONS_BY_SLUG].sort(
  (a, b) => PROFESSION_ORDER.indexOf(a.slug) - PROFESSION_ORDER.indexOf(b.slug),
);

export const SEO_LOCATIONS: SeoLocation[] = [
  { slug: 'budapest', name: 'Budapest', inForm: 'Budapesten', county: 'Budapest', isCountySeat: false, subtitle: 'Főváros', towns: [] },
  { slug: 'pest-megye', name: 'Pest megye', inForm: 'Pest megyében', county: 'Pest', isCountySeat: false, subtitle: 'Budapest környéke és a megye', towns: ['Érd', 'Gödöllő', 'Vác', 'Szentendre', 'Budaörs', 'Cegléd'] },
  { slug: 'kecskemet', name: 'Kecskemét', inForm: 'Kecskeméten', county: 'Bács-Kiskun', isCountySeat: true, towns: ['Baja', 'Kiskunfélegyháza', 'Kiskunhalas'] },
  { slug: 'pecs', name: 'Pécs', inForm: 'Pécsett', county: 'Baranya', isCountySeat: true, towns: ['Mohács', 'Komló', 'Szigetvár'] },
  { slug: 'bekescsaba', name: 'Békéscsaba', inForm: 'Békéscsabán', county: 'Békés', isCountySeat: true, towns: ['Gyula', 'Orosháza', 'Békés'] },
  { slug: 'miskolc', name: 'Miskolc', inForm: 'Miskolcon', county: 'Borsod-Abaúj-Zemplén', isCountySeat: true, towns: ['Kazincbarcika', 'Ózd', 'Tiszaújváros'] },
  { slug: 'szeged', name: 'Szeged', inForm: 'Szegeden', county: 'Csongrád-Csanád', isCountySeat: true, towns: ['Hódmezővásárhely', 'Makó', 'Szentes'] },
  { slug: 'szekesfehervar', name: 'Székesfehérvár', inForm: 'Székesfehérváron', county: 'Fejér', isCountySeat: true, towns: ['Dunaújváros', 'Mór', 'Bicske'] },
  { slug: 'gyor', name: 'Győr', inForm: 'Győrben', county: 'Győr-Moson-Sopron', isCountySeat: true, towns: ['Sopron', 'Mosonmagyaróvár', 'Csorna'] },
  { slug: 'debrecen', name: 'Debrecen', inForm: 'Debrecenben', county: 'Hajdú-Bihar', isCountySeat: true, towns: ['Hajdúböszörmény', 'Hajdúszoboszló', 'Balmazújváros'] },
  { slug: 'eger', name: 'Eger', inForm: 'Egerben', county: 'Heves', isCountySeat: true, towns: ['Gyöngyös', 'Hatvan', 'Füzesabony'] },
  { slug: 'szolnok', name: 'Szolnok', inForm: 'Szolnokon', county: 'Jász-Nagykun-Szolnok', isCountySeat: true, towns: ['Jászberény', 'Karcag', 'Törökszentmiklós'] },
  { slug: 'tatabanya', name: 'Tatabánya', inForm: 'Tatabányán', county: 'Komárom-Esztergom', isCountySeat: true, towns: ['Esztergom', 'Tata', 'Komárom'] },
  { slug: 'salgotarjan', name: 'Salgótarján', inForm: 'Salgótarjánban', county: 'Nógrád', isCountySeat: true, towns: ['Balassagyarmat', 'Bátonyterenye', 'Pásztó'] },
  { slug: 'kaposvar', name: 'Kaposvár', inForm: 'Kaposváron', county: 'Somogy', isCountySeat: true, towns: ['Siófok', 'Marcali', 'Barcs'] },
  { slug: 'nyiregyhaza', name: 'Nyíregyháza', inForm: 'Nyíregyházán', county: 'Szabolcs-Szatmár-Bereg', isCountySeat: true, towns: ['Kisvárda', 'Mátészalka', 'Nyírbátor'] },
  { slug: 'szekszard', name: 'Szekszárd', inForm: 'Szekszárdon', county: 'Tolna', isCountySeat: true, towns: ['Paks', 'Dombóvár', 'Bonyhád'] },
  { slug: 'szombathely', name: 'Szombathely', inForm: 'Szombathelyen', county: 'Vas', isCountySeat: true, towns: ['Sárvár', 'Kőszeg', 'Körmend'] },
  { slug: 'veszprem', name: 'Veszprém', inForm: 'Veszprémben', county: 'Veszprém', isCountySeat: true, towns: ['Pápa', 'Ajka', 'Balatonfüred'] },
  { slug: 'zalaegerszeg', name: 'Zalaegerszeg', inForm: 'Zalaegerszegen', county: 'Zala', isCountySeat: true, towns: ['Nagykanizsa', 'Keszthely', 'Lenti'] },
];

export function seoProfession(slug: string) {
  return SEO_PROFESSIONS.find((p) => p.slug === slug) ?? null;
}
export function seoLocation(slug: string) {
  return SEO_LOCATIONS.find((l) => l.slug === slug) ?? null;
}

/** A megye „-ban/-ben” alakja a szövegben: Budapest → Budapesten, Bács-Kiskun → Bács-Kiskun megyében. */
export function countyInForm(county: string): string {
  if (county === 'Budapest') return 'Budapesten';
  return `${county} megyében`;
}

/** Az összes aloldal útvonala (sitemaphez, belső linkekhez). */
export function allSeoPaths(): string[] {
  return SEO_PROFESSIONS.flatMap((p) => [`/${p.slug}`, ...SEO_LOCATIONS.map((l) => `/${p.slug}/${l.slug}`)]);
}
