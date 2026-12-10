'use client';

import Link from 'next/link';
import { ChevronRight, ShieldCheck, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FadeIn } from '@/components/ui/animate';

// Nyitóoldal – visszafogott, „privátbanki” arculat: petrol, törtfehér, arany; serif címek,
// vékony vonalak, kevés lekerekítés, ikonok és illusztrációk nélkül.
//
// VISSZAÁLLÍTÁS: ha a „Szakértő vagyok” rész újra a nyitóképben legyen (két egyenrangú oszlop),
// állítsd a PROVIDER_IN_HERO értékét true-ra. Ekkor a lenti külön szakértői szekció eltűnik.
const PROVIDER_IN_HERO = false;

// A sorrend szándékos: a könyvelés ugyanazon a szigorú mércén, a többi szakterület mellett áll.
const AREAS = [
  { title: 'Könyvvizsgálók', desc: 'Kötelező és önkéntes könyvvizsgálat, pénzügyi átvilágítás, apportértékelés.' },
  { title: 'Adózási szakértők', desc: 'Adótervezés, NAV előtti képviselet, szakértői állásfoglalások, tranzakciók adózása.' },
  { title: 'Ügyvédek', desc: 'Cégalapítás, szerződések, ingatlanjog, munkajog, peres és nemperes képviselet.' },
  { title: 'Könyvelők', desc: 'Egyszeres és kettős könyvvitel, bérszámfejtés, bevallások, beszámolókészítés.' },
];

const STEPS = [
  {
    n: '01',
    title: 'Írja le az igényét',
    desc: 'Strukturált űrlapon adja meg, miben kér ajánlatot. A szakemberek pontosan látják, mire válaszolnak – az Ön nevét és elérhetőségét viszont nem.',
  },
  {
    n: '02',
    title: 'Ajánlatokat kap ellenőrzött szakemberektől',
    desc: 'Csak tevékenységi engedéllyel rendelkező, ellenőrzött szakemberek adhatnak ajánlatot. Az ajánlat előtt kérdezhetnek is Öntől, névtelenül.',
  },
  {
    n: '03',
    title: 'Szűkebb kört választ, majd dönt',
    desc: 'Legfeljebb három ajánlattevővel veszi fel a kapcsolatot, egyeztet velük, és Ön dönti el, kit bíz meg.',
  },
];

