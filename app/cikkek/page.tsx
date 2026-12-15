import Link from 'next/link';
import { SeoShell } from '@/app/_seo/seo-pages';
import { seoAlternates } from '@/lib/seo';
import { SEO_PROFESSIONS } from '@/lib/seo-pages';
import { visibleArticles } from '@/lib/articles';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Szakmai cikkek – adózás, könyvelés, könyvvizsgálat, jog',
  description: 'Érthető válaszok adózási, könyvelési, könyvvizsgálati és jogi kérdésekre, és hogy mikor érdemes szakembert bevonni.',
  alternates: seoAlternates('/cikkek'),
};

// Cikkek listája szakterületenként, a nyitókép sorrendjében.
export default function Page() {
  const all = visibleArticles();
  return (
    <SeoShell>
      <section className="section-dark">
        <div className="mx-auto max-w-[900px] px-4 py-14 text-center md:py-16">
          <h1 className="font-display text-3xl font-semibold leading-tight sm:text-4xl">Szakmai cikkek</h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-[#F4F5EF]/80">
            Érthető válaszok adózási, könyvelési, könyvvizsgálati és jogi kérdésekre, és hogy mikor érdemes szakembert bevonni.
          </p>
        </div>
      </section>
      <section className="py-12 md:py-16">
        <div className="mx-auto max-w-[1000px] space-y-12 px-4">
          {all.length === 0 && <p className="text-center text-muted-foreground">Hamarosan.</p>}
          {SEO_PROFESSIONS.map((p) => {
            const list = all.filter((a) => a.profession === p.slug);
            if (!list.length) return null;
            return (
              <div key={p.slug}>
                <h2 className="font-display text-2xl font-semibold">{p.name}</h2>
                <ul className="mt-4 divide-y divide-border border-y border-border">
                  {list.map((a) => (
                    <li key={a.slug} className="py-4">
                      <Link href={`/cikkek/${a.slug}`} className="font-medium hover:text-gold-text">
                        {a.title}
                        {a.status === 'tervezet' && <span className="ml-2 rounded bg-amber-500/15 px-1.5 py-0.5 text-xs text-amber-700">tervezet</span>}
                      </Link>
                      {a.description && <p className="mt-1 text-sm text-muted-foreground">{a.description}</p>}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>
    </SeoShell>
  );
}
