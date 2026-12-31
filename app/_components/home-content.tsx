'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FadeIn } from '@/components/ui/animate';
import { HomeExamples } from './home-examples';

// Nyitóoldal – visszafogott, „privátbanki” arculat: petrol, törtfehér, arany; serif címek,
// vékony vonalak, kevés lekerekítés, ikonok és illusztrációk nélkül.
//
// VISSZAÁLLÍTÁS: ha a „Szakértő vagyok” rész újra a nyitóképben legyen (két egyenrangú oszlop),
// állítsd a PROVIDER_IN_HERO értékét true-ra. Ekkor a lenti külön szakértői szekció eltűnik.
const PROVIDER_IN_HERO = false;

// A sorrend szándékos: a könyvelés ugyanazon a szigorú mércén, a többi szakterület mellett áll.
// A nyitókép szakterület-sora: kattintásra az űrlap az adott szakterülettel előre bejelölve nyílik.
// Sorrend: ugyanaz, mint a „Szakterületek” blokkban – a könyvelés a többi mellett, nem élen (Gábor, 2026-12-15).
// Váltakozó főcím (Gábor, 2026-12-16): „Találja meg [könyvelőjét]”; kattintásra a szakma rögzül, a gomb is vele változik.
const HERO_AREAS = [
  { label: 'Könyvvizsgáló', acc: 'Könyvvizsgálót', slug: 'konyvvizsgalo', poss: 'könyvvizsgálóját', adj: 'Könyvvizsgálói' },
  { label: 'Adótanácsadó', acc: 'Adótanácsadót', slug: 'adotanacsado', poss: 'adótanácsadóját', adj: 'Adótanácsadói' },
  { label: 'Ügyvéd', acc: 'Ügyvédet', slug: 'ugyved', poss: 'ügyvédjét', adj: 'Ügyvédi' },
  { label: 'Könyvelő', acc: 'Könyvelőt', slug: 'konyvelo', poss: 'könyvelőjét', adj: 'Könyvelői' },
];
const HERO_START = 3; // könyvelő
const HERO_INTERVAL_MS = 2500;

function useHeroArea() {
  const [idx, setIdx] = useState(HERO_START);
  const [locked, setLocked] = useState(false);
  const [fade, setFade] = useState(false);
  useEffect(() => {
    if (locked) return;
    // Aki kikapcsolta az animációt, annak nem vált a szó.
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => {
      setFade(true);
      setTimeout(() => {
        setIdx((i) => (i + 1) % HERO_AREAS.length);
        setFade(false);
      }, 250);
    }, HERO_INTERVAL_MS);
    return () => clearInterval(t);
  }, [locked]);
  const choose = (i: number) => {
    setLocked(true);
    setFade(false);
    setIdx(i);
  };
  return { area: HERO_AREAS[idx], idx, fade, choose };
}

const AREAS = [
  { title: 'Könyvvizsgálók', slug: 'konyvvizsgalo', desc: 'Kötelező és önkéntes könyvvizsgálat, pénzügyi átvilágítás, apportértékelés.' },
  { title: 'Adószakemberek', slug: 'adotanacsado', desc: 'Adótervezés, NAV előtti képviselet, szakértői állásfoglalások, tranzakciók adózása.' },
  { title: 'Ügyvédek', slug: 'ugyved', desc: 'Cégalapítás, szerződések, ingatlanjog, munkajog, peres és nemperes képviselet.' },
  { title: 'Könyvelők', slug: 'konyvelo', desc: 'Egyszeres és kettős könyvvitel, bérszámfejtés, bevallások, beszámolókészítés.' },
];