const TRUST = [
  {
    title: 'Ellenőrzött szakemberek',
    desc: 'Minden szolgáltatót egyenként ellenőrzünk: tevékenységi engedély, nyilvántartási szám és felelős személy alapján, mielőtt ajánlatot adhatna.',
  },
  {
    title: 'Az Ön adatai védettek',
    desc: 'Nincs nyilvános adatlap. Elérhetőségét csak az a legfeljebb három szakember kapja meg, akivel Ön maga lép kapcsolatba.',
  },
  {
    title: 'Átlátható döntés',
    desc: 'Az ajánlatokat egy helyen, egyértelmű díjakkal hasonlíthatja össze – semleges sorrendben, nem az érkezés szerint.',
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
        <div className="relative mx-auto max-w-[1200px] px-4 py-16 text-center sm:py-20 md:py-28">
          <FadeIn>
            <h1 className="font-display text-4xl font-semibold leading-tight sm:text-5xl md:text-6xl">
              Találja meg a legjobb szakértőt
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base text-[#F4F5EF]/80 sm:text-lg">
              Könyvvizsgálók, adózási szakértők, ügyvédek és könyvelők – egy helyen, ellenőrzött minőségben.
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
              <Link href="/igeny" className="w-full sm:w-auto">
                <Button variant="gold" size="lg" className="w-full px-10 sm:w-auto">
                  Ajánlatot kérek <ChevronRight className="ml-1" />
                </Button>
              </Link>
              <p className="text-sm text-[#F4F5EF]/65">
                Ingyenes az ajánlatkérőknek · névtelen, amíg Ön nem dönt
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
                href="/igeny"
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
      <section className="border-y border-border bg-card py-16 md:py-24">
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
            intro="Az ajánlatkérő ellenőrzött szakembereket lát, a szakemberek pedig strukturált igényt – a kapcsolatfelvételig mindkét fél névtelen."
          />
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-lg border bg-card p-5 sm:p-6">
              <p className="eyebrow mb-4">Minta · amit az ajánlatkérő lát</p>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-display text-lg font-semibold">Ajánlattevő 7F3K</p>
                <p className="text-sm"><strong>450 000 Ft</strong> <span className="text-muted-foreground">nettó, egyszeri</span></p>
              </div>
              <dl className="mt-4 space-y-2 border-t pt-4 text-sm">
                <div className="flex gap-2"><dt className="flex items-center gap-1.5 text-muted-foreground"><ShieldCheck className="h-4 w-4 text-gold-text" /> Ellenőrzött szakember</dt></div>
                <div className="flex flex-wrap gap-x-2"><dt className="text-muted-foreground">Engedély:</dt><dd>adótanácsadó, nyilvántartásban szerepel</dd></div>
                <div className="flex flex-wrap gap-x-2"><dt className="text-muted-foreground">Felelős személy:</dt><dd>ellenőrizve</dd></div>
                <div className="flex items-center gap-1.5 text-muted-foreground"><MapPin className="h-4 w-4" /> Budapest</div>
              </dl>
              <p className="mt-4 border-t pt-4 text-xs text-muted-foreground">
                Név és elérhetőség a kapcsolatfelvétel után. Igényenként legfeljebb három kapcsolatfelvétel.
              </p>
            </div>
            <div className="rounded-lg border bg-card p-5 sm:p-6">
              <p className="eyebrow mb-4">Minta · amit a szakember lát</p>
              <p className="font-display text-lg font-semibold">Adózási szakértő · vállalkozás</p>
              <dl className="mt-4 grid grid-cols-1 gap-x-4 gap-y-2 border-t pt-4 text-sm min-[400px]:grid-cols-2">
                <div><dt className="text-muted-foreground">Cégforma</dt><dd>Kft., működő</dd></div>
                <div><dt className="text-muted-foreground">Megbízás</dt><dd>eseti, projektdíj</dd></div>
                <div><dt className="text-muted-foreground">Érintett terület</dt><dd>ingatlan apportja</dd></div>
                <div><dt className="text-muted-foreground">Együttműködés</dt><dd>online</dd></div>
                <div><dt className="text-muted-foreground">NAV-eljárás</dt><dd>nincs folyamatban</dd></div>
                <div><dt className="text-muted-foreground">Ajánlattétel</dt><dd>7 napig, 16:00-ig</dd></div>
              </dl>
              <p className="mt-4 border-t pt-4 text-xs text-muted-foreground">
                Az ügyfél neve és elérhetősége csak akkor látszik, ha az ügyfél kapcsolatba lép a szakemberrel.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Bizalom */}
      <section className="border-t border-border bg-card py-16 md:py-24">
        <div className="mx-auto max-w-[1100px] px-4">
          <SectionTitle title="Miért megbízható?" />
          <div className="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
            {TRUST.map((t) => (
              <div key={t.title} className="border-t border-border pt-5">
                <h3 className="font-display text-xl font-semibold">{t.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t.desc}</p>
              </div>
            ))}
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
              intro="Komoly megbízások, ellenőrzött szakmai közegben. Ide csak tevékenységi engedéllyel rendelkező szakemberek és szolgáltatók kerülhetnek be."
            />
            <div className="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
              {[
                {
                  title: 'Strukturált igények',
                  desc: 'Nem egy félmondatot kap, hanem részletes igényt: cégforma, megbízás jellege, érintett terület, határidő. Ha valami hiányzik, az ajánlat előtt kérdezhet.',
                },
                {
                  title: 'Szűkebb kör, valódi esély',
                  desc: 'Az ügyfél igényenként legfeljebb három ajánlattevővel léphet kapcsolatba. Ha Önnel lép kapcsolatba, Ön a legjobb három között van.',
                },
                {
                  title: 'Egyenrangú szakmai közeg',
                  desc: 'Könyvvizsgálók, adószakértők, ügyvédek és könyvelők – mindenki ugyanazon az ellenőrzésen megy át, mielőtt ajánlatot adhatna.',
                },
              ].map((p) => (
                <div key={p.title} className="border-t border-white/15 pt-5">
                  <h3 className="font-display text-xl font-semibold">{p.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#F4F5EF]/75">{p.desc}</p>
                </div>
              ))}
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
