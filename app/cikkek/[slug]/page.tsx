import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SeoShell } from '@/app/_seo/seo-pages';
import { MarkdownLite } from '@/components/markdown-lite';
import { seoAlternates } from '@/lib/seo';
import { seoProfession } from '@/lib/seo-pages';
import { ARTICLE_AREA_LABEL, AUTHOR_DEFAULT, articleBySlug, articlesFor } from '@/lib/articles';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const a = articleBySlug(slug);
  if (!a) return {};
  return {
    title: a.title,
    description: a.description,
    alternates: seoAlternates(`/cikkek/${a.slug}`),
    ...(a.status === 'tervezet' ? { robots: { index: false, follow: false } } : {}),
  };
}

const huDate = (d: string) => (d ? d.replace(/-/g, '. ') + '.' : '');

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const a = articleBySlug(slug);
  if (!a) notFound();
  const prof = seoProfession(a.profession);
  const author = a.author ?? AUTHOR_DEFAULT;
  const related = articlesFor(a.profession, 3, a.slug);
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: a.title,
    description: a.description,
    dateModified: a.updated,
    author: a.author ? { '@type': 'Person', name: a.author } : { '@type': 'Organization', name: AUTHOR_DEFAULT },
    publisher: { '@type': 'Organization', name: 'Provelar' },
  };

  return (
    <SeoShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      {a.status === 'tervezet' && (
        <div className="bg-amber-500/15 px-4 py-2 text-center text-sm text-amber-800">
          Tervezet – validálásra vár. Élesben csak a validálás után jelenik meg.
        </div>
      )}
      <Link
        href="/cikkek"
        className="fixed bottom-5 right-5 z-40 rounded-full bg-[#152324] px-5 py-3 text-sm font-medium text-[#F4F5EF] shadow-lg transition hover:bg-[#1f3334]"
      >
        ← Témakörök
      </Link>
      <article className="mx-auto max-w-[760px] px-4 py-12 md:py-16">
        <p className="text-sm text-muted-foreground">
          <Link href="/cikkek" className="hover:text-gold-text">Cikkek</Link>
          {ARTICLE_AREA_LABEL[a.profession] && <> · <Link href={`/cikkek?temakor=${a.profession}`} className="hover:text-gold-text">{ARTICLE_AREA_LABEL[a.profession]}</Link></>}
        </p>
        <h1 className="mt-3 font-display text-3xl font-semibold leading-tight [hyphens:manual] sm:text-4xl">{a.title}</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          {author}{a.updated && <> · Frissítve: {huDate(a.updated)}</>} · Olvasási idő: {a.minutes} perc
        </p>
        <div className="mt-8">
          <MarkdownLite source={a.body} />
        </div>

        {prof && (
          <div className="mt-12 rounded-lg border border-gold/40 bg-card p-6 text-center">
            <p className="font-display text-xl font-semibold">{prof.nameAcc} keres?</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              Adja meg a részleteket, és a kéréséhez leginkább illő, ellenőrzött {prof.plural} elküldik személyre szabott ajánlatukat. Díjmentes, és semmire nem kötelez.
            </p>
            <Link href={`/igeny?szakterulet=${prof.slug}`} className="mt-5 inline-block">
              <Button variant="gold" size="lg">Ajánlatot kérek <ChevronRight className="ml-1" /></Button>
            </Link>
          </div>
        )}

        <p className="mt-10 text-xs leading-relaxed text-muted-foreground">
          A cikk általános tájékoztatás, nem helyettesíti az Ön egyedi helyzetére szabott szakmai tanácsadást. A jogszabályok változhatnak; a cikket a frissítés dátumán érvényes szabályok szerint írtuk.
        </p>

        {related.length > 0 && (
          <div className="mt-12 border-t border-border pt-8">
            <h2 className="font-display text-xl font-semibold">Kapcsolódó cikkek</h2>
            <ul className="mt-3 space-y-2">
              {related.map((r) => (
                <li key={r.slug}><Link href={`/cikkek/${r.slug}`} className="hover:text-gold-text">{r.title}</Link></li>
              ))}
            </ul>
          </div>
        )}
      </article>
    </SeoShell>
  );
}
