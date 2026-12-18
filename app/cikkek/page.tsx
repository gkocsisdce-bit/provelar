import Link from 'next/link';
import { SeoShell } from '@/app/_seo/seo-pages';
import { seoAlternates } from '@/lib/seo';
import { SEO_PROFESSIONS } from '@/lib/seo-pages';
import { ARTICLE_AREA_LABEL, visibleArticles } from '@/lib/articles';
import { ArticleBrowser } from './_components/article-browser';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Szakmai cikkek – adózás, könyvelés, könyvvizsgálat, jog',
  description: 'Érthető válaszok adózási, könyvelési, könyvvizsgálati és jogi kérdésekre, és hogy mikor érdemes szakembert bevonni.',
  alternates: seoAlternates('/cikkek'),
};

// Cikkek témakörönként (Könyvvizsgálat, Adózás, Jogi ügyek, Könyvelés), szűrővel, kereséssel, kártyákon.
export default async function Page({ searchParams }: { searchParams: Promise<{ temakor?: string }> }) {
  const { temakor } = await searchParams;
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
      <section className="pb-16">
        <div className="mx-auto max-w-[1100px] px-4">
          {all.length === 0 ? (
            <p className="py-12 text-center text-muted-foreground">Hamarosan.</p>
          ) : (
            <ArticleBrowser
              key={temakor ?? 'osszes'}
              area={temakor && ARTICLE_AREA_LABEL[temakor] ? temakor : null}
              areas={SEO_PROFESSIONS.map((p) => ({ slug: p.slug, label: ARTICLE_AREA_LABEL[p.slug] ?? p.name }))}
              articles={all.map((a) => ({
                slug: a.slug,
                title: a.title,
                description: a.description,
                profession: a.profession,
                minutes: a.minutes,
                draft: a.status === 'tervezet',
              }))}
            />
          )}
        </div>
      </section>
    </SeoShell>
  );
}
