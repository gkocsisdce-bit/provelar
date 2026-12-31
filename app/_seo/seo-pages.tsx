import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { seoAlternates } from '@/lib/seo';
import { getLaunchState, onlineCats, openCatsIn } from '@/lib/launch';
import { localSentences } from '@/lib/seo-local';
import { LIVE_MIN, providerCounts } from '@/lib/seo-live';
import { articlesFor } from '@/lib/articles';
import { SEO_LOCATIONS, SEO_PROFESSIONS, countyInForm, seoLocation, seoProfession, type SeoLocation, type SeoProfession } from '@/lib/seo-pages';

// Helyi aloldalak (Gábor, 2026-12-15). Egy oldal: szakterület × helyszín; plusz szakterületenként egy áttekintő oldal.

/** Kit ellenőrzünk: a kamarai szakmáknál kamarai tagságot, a többinél tevékenységi engedélyt (Gábor, 2026-12-31). */
function verifiedLine(slug: string): string {
  if (slug === 'konyvvizsgalo') return 'Ajánlatot csak egyenként ellenőrzött, kamarai tag könyvvizsgáló adhat.';
  if (slug === 'ugyved') return 'Ajánlatot csak egyenként ellenőrzött, kamarai tag ügyvéd adhat.';
  return 'Ajánlatot csak egyenként ellenőrzött, tevékenységi engedéllyel rendelkező szolgáltató adhat.';
}

export function SeoShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

type Status = 'open' | 'online' | 'soon';

async function statusFor(prof: SeoProfession, loc: SeoLocation): Promise<Status> {
  const s = await getLaunchState();
  if (!s.gatingActive) return 'open';
  if (openCatsIn(s, loc.county).includes(prof.category)) return 'open';
  if (onlineCats(s).includes(prof.category)) return 'online';
  return 'soon';
}

const ctaHref = (prof: SeoProfession, loc: SeoLocation) =>
  `/igeny?szakterulet=${prof.slug}&megye=${encodeURIComponent(loc.county)}`;

export function locationMetadata(profSlug: string, locSlug: string): Metadata {
  const prof = seoProfession(profSlug);
  const loc = seoLocation(locSlug);
  if (!prof || !loc) return {};
  const title = `${prof.name} ${loc.inForm} – ajánlatok ellenőrzött ${prof.pluralAcc}`;
  return {
    title,
    description: `${prof.nameAcc} keres ${loc.inForm}? Írja le, mire van szüksége, és ellenőrzött ${prof.plural} küldenek Önnek ajánlatot. Díjmentes, és adatait csak az kapja meg, akit Ön kiválaszt.`,
    alternates: seoAlternates(`/${prof.slug}/${loc.slug}`),
  };
}