const STEPS = [
  {
    n: '01',
    title: 'Írja le az igényét',
    desc: 'Strukturált űrlapon adja meg, miben kér ajánlatot. A szolgáltatók pontosan látják, mire válaszolnak – az Ön nevét és elérhetőségét viszont nem.',
  },
  {
    n: '02',
    title: 'Ajánlatokat kap ellenőrzött szolgáltatóktól',
    desc: 'Ajánlatot csak tevékenységi engedéllyel vagy kamarai tagsággal rendelkező szolgáltató adhat. Az ajánlat előtt kérdezhetnek is Öntől, névtelenül.',
  },
  {
    n: '03',
    title: 'Szűkebb kört választ, majd dönt',
    desc: 'Legfeljebb három ajánlattevővel veszi fel a kapcsolatot, egyeztet velük, és Ön dönti el, kit bíz meg.',
  },
];

const TRUST = [
  {
    title: 'Ellenőrzött szolgáltatók',
    desc: 'Minden szolgáltatót egyenként ellenőrzünk: tevékenységi engedély, nyilvántartási szám és felelős személy alapján, mielőtt ajánlatot adhatna.',
  },
  {
    title: 'Kéretlen hívások nélkül',
    desc: 'Nincs nyilvános adatlap. Elérhetőségét csak az a legfeljebb három szolgáltató kapja meg, akivel Ön maga lép kapcsolatba.',
  },
  {
    title: 'Átlátható döntés',
    desc: 'Az ajánlatokat egy helyen, egyértelmű díjakkal, azonos szerkezetben hasonlíthatja össze.',
  },
];

