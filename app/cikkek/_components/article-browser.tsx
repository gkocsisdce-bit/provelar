'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';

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

function Cards({ list }: { list: ArticleCard[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
  );
}

/** A felső kis gombsor: Összes (a csempék) és a négy témakör, darabszámmal. */
function Chips({ areas, area, count, total, search }: { areas: ArticleArea[]; area: string | null; count: (s: string) => number; total: number; search: ReactNode }) {
  const chip = (active: boolean) =>
    `rounded-full border px-4 py-1.5 text-sm transition-colors ${
      active ? 'border-[#152324] bg-[#152324] text-white' : 'border-border bg-white hover:border-[#152324]/40'
    }`;
  return (
    <div className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
      <div className="flex flex-wrap gap-2">
        <Link href="/cikkek" className={chip(area === null)}>
          Összes <span className="opacity-60">{total}</span>
        </Link>
        {areas.map((ar) =>
          count(ar.slug) ? (
            <Link key={ar.slug} href={`/cikkek?temakor=${ar.slug}`} className={chip(area === ar.slug)}>
              {ar.label} <span className="opacity-60">{count(ar.slug)}</span>
            </Link>
          ) : null,
        )}
      </div>
      {search}
    </div>
  );
}

/**
 * A cikklista (Gábor, 2026-12-18): nyitáskor a kis témakör-gombsor és alatta a négy világos csempe (név + darabszám) látszik, cikk nem, így görgetés nélkül
 * kiderül, mi van. Csempére kattintva (/cikkek?temakor=…) az adott témakör cikkei jönnek, és bárhol jár az olvasó,
 * egy lebegő gombbal visszaléphet a csempékhez. A keresés mindig az összes cikkben keres.
 */
export function ArticleBrowser({ articles, areas, area }: { articles: ArticleCard[]; areas: ArticleArea[]; area: string | null }) {
  const [q, setQ] = useState('');
  const query = norm(q.trim());
  const count = (slug: string) => articles.filter((a) => a.profession === slug).length;
  const current = areas.find((a) => a.slug === area) ?? null;

  const search = (
    <input
      type="search"
      value={q}
      onChange={(e) => setQ(e.target.value)}
      placeholder="Keresés az összes cikkben…"
      aria-label="Keresés az összes cikkben"
      className="w-full rounded-full border border-border bg-white px-4 py-2 text-sm outline-none focus:border-[#152324]/50 md:w-64"
    />
  );

  const chipRow = <Chips areas={areas} area={query ? null : area} count={count} total={articles.length} search={search} />;

  // Keresés közben a találatok jönnek, témakörtől függetlenül.
  if (query) {
    const hits = articles.filter((a) => norm(`${a.title} ${a.description}`).includes(query));
    return (
      <div className="pt-8">
        {chipRow}
        <p className="mt-6 text-sm text-muted-foreground">{hits.length} találat</p>
        <div className="mt-4">{hits.length ? <Cards list={hits} /> : <p className="py-12 text-center text-muted-foreground">Nincs a keresésnek megfelelő cikk.</p>}</div>
      </div>
    );
  }

  if (!current) {
    return (
      <div className="pt-8">
        {chipRow}
        <ul className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {areas.map((ar) => {
            const n = count(ar.slug);
            if (!n) return null;
            return (
              <li key={ar.slug}>
                <Link
                  href={`/cikkek?temakor=${ar.slug}`}
                  className="group flex aspect-[4/3] flex-col items-center justify-center gap-4 rounded-xl border border-border bg-white p-4 text-center transition hover:-translate-y-1 hover:border-[#C79F57] hover:shadow-lg"
                >
                  <span className="font-display text-xl font-semibold group-hover:text-gold-text sm:text-2xl">{ar.label}</span>
                  <span className="text-lg italic text-muted-foreground">{n} cikk</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  const list = articles.filter((a) => a.profession === current.slug);
  return (
    <div className="pt-8">
      {chipRow}
      <h2 className="mt-8 font-display text-3xl font-semibold">
        {current.label} <span className="text-lg font-normal text-muted-foreground">{list.length} cikk</span>
      </h2>
      <div className="mt-6">
        <Cards list={list} />
      </div>
      <Link
        href="/cikkek"
        className="fixed bottom-5 right-5 z-40 rounded-full bg-[#152324] px-5 py-3 text-sm font-medium text-[#F4F5EF] shadow-lg transition hover:bg-[#1f3334]"
      >
        ← Témakörök
      </Link>
    </div>
  );
}
