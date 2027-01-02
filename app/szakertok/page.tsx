import Link from 'next/link';
import { SEO_LOCATIONS, SEO_PROFESSIONS } from '@/lib/seo-pages';
import { SeoShell } from '@/app/_seo/seo-pages';
import { seoAlternates } from '@/lib/seo';

export const metadata = {
  title: 'Szakértők megyénként – könyvelő, adótanácsadó, könyvvizsgáló, ügyvéd',
  description: 'Könyvelő, adótanácsadó, könyvvizsgáló és ügyvéd Budapesten, Pest megyében és minden megyeszékhelyen. Kérjen díjmentesen ajánlatot ellenőrzött szolgáltatóktól.',
  alternates: seoAlternates('/szakertok'),
};

// Áttekintő oldal: mind a négy szakterület, minden helyszínnel (belső linkek a helyi aloldalakra).
export default function Page() {
  return (
    <SeoShell>
      <section className="section-dark">
        <div className="mx-auto max-w-[900px] px-4 py-14 text-center md:py-16">
          <h1 className="font-display text-3xl font-semibold leading-tight [hyphens:manual] sm:text-4xl">Szakértők megyénként</h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-[#F4F5EF]/80">
            Válassza ki a szakterületet és a helyszínt, és kérjen díjmentesen ajánlatot ellenőrzött szolgáltatóktól.
          </p>
        </div>
      </section>
      <section className="py-12 md:py-16">
        <div className="mx-auto grid max-w-[1100px] grid-cols-1 gap-10 px-4 sm:grid-cols-2 lg:grid-cols-4">
          {SEO_PROFESSIONS.map((p) => (
            <div key={p.slug}>
              <h2 className="font-display text-xl font-semibold">
                <Link href={`/${p.slug}`} className="hover:text-gold-text">{p.name}</Link>
              </h2>
              <ul className="mt-2 text-sm">
                {SEO_LOCATIONS.map((l) => (
                  <li key={l.slug}>
                    <Link href={`/${p.slug}/${l.slug}`} className="inline-block py-1.5 text-muted-foreground hover:text-foreground">{p.name} {l.inForm}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </SeoShell>
  );
}