function SectionTitle({ eyebrow, title, intro, dark }: { eyebrow?: string; title: string; intro?: string; dark?: boolean }) {
  return (
    <div className="mx-auto mb-10 max-w-2xl text-center md:mb-14">
      <span className="gold-rule" />
      {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
      <h2 className="font-display text-3xl font-semibold md:text-4xl">{title}</h2>
      {intro && <p className={`mt-4 text-base md:text-lg ${dark ? 'text-[#F4F5EF]/75' : 'text-muted-foreground'}`}>{intro}</p>}
    </div>
  );
}

export function HomeContent(_props: { counts?: Record<string, number> }) {
  const hero = useHeroArea();
  return (
    <>
      {/* Nyitókép */}
      <section className="section-dark relative overflow-hidden">
        {/* Finom, álló fényfolt a háttérben (nincs animáció). */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: 'radial-gradient(80% 60% at 50% 0%, rgba(199,159,87,0.10), transparent 70%)' }}
        />
        <div className="relative mx-auto max-w-[1200px] px-4 py-9 text-center sm:py-20 md:py-28">
          <FadeIn>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-mark-light-bold.svg" alt="" aria-hidden="true" className="mx-auto mb-4 h-14 w-auto sm:mb-7 sm:h-20 md:h-28" />
            <h1 className="font-display text-4xl font-semibold leading-tight [hyphens:manual] sm:text-5xl md:text-6xl">
              <span className="sr-only">Találja meg a legmegfelelőbb szakértőt: könyvvizsgálót, adótanácsadót, ügyvédet vagy könyvelőt</span>
              <span aria-hidden="true">
                Találja meg{' '}
                <span className={`inline-block text-[#C79F57] transition-opacity duration-200 ${hero.fade ? 'opacity-0' : 'opacity-100'}`}>
                  {hero.area.poss}
                </span>
              </span>
            </h1>
            <p className="mt-7 text-xs uppercase tracking-[0.14em] text-[#F4F5EF]/55">Kit keres?</p>
            <div role="group" aria-label="Szakterületek" className="mx-auto mt-3 flex max-w-3xl flex-wrap items-center justify-center gap-2">
              {HERO_AREAS.map((a, i) => (
                <button
                  key={a.slug}
                  type="button"
                  aria-pressed={hero.idx === i}
                  onClick={() => hero.choose(i)}
                  className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${hero.idx === i ? 'border-[#C79F57] text-[#C79F57]' : 'border-white/20 text-[#F4F5EF]/75 hover:border-[#C79F57]/60'}`}
                >
                  {a.acc}
                </button>
              ))}
            </div>
            <p className="mx-auto mt-5 max-w-xl text-base text-[#F4F5EF]/80 sm:text-lg [hyphens:manual]">
              Egy helyen, ellenőrzött, tevékenységi engedéllyel rendelkező szolgáltatóktól.
            </p>
          </FadeIn>

          {PROVIDER_IN_HERO ? (
            <div className="mx-auto mt-12 grid max-w-3xl grid-cols-1 md:grid-cols-2">
              <div className="px-4 py-6 md:border-r md:border-white/15 md:px-8">
                <p className="eyebrow mb-3">Ajánlatkérés</p>
                <h2 className="font-display text-2xl font-semibold">Szakértőt keresek</h2>
                <p className="mt-3 text-sm text-[#F4F5EF]/75">Írja le, milyen szakértőt keres, és kérjen személyre szabott ajánlatokat.</p>
                <Link href="/igeny" className="mt-6 block">
                  <Button variant="gold" size="lg" className="w-full">Kezdjük el <ChevronRight className="ml-1" /></Button>
                </Link>
              </div>
              <div className="border-t border-white/15 px-4 py-6 md:border-t-0 md:px-8">
                <p className="eyebrow mb-3">Szakmai platform</p>
                <h2 className="font-display text-2xl font-semibold">Szakértő vagyok</h2>
                <p className="mt-3 text-sm text-[#F4F5EF]/75">Csatlakozzon a platformhoz, és fogadjon új ügyfeleket szakterületén.</p>
                <Link href="/szolgaltato-regisztracio" className="mt-6 block">
                  <Button variant="outline-light" size="lg" className="w-full">Tudjon meg többet <ChevronRight className="ml-1" /></Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="mx-auto mt-10 flex max-w-md flex-col items-center gap-4">
              <Link href={`/igeny?szakterulet=${hero.area.slug}`} className="w-full sm:w-auto">
                <Button variant="gold" size="lg" className="w-full px-10 sm:w-auto">
                  {hero.area.adj} ajánlatot kérek <ChevronRight className="ml-1" />
                </Button>
              </Link>
              <Link href={`/${hero.area.slug}`} className="text-sm text-[#F4F5EF]/70 underline-offset-4 hover:underline">
                Bővebben: {hero.area.label.toLowerCase()} kereséséről
              </Link>
              <p className="text-sm text-[#F4F5EF]/65">
                Ingyenes az ajánlatkérőknek · adatait csak az kapja meg, akit Ön kiválaszt
              </p>
              <a href="#szakertoknek" className="py-2 text-sm text-[#C79F57] underline-offset-4 hover:underline">
                Szakértő? Csatlakozzon a platformhoz
              </a>
            </div>
          )}
        </div>
      </section>

      {/* Szakterületek */}
      <section className="py-16 md:py-24">
        <div className="mx-auto max-w-[1000px] px-4">
          <SectionTitle title="Szakterületek" />
          <div className="grid grid-cols-1 sm:grid-cols-2">
            {AREAS.map((a, i) => (
              <Link
                key={a.title}
                href={`/igeny?szakterulet=${a.slug}`}
                className={[
                  'group block border-border py-6 sm:px-8',
                  i > 0 ? 'border-t' : '',
                  i === 1 ? 'sm:border-t-0' : '',
                  i % 2 === 0 ? 'sm:border-r sm:pl-0' : 'sm:pr-0',
                ].join(' ')}
              >
                <h3 className="font-display text-xl font-semibold group-hover:text-gold-text">{a.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{a.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Hogyan működik */}
      <section id="hogyan-mukodik" className="scroll-mt-20 border-y border-border bg-card py-16 md:py-24">
        <div className="mx-auto max-w-[1100px] px-4">
          <SectionTitle title="Hogyan működik?" />
          <ol className="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
            {STEPS.map((s) => (
              <li key={s.n} className="border-t border-primary pt-5">
                <p className="font-display text-sm font-semibold text-gold-text">{s.n}</p>
                <h3 className="mt-2 font-display text-xl font-semibold">{s.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Mintanézet: így néz ki a gyakorlatban */}
      <section className="py-16 md:py-24">
        <div className="mx-auto max-w-[1100px] px-4">
          <SectionTitle
            title="Így néz ki a gyakorlatban"
            intro="Az ajánlatkérő ellenőrzött szolgáltatók névtelen profilját és strukturált ajánlatát látja, a szolgáltató pedig részletes igényt – a kapcsolatfelvételig alapesetben mindkét fél névtelen."
          />
          <HomeExamples />
        </div>
      </section>

      {/* Bizalom */}
      <section className="border-t border-border bg-card py-16 md:py-24">
        <div className="mx-auto max-w-[1100px] px-4">
          <SectionTitle title="Amire számíthat" />
          <div className="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
            {TRUST.map((t) => (
              <div key={t.title} className="border-t border-border pt-5">
                <h3 className="font-display text-xl font-semibold">{t.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t.desc}</p>
              </div>
            ))}
          </div>
          {/* Miben más – ügyfeleknek: név nélkül, csak igaz állításokkal (Gábor, 2026-12-15). */}
          <div className="mt-14 rounded-lg border border-border bg-background p-6 md:p-8">
            <h3 className="font-display text-2xl font-semibold">Miben más a Provelar?</h3>
            <ul className="mt-5 grid grid-cols-1 gap-x-10 gap-y-5 md:grid-cols-2">
              {[
                ['Nem Önnek kell válogatnia', 'Nem kell névsorokat böngésznie, profilokat összevetnie és egyenként telefonálnia. Leírja, mire van szüksége, és mi azokhoz a szolgáltatókhoz juttatjuk el, akiknek a szakterülete, ügyfélköre és elérhetősége megfelel az igényének.'],
                ['Viszont Ön választ, nem Önt választják', 'A szolgáltatók csak az igényét látják, a nevét és az elérhetőségét nem, így senki nem hívhatja fel kéretlenül, mielőtt ajánlatot látna. A beérkezett ajánlatok közül Ön választja ki, kivel veszi fel a kapcsolatot (legfeljebb hárommal), és csak ők kapják meg az elérhetőségét.'],
                ['Önnek díjmentes', 'Az ajánlatkérés és az ajánlatok fogadása ingyenes, és semmire nem kötelezi. A portál díját a szolgáltatók fizetik.'],
                ['Közvetlenül a kiválasztott szolgáltatóval szerződik', 'A díjban és a feltételekben a szolgáltatóval közvetlenül állapodik meg, mi nem teszünk rá felárat.'],
                ['Senki nem veheti meg az első helyet', 'Az ajánlatok semleges sorrendben jelennek meg. Nincs kiemelés, nincs fizetett előresorolás, csak az ajánlat számít.'],
              ].map(([t, d]) => (
                <li key={t}>
                  <p className="font-semibold text-gold-text">{t}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{d}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Szakértőknek */}
      {!PROVIDER_IN_HERO && (
        <section id="szakertoknek" className="section-dark scroll-mt-20 py-16 md:py-24">
          <div className="mx-auto max-w-[1100px] px-4">
            <SectionTitle
              dark
              eyebrow="Szakmai platform"
              title="Szakértőknek"
              intro="Komoly megbízások, ellenőrzött szakmai közegben. Ide csak tevékenységi engedéllyel vagy kamarai tagsággal rendelkező szolgáltatók kerülhetnek be: egyéni szakemberek és cégek egyaránt."
            />
            <div className="grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-x-12">
              {[
                {
                  title: 'Nem vagyunk névsor, nincs kirakat, nincs nyilvános adatlap',
                  desc: 'Nevét és adatait nem tesszük ki nyilvános névsorba vagy keresőbe. A portálon csak az szerepel, aki maga csatlakozott, és őt is csak az az ügyfél látja – név nélkül –, akinek ajánlatot ad. Árai nem nyilvánosak, nincs értékelési felület, és adataival nem kereskedünk: elérhetőségét kizárólag az az ügyfél kapja meg, akivel kapcsolatba lép.',
                },
                {
                  title: 'Nincs megvásárolható első hely',
                  desc: 'Nincs kiemelés, előrébb sorolás pénzért nem vehető. Az ajánlatok semleges sorrendben jelennek meg: az Ön ajánlata dönt, nem a hirdetési keret.',
                },
                {
                  title: 'Célzott megkeresések, tömeges verseny nélkül',
                  desc: 'Csak a beállításainak (szakterület, ügyfélkör, online vagy személyes munka, távolság) megfelelő, előszűrt, strukturált igényekről kap értesítést, és ajánlat előtt kérdezhet. Az ügyfél igényenként legfeljebb három ajánlattevővel léphet kapcsolatba: ha Önnel lép kapcsolatba, Ön a kiválasztott három között van.',
                },
                {
                  title: 'A kamarai szabályokhoz igazodva',
                  desc: 'Megbízásonkénti díj és sikerdíj nélkül, tárgyszerű tájékoztatással. Ügyfelet nem kell hidegen megkeresnie: az igények Önhöz jönnek, és Ön dönti el, melyikre ad ajánlatot. A portál eszköz a szakmai megjelenéshez, nem ügyszerzés.',
                },
              ].map((p) => (
                <div key={p.title} className="border-t border-gold/60 pt-5">
                  <h3 className="font-display text-xl font-semibold">{p.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#F4F5EF]/75">{p.desc}</p>
                </div>
              ))}
            </div>
            {/* Mit kap szolgáltatóként: név nélkül, csak igaz állításokkal (Gábor, 2026-12-15, szöveg: 2026-12-29). */}
            <div className="mt-14 rounded-lg border border-white/15 p-6 md:p-8">
              <h3 className="font-display text-2xl font-semibold">Mit kap szolgáltatóként?</h3>
              <ul className="mt-5 grid grid-cols-1 gap-x-10 gap-y-5 md:grid-cols-2">
                {[
                  ['Csak akkor fizet, ha ajánlatkérést kap', 'Nincs éves előfizetés egy esélyért. Havidíj csak abban a hónapban és csak arra a szakterületre jár, amelyben valódi ajánlatkérést kapott.'],
                  ['Egy kérés legfeljebb 12 szolgáltatóhoz jut el', 'Nem küldjük szét százaknak. Az ajánlata nem vész el a tömegben, és nem az nyer, aki elsőként válaszol.'],
                  ['Nincs jutalék, és pénzért sem lehet előrébb kerülni', 'A megbízásaiból nem vonunk le semmit, és a sorrendet sem lehet megvenni: csak az ajánlat tartalma számít.'],
                  ['Az ügyfél az Öné', 'Közvetlenül Önnel szerződik, és pontosan az Ön ajánlati árát látja. Mi nem teszünk rá felárat, miattunk nem lesz drágább a szolgáltatása.'],
                ].map(([t, d]) => (
                  <li key={t}>
                    <p className="font-semibold text-[#C79F57]">{t}</p>
                    <p className="mt-1 text-sm leading-relaxed text-[#F4F5EF]/75">{d}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mx-auto mt-12 flex max-w-md flex-col gap-3 sm:flex-row sm:justify-center">
              <Link href="/szolgaltato-regisztracio" className="w-full sm:w-auto">
                <Button variant="gold" size="lg" className="w-full">Szolgáltatóként csatlakozom</Button>
              </Link>
              <Link href="/bejelentkezes" className="w-full sm:w-auto">
                <Button variant="outline-light" size="lg" className="w-full">Már van fiókom</Button>
              </Link>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
