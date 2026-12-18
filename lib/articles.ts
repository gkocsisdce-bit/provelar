import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { cache } from 'react';

// Szakmai cikkek (Gábor, 2026-12-15). Forrás: content/cikkek/*.md, fejléc: title, description, szakterulet, statusz, frissitve.
// statusz: „tervezet” (csak a tesztkörnyezetben látszik, validálásra) vagy „validalt” (élesben is megjelenik).
// Szerző mindig: Provelar szerkesztőség. Tagok által írt cikknél a fejlécben szerzo: „Név” felülírja.

export type ArticleStatus = 'tervezet' | 'validalt';
export type Article = {
  slug: string;
  title: string;
  description: string;
  profession: string; // a helyi aloldalak szakterület-slugja: konyvelo, adotanacsado, konyvvizsgalo, ugyved
  status: ArticleStatus;
  updated: string; // ÉÉÉÉ-HH-NN
  author: string | null;
  body: string;
  minutes: number;
};

import { publicPagesOn } from '@/lib/public-pages';

const DIR = path.join(process.cwd(), 'content', 'cikkek');

/**
 * A tervezetek a tesztkörnyezetben, fejlesztéskor, és az élesen addig látszanak, amíg a nyilvános oldalak ki vannak
 * kapcsolva, vagyis az egész oldal jelszóval védett (Gábor, 2026-12-17). A nyilvános mód bekapcsolásakor maguktól eltűnnek,
 * és csak a validált cikkek maradnak; a sitemapbe és a keresőkbe tervezet soha nem kerül.
 */
export function showDrafts(): boolean {
  return process.env.APP_ENV === 'staging' || process.env.NODE_ENV !== 'production' || !publicPagesOn();
}

function parse(file: string): Article | null {
  const raw = fs.readFileSync(path.join(DIR, file), 'utf8');
  let parsed: matter.GrayMatterFile<string>;
  try {
    parsed = matter(raw);
  } catch (e) {
    // Egy hibás fejlécű cikk ne vigye magával a többit.
    console.error(`[cikkek] hibás fejléc: ${file}`, e);
    return null;
  }
  const { data, content } = parsed;
  if (!data.title || !data.szakterulet) return null;
  const words = content.split(/\s+/).filter(Boolean).length;
  const updated = data.frissitve instanceof Date ? data.frissitve.toISOString().slice(0, 10) : String(data.frissitve ?? '');
  return {
    slug: file.replace(/\.md$/, ''),
    title: String(data.title),
    description: String(data.description ?? ''),
    profession: String(data.szakterulet),
    status: data.statusz === 'validalt' ? 'validalt' : 'tervezet',
    updated,
    author: data.szerzo ? String(data.szerzo) : null,
    body: content.trim(),
    minutes: Math.max(2, Math.ceil(words / 180)),
  };
}

const loadAll = cache((): Article[] => {
  if (!fs.existsSync(DIR)) return [];
  return fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith('.md') && !f.startsWith('_'))
    .map(parse)
    .filter((a): a is Article => a !== null)
    .sort((a, b) => b.updated.localeCompare(a.updated) || a.title.localeCompare(b.title, 'hu'));
});

/** A látható cikkek: élesben csak a validáltak. */
export function visibleArticles(): Article[] {
  const all = loadAll();
  return showDrafts() ? all : all.filter((a) => a.status === 'validalt');
}

/** A sitemapbe és a keresőkbe csak validált cikk kerül. */
export function publishedArticles(): Article[] {
  return loadAll().filter((a) => a.status === 'validalt');
}

export function articleBySlug(slug: string): Article | null {
  return visibleArticles().find((a) => a.slug === slug) ?? null;
}

export function articlesFor(profession: string, limit = 3, exceptSlug?: string): Article[] {
  return visibleArticles().filter((a) => a.profession === profession && a.slug !== exceptSlug).slice(0, limit);
}

export const AUTHOR_DEFAULT = 'Provelar szerkesztőség';

/** A cikkek témakörének neve a listaoldalon (Gábor, 2026-12-18): a tevékenység, nem a szakember neve. */
export const ARTICLE_AREA_LABEL: Record<string, string> = {
  konyvvizsgalo: 'Könyvvizsgálat',
  adotanacsado: 'Adózás',
  ugyved: 'Jogi ügyek',
  konyvelo: 'Könyvelés',
};

/** A témakörök sorrendje a cikkek oldalán (Gábor, 2026-12-18). */
export const ARTICLE_AREA_ORDER = ['adotanacsado', 'konyvvizsgalo', 'ugyved', 'konyvelo'];
