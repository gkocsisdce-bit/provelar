'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

export type ArticleCard = {
  slug: string;
  title: string;
  description: string;
  profession: string;
  minutes: number;
  draft: boolean;
};
export type ArticleArea = { slug: string; label: string };

// Kis- és nagybetű, ékezet nélküli összevetés a kereséshez.
const norm = (s: string) => s.toLocaleLowerCase('hu').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** A cikklista: témakör-szűrő, keresés és kártyarács témakörönként. */
export function ArticleBrowser({ articles, areas }: { articles: ArticleCard[]; areas: ArticleArea[] }) {
  const [area, setArea] = useState<string | null>(null);
  const [q, setQ] = useState('');

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const a of articles) c[a.profession] = (c[a.profession] ?? 0) + 1;
    return c;
  }, [articles]);

  const query = norm(q.trim());
  const matches = articles.filter(
    (a) => (!area || a.profession === area) && (!query || norm(`${a.title} ${a.description}`).includes(query)),
  );
  const shownAreas = areas.filter((ar) => (!area || ar.slug === area) && counts[ar.slug]);

  const chip = (active: boolean) =>
    `rounded-full border px-4 py-1.5 text-sm transition-colors ${
      active ? 'border-[#152324] bg-[#152324] text-white' : 'border-border bg-white hover:border-[#152324]/40'
    }`;

  return (
    <div>
      <div className="z-10 -mx-4 md:sticky md:top-16 border-b border-border bg-background/95 px-4 py-4 backdrop-blur">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2">
            <button type="button" className={chip(area === null)} onClick={() => setArea(null)}>
              Összes <span className="opacity-60">{articles.length}</span>
            </button>
            {areas.map((ar) =>
              counts[ar.slug] ? (
                <button key={ar.slug} type="button" className={chip(area === ar.slug)} onClick={() => setArea(ar.slug)}>
                  {ar.label} <span className="opacity-60">{counts[ar.slug]}</span>
                </button>
              ) : null,
            )}
          </div>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Keresés a cikkekben…"
            aria-label="Keresés a cikkekben"
            className="w-full rounded-full border border-border bg-white px-4 py-2 text-sm outline-none focus:border-[#152324]/50 md:w-64"
          />
        </div>
      </div>

      {matches.length === 0 && <p className="py-12 text-center text-muted-foreground">Nincs a keresésnek megfelelő cikk.</p>}

      <div className="space-y-14 pt-10">
        {shownAreas.map((ar) => {
          const list = matches.filter((a) => a.profession === ar.slug);
          if (!list.length) return null;
          return (
            <section key={ar.slug} id={ar.slug} className="scroll-mt-40">
              <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
                <h2 className="font-display text-2xl font-semibold">{ar.label}</h2>
                <span className="text-sm text-muted-foreground">{list.length} cikk</span>
              </div>
              <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((a) => (
                  <li key={a.slug}>
                    <Link
                      href={`/cikkek/${a.slug}`}
                      className="group flex h-full flex-col rounded-xl border border-border bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#C79F57] hover:shadow-md"
                    >
                      <span className="font-medium leading-snug group-hover:text-gold-text">{a.title}</span>
                      {a.description && <span className="mt-2 line-clamp-3 text-sm text-muted-foreground">{a.description}</span>}
                      <span className="mt-auto flex items-center gap-2 pt-4 text-xs text-muted-foreground">
                        {a.minutes} perc olvasás
                        {a.draft && <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-700">tervezet</span>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
