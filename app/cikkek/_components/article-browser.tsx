'use client';

import Link from 'next/link';
import { useState } from 'react';

export type ArticleCard = {
  slug: string;
  title: string;
  description: string;
  profession: string;
  minutes: number;
  draft: boolean;
};
export type ArticleArea = { slug: string; label: string };

// A csempéken a témakör rövid leírása.
const AREA_BLURB: Record<string, string> = {
  konyvvizsgalo: 'Kötelező és önkéntes könyvvizsgálat, díjak, vélemények',
  adotanacsado: 'Áfa, társasági adó, szja, kedvezmények, NAV-ügyek',
  ugyved: 'Cégügyek, ingatlan, család, munkajog, öröklés',
  konyvelo: 'Vállalkozásindítás, bevallások, könyvelőválasztás',
};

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

/**
 * A cikklista (Gábor, 2026-12-18): nyitáskor csak a négy témakör-csempe látszik a cikkek számával, így görgetés nélkül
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
      className="w-full rounded-full border border-border bg-white px-5 py-2.5 text-sm outline-none focus:border-[#152324]/50 sm:w-80"
    />
  );

  // Keresés közben a találatok jönnek, témakörtől függetlenül.
  if (query) {
    const hits = articles.filter((a) => norm(`${a.title} ${a.description}`).includes(query));
    return (
      <div className="pt-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">{hits.length} találat</p>
          {search}
        </div>
        <div className="mt-6">{hits.length ? <Cards list={hits} /> : <p className="py-12 text-center text-muted-foreground">Nincs a keresésnek megfelelő cikk.</p>}</div>
      </div>
    );
  }

  if (!current) {
    return (
      <div className="pt-10">
        <div className="flex justify-center">{search}</div>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {areas.map((ar) => {
            const n = count(ar.slug);
            if (!n) return null;
            return (
              <li key={ar.slug}>
                <Link
                  href={`/cikkek?temakor=${ar.slug}`}
                  className="group flex h-full flex-col rounded-2xl border border-border bg-white p-6 transition hover:-translate-y-1 hover:border-[#C79F57] hover:shadow-lg md:p-7"
                >
                  <span className="font-display text-2xl font-semibold group-hover:text-gold-text">{ar.label}</span>
                  <span className="mt-2 text-sm text-muted-foreground">{AREA_BLURB[ar.slug]}</span>
                  <span className="mt-auto flex items-baseline justify-between pt-8">
                    <span>
                      <span className="font-display text-4xl font-semibold text-[#152324]">{n}</span>
                      <span className="ml-1.5 text-sm text-muted-foreground">cikk</span>
                    </span>
                    <span aria-hidden="true" className="text-xl text-gold-text transition group-hover:translate-x-1">→</span>
                  </span>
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link href="/cikkek" className="text-sm font-medium text-gold-text hover:underline">← Vissza a témakörökhöz</Link>
          <h2 className="mt-2 font-display text-3xl font-semibold">
            {current.label} <span className="text-lg font-normal text-muted-foreground">{list.length} cikk</span>
          </h2>
        </div>
        {search}
      </div>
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