export async function SeoLocationPage({ profSlug, locSlug }: { profSlug: string; locSlug: string }) {
  const prof = seoProfession(profSlug);
  const loc = seoLocation(locSlug);
  if (!prof || !loc) notFound();
  const status = await statusFor(prof, loc);
  const href = ctaHref(prof, loc);
  const countyText = loc.isCountySeat ? `${loc.name} és ${loc.county} megye` : loc.county === 'Pest' ? 'Pest megye' : 'Budapest és környéke';
  const otherProfs = SEO_PROFESSIONS.filter((p) => p.slug !== prof.slug);
  const local = localSentences(prof.slug, loc.slug);
  const reading = articlesFor(prof.slug, 3);
  const live = await providerCounts(prof.category, loc.county).catch(() => ({ total: 0, local: 0 }));
  const liveText = live.total >= LIVE_MIN
    ? `${countyInForm(loc.county)} jelenleg ${live.total} ellenőrzött ${prof.name.toLowerCase()} fogad ajánlatkérést${live.local > 0 ? `, közülük ${live.local} helyben, a ${loc.county === 'Budapest' ? 'fővárosban' : 'megyében'} dolgozik` : ''}.`
    : null;

  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: prof.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <section className="section-dark">
        <div className="mx-auto max-w-[900px] px-4 py-14 text-center md:py-20">
          <p className="eyebrow mb-3">{countyText}</p>
          <h1 className="font-display text-3xl font-semibold leading-tight [hyphens:manual] sm:text-4xl md:text-5xl">
            {prof.name} {loc.inForm}
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-[#F4F5EF]/80 sm:text-lg">{prof.intro}</p>
          <div className="mx-auto mt-8 flex max-w-md flex-col items-center gap-3">
            <Link href={href} className="w-full sm:w-auto">
              <Button variant="gold" size="lg" className="w-full px-10 sm:w-auto">
                {status === 'open' ? 'Ajánlatot kérek' : status === 'online' ? 'Online ajánlatot kérek' : 'Értesítést kérek, amikor indul'}
                <ChevronRight className="ml-1" />
              </Button>
            </Link>
            <p className="text-sm text-[#F4F5EF]/70">
              {status === 'open'
                ? 'Díjmentes, semmire nem kötelez · adatait csak az kapja meg, akit Ön kiválaszt'
                : status === 'online'
                  ? `${countyInForm(loc.county)} a személyes együttműködés hamarosan indul; online együttműködéssel már most kérhet ajánlatot.`
                  : `${countyInForm(loc.county)} hamarosan indul az ajánlatkérés. Iratkozzon fel, és értesítjük.`}
            </p>
          </div>
        </div>
      </section>

      <section className="py-14 md:py-20">
        <div className="mx-auto grid max-w-[1000px] grid-cols-1 gap-10 px-4 md:grid-cols-2">
          <div>
            <h2 className="font-display text-2xl font-semibold">Miben kérhet ajánlatot?</h2>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              {prof.services.map((s) => (
                <li key={s} className="flex gap-2"><span className="text-gold-text">—</span><span>{s}</span></li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-muted-foreground">
              {loc.towns.length > 0
                ? `Nem csak ${loc.inForm}: a ${loc.county === 'Pest' ? 'megye' : `${loc.county} megye`} más településeiről is kérhet ajánlatot, például ${loc.towns.join(', ')} környékéről. Ha online együttműködést választ, az ország bármely részéről dolgozó szolgáltató ajánlatot adhat.`
                : 'A főváros minden kerületéből és az agglomerációból is kérhet ajánlatot. Ha online együttműködést választ, az ország bármely részéről dolgozó szolgáltató ajánlatot adhat.'}
            </p>
          </div>
          <div>
            <h2 className="font-display text-2xl font-semibold">Hogyan működik?</h2>
            <ol className="mt-4 space-y-3 text-sm text-muted-foreground">
              <li><strong className="text-foreground">1. Leírja az igényét</strong> egy strukturált űrlapon – a nevét és elérhetőségét a szolgáltatók nem látják.</li>
              <li><strong className="text-foreground">2. Ajánlatokat kap</strong> az igényéhez leginkább illő, ellenőrzött {prof.pluralAcc}.</li>
              <li><strong className="text-foreground">3. Ön dönt:</strong> legfeljebb három szolgáltatóval veszi fel a kapcsolatot, és közvetlenül velük állapodik meg.</li>
            </ol>
          </div>
        </div>
      </section>

      {(local.length > 0 || liveText) && (
        <section className="pb-14 md:pb-20">
          <div className="mx-auto max-w-[1000px] px-4">
            <h2 className="font-display text-2xl font-semibold">Helyi tudnivalók</h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-muted-foreground">
              {liveText && <p className="font-medium text-foreground">{liveText}</p>}
              {local.map((t) => <p key={t}>{t}</p>)}
            </div>
          </div>
        </section>
      )}

      <section className="border-t border-border bg-card py-14 md:py-20">
        <div className="mx-auto max-w-[1000px] px-4">
          <h2 className="font-display text-2xl font-semibold">Miben más a Provelar?</h2>
          <ul className="mt-5 grid grid-cols-1 gap-x-10 gap-y-5 md:grid-cols-2">
            {[
              ['Nem Önnek kell válogatnia', 'Nem kell névsorokat böngésznie, profilokat összevetnie és egyenként telefonálnia. Leírja, mire van szüksége, és mi azokhoz a szolgáltatókhoz juttatjuk el, akiknek a szakterülete, ügyfélköre és elérhetősége megfelel az igényének.'],
              ['Viszont Ön választ, nem Önt választják', 'A szolgáltatók csak az igényét látják, a nevét és az elérhetőségét nem, így senki nem hívhatja fel kéretlenül, mielőtt ajánlatot látna. A beérkezett ajánlatok közül Ön választja ki, kivel veszi fel a kapcsolatot (legfeljebb hárommal), és csak ők kapják meg az elérhetőségét.'],
              ['Önnek díjmentes', 'Az ajánlatkérés és az ajánlatok fogadása ingyenes, és semmire nem kötelezi. A portál díját a szolgáltatók fizetik.'],
              ['Csak ellenőrzött szolgáltatók', verifiedLine(prof.slug)],
              ['Senki nem veheti meg az első helyet', 'Az ajánlatok semleges sorrendben jelennek meg. Nincs kiemelés, nincs fizetett előresorolás.'],
            ].map(([t, d]) => (
              <li key={t}>
                <p className="font-semibold text-gold-text">{t}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="py-14 md:py-20">
        <div className="mx-auto max-w-[800px] px-4">
          <h2 className="font-display text-2xl font-semibold">Gyakori kérdések</h2>
          <div className="mt-5 divide-y divide-border border-y border-border">
            {[...prof.faqs, { q: 'Mibe kerül nekem az ajánlatkérés?', a: 'Semmibe. Az ajánlatkérés és az ajánlatok fogadása az ügyfél számára teljesen díjmentes, és semmire nem kötelez.' }].map((f) => (
              <details key={f.q} className="group py-4">
                <summary className="cursor-pointer list-none font-medium marker:hidden">
                  <span className="mr-2 text-gold-text group-open:hidden">+</span>
                  <span className="mr-2 hidden text-gold-text group-open:inline">–</span>
                  {f.q}
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link href={href}>
              <Button variant="gold" size="lg">
                {status === 'soon' ? 'Értesítést kérek' : 'Ajánlatot kérek'} <ChevronRight className="ml-1" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-card py-10">
        <div className="mx-auto max-w-[1000px] space-y-4 px-4 text-sm">
          <p>
            <span className="text-muted-foreground">Más szakterület {loc.inForm}: </span>
            {otherProfs.map((p, i) => (
              <span key={p.slug}>
                {i > 0 && ' · '}
                <Link href={`/${p.slug}/${loc.slug}`} className="underline-offset-4 hover:underline">{p.name}</Link>
              </span>
            ))}
          </p>
          {reading.length > 0 && (
            <p>
              <span className="text-muted-foreground">Olvasnivaló: </span>
              {reading.map((a, i) => (
                <span key={a.slug}>
                  {i > 0 && ' · '}
                  <Link href={`/cikkek/${a.slug}`} className="underline-offset-4 hover:underline">{a.title}</Link>
                </span>
              ))}
            </p>
          )}
          <p>
            <span className="text-muted-foreground">{prof.name} más helyszínen: </span>
            <Link href={`/${prof.slug}`} className="underline-offset-4 hover:underline">összes megye</Link>
          </p>
        </div>
      </section>
    </>
  );
}

export function professionMetadata(profSlug: string): Metadata {
  const prof = seoProfession(profSlug);
  if (!prof) return {};
  return {
    title: `Találja meg ${prof.possAcc} – ajánlatok ellenőrzött ${prof.pluralAcc}`,
    description: `${prof.nameAcc} keres? Írja le, mire van szüksége, és ellenőrzött ${prof.plural} küldenek Önnek ajánlatot. Díjmentes, semmire nem kötelez, és adatait csak az kapja meg, akit Ön kiválaszt.`,
    alternates: seoAlternates(`/${prof.slug}`),
  };
}

/**
 * Szakterületi nyitóoldal (Gábor, 2026-12-16): az ügyfél az első másodpercben lássa, hogy jó helyen van („Könyvelőt keres?”),
 * mit kérhet, hogyan működik, és egy gombbal induljon. Alatta a helyi oldalak és a gyakori kérdések.
 */
export async function SeoProfessionHub({ profSlug }: { profSlug: string }) {
  const prof = seoProfession(profSlug);
  if (!prof) notFound();
  const href = `/igeny?szakterulet=${prof.slug}`;
  const reading = articlesFor(prof.slug, 3);
  const faqs = [...prof.faqs, { q: 'Mibe kerül nekem az ajánlatkérés?', a: 'Semmibe. Az ajánlatkérés és az ajánlatok fogadása az ügyfél számára teljesen díjmentes, és semmire nem kötelez.' }];
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <section className="section-dark">
        <div className="mx-auto max-w-[900px] px-4 py-16 text-center md:py-24">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-mark-light-bold.svg" alt="" aria-hidden="true" className="mx-auto mb-7 h-16 w-auto md:h-20" />
          <h1 className="font-display text-4xl font-semibold leading-tight [hyphens:manual] sm:text-5xl md:text-6xl">
            Találja meg <span className="text-[#C79F57]">{prof.possAcc}</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-[#F4F5EF]/80 sm:text-lg">{prof.intro}</p>
          <div className="mx-auto mt-8 flex max-w-md flex-col items-center gap-3">
            <Link href={href} className="w-full sm:w-auto">
              <Button variant="gold" size="lg" className="w-full px-10 sm:w-auto">
                {prof.adj} ajánlatot kérek <ChevronRight className="ml-1" />
              </Button>
            </Link>
            <p className="text-sm text-[#F4F5EF]/70">Díjmentes, semmire nem kötelez · adatait csak az kapja meg, akit Ön kiválaszt</p>
          </div>
          <nav aria-label="További szakterületek" className="mt-10 flex flex-wrap items-center justify-center gap-x-2 gap-y-2 text-sm">
            <span className="mr-2 text-xs uppercase tracking-[0.14em] text-[#F4F5EF]/55">Más szakértőt keres?</span>
            {SEO_PROFESSIONS.filter((p) => p.slug !== prof.slug).map((p) => (
              <Link key={p.slug} href={`/${p.slug}`} className="rounded-full border border-[#C79F57]/50 px-3 py-1 text-[#C79F57] hover:border-[#C79F57]">
                {p.name}
              </Link>
            ))}
          </nav>
        </div>
      </section>

      <section className="py-14 md:py-20">
        <div className="mx-auto grid max-w-[1000px] grid-cols-1 gap-10 px-4 md:grid-cols-2">
          <div>
            <h2 className="font-display text-2xl font-semibold">Miben kérhet ajánlatot?</h2>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              {prof.services.map((s) => (
                <li key={s} className="flex gap-2"><span className="text-gold-text">—</span><span>{s}</span></li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-muted-foreground">
              Online és személyes együttműködésre is kérhet ajánlatot. Online együttműködésnél az ország bármely részéről dolgozó
              szolgáltató ajánlatot adhat; személyesnél a megadott távolságon belüliek.
            </p>
          </div>
          <div>
            <h2 className="font-display text-2xl font-semibold">Hogyan működik?</h2>
            <ol className="mt-4 space-y-3 text-sm text-muted-foreground">
              <li><strong className="text-foreground">1. Leírja az igényét</strong> egy strukturált űrlapon – a nevét és elérhetőségét a szolgáltatók nem látják.</li>
              <li><strong className="text-foreground">2. Ajánlatokat kap</strong> az igényéhez leginkább illő, ellenőrzött {prof.pluralAcc}.</li>
              <li><strong className="text-foreground">3. Ön dönt:</strong> legfeljebb három szolgáltatóval veszi fel a kapcsolatot, és közvetlenül velük állapodik meg.</li>
            </ol>
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-card py-14 md:py-20">
        <div className="mx-auto max-w-[1000px] px-4">
          <h2 className="font-display text-2xl font-semibold">Miben más a Provelar?</h2>
          <ul className="mt-5 grid grid-cols-1 gap-x-10 gap-y-5 md:grid-cols-2">
            {[
              ['Nem Önnek kell válogatnia', 'Nem kell névsorokat böngésznie, profilokat összevetnie és egyenként telefonálnia. Leírja, mire van szüksége, és mi azokhoz a szolgáltatókhoz juttatjuk el, akiknek a szakterülete, ügyfélköre és elérhetősége megfelel az igényének.'],
              ['Viszont Ön választ, nem Önt választják', 'A szolgáltatók csak az igényét látják, a nevét és az elérhetőségét nem, így senki nem hívhatja fel kéretlenül, mielőtt ajánlatot látna. A beérkezett ajánlatok közül Ön választja ki, kivel veszi fel a kapcsolatot (legfeljebb hárommal), és csak ők kapják meg az elérhetőségét.'],
              ['Önnek díjmentes', 'Az ajánlatkérés és az ajánlatok fogadása ingyenes, és semmire nem kötelezi. A portál díját a szolgáltatók fizetik.'],
              ['Csak ellenőrzött szolgáltatók', verifiedLine(prof.slug)],
              ['Senki nem veheti meg az első helyet', 'Az ajánlatok semleges sorrendben jelennek meg. Nincs kiemelés, nincs fizetett előresorolás.'],
            ].map(([t, d]) => (
              <li key={t}>
                <p className="font-semibold text-gold-text">{t}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="py-14 md:py-20">
        <div className="mx-auto max-w-[1000px] px-4">
          <h2 className="font-display text-2xl font-semibold">{prof.name} a lakóhelye közelében</h2>
          <ul className="mt-5 grid grid-cols-1 gap-x-8 sm:grid-cols-2 md:grid-cols-3">
            {SEO_LOCATIONS.map((l) => (
              <li key={l.slug} className="border-b border-border py-3">
                <Link href={`/${prof.slug}/${l.slug}`} className="font-medium hover:text-gold-text">
                  {prof.name} {l.inForm}
                </Link>
                <span className="block text-xs text-muted-foreground">{l.isCountySeat ? `${l.county} megye` : l.subtitle}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t border-border py-14 md:py-20">
        <div className="mx-auto max-w-[800px] px-4">
          <h2 className="font-display text-2xl font-semibold">Gyakori kérdések</h2>
          <div className="mt-5 divide-y divide-border border-y border-border">
            {faqs.map((f) => (
              <details key={f.q} className="group py-4">
                <summary className="cursor-pointer list-none font-medium marker:hidden">
                  <span className="mr-2 text-gold-text group-open:hidden">+</span>
                  <span className="mr-2 hidden text-gold-text group-open:inline">–</span>
                  {f.q}
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
          {reading.length > 0 && (
            <p className="mt-8 text-sm text-muted-foreground">
              Olvasnivaló:{' '}
              {reading.map((a, i) => (
                <span key={a.slug}>
                  {i > 0 && ' · '}
                  <Link href={`/cikkek/${a.slug}`} className="text-foreground underline-offset-4 hover:underline">{a.title}</Link>
                </span>
              ))}
            </p>
          )}
          <div className="mt-10 text-center">
            <Link href={href}>
              <Button variant="gold" size="lg">Ajánlatot kérek <ChevronRight className="ml-1" /></Button>
            </Link>
          </div>
          <p className="mt-10 text-center text-sm text-muted-foreground">
            Más szakterület:{' '}
            {SEO_PROFESSIONS.filter((p) => p.slug !== prof.slug).map((p, i) => (
              <span key={p.slug}>
                {i > 0 && ' · '}
                <Link href={`/${p.slug}`} className="text-foreground underline-offset-4 hover:underline">{p.name}</Link>
              </span>
            ))}
            {' '}· {prof.name}ként csatlakozna?{' '}
            <Link href="/szolgaltato-regisztracio" className="text-foreground underline underline-offset-4">Regisztráció szolgáltatóknak</Link>
          </p>
        </div>
      </section>
    </>
  );
}
