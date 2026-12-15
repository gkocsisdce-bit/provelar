// „Megtalál a Provelaron” jelvény a szakemberek saját honlapjára (Gábor, 2026-12-15).
// A jelvény a szakember szakterületének helyi oldalára mutat (pl. /konyvelo/szeged), így a link a
// keresőknek is a releváns oldalt erősíti. Tiszta függvények, adatbázis nélkül (tesztelhető).
import { SEO_LOCATIONS, SEO_PROFESSIONS } from '@/lib/seo-pages';

export type BadgeVariant = 'vilagos' | 'sotet';
export type BadgeTarget = { label: string; url: string };

export const BADGE_ALT = 'Megtalál a Provelaron';

/** A jelvény lehetséges céloldalai: szakterületenként a székhely megyéjének helyi oldala (ha nincs megye, a szakterület oldala). */
export function badgeTargets(categories: string[], county: string | null, base: string): BadgeTarget[] {
  const root = base.replace(/\/$/, '');
  const loc = county ? SEO_LOCATIONS.find((l) => l.county === county) : undefined;
  const out: BadgeTarget[] = [];
  for (const p of SEO_PROFESSIONS) {
    if (!categories.includes(p.category)) continue;
    out.push(loc
      ? { label: `${p.name} – ${loc.name}`, url: `${root}/${p.slug}/${loc.slug}` }
      : { label: p.name, url: `${root}/${p.slug}` });
  }
  if (!out.length) out.push({ label: 'Provelar kezdőlap', url: `${root}/` });
  return out;
}

function attr(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** A honlapra bemásolható HTML-kód. */
export function badgeHtml(targetUrl: string, variant: BadgeVariant, base: string): string {
  const img = `${base.replace(/\/$/, '')}/jelveny-${variant}.svg`;
  return `<a href="${attr(targetUrl)}" target="_blank" rel="noopener" title="${BADGE_ALT}">`
    + `<img src="${attr(img)}" alt="${BADGE_ALT}" width="184" height="48" style="border:0"></a>`;
}
