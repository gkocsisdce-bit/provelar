import type { MetadataRoute } from 'next';
import { getCurrentMarket, hreflangAlternates } from '@/lib/markets';
import { allSeoPaths } from '@/lib/seo-pages';
import { publishedArticles } from '@/lib/articles';

// Piaconkénti sitemap a nyilvános oldalakkal, hreflang-hivatkozásokkal a többi élő piacra.
const PUBLIC_PAGES: { path: string; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']; priority: number }[] = [
  { path: '/', changeFrequency: 'weekly', priority: 1 },
  { path: '/igeny', changeFrequency: 'monthly', priority: 0.9 },
  { path: '/szolgaltato-regisztracio', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/adatvedelem', changeFrequency: 'yearly', priority: 0.2 },
  { path: '/aszf', changeFrequency: 'yearly', priority: 0.2 },
  { path: '/impresszum', changeFrequency: 'yearly', priority: 0.1 },
  { path: '/fuggetlenseg', changeFrequency: 'yearly', priority: 0.2 },
  // Helyi aloldalak: szakterület × helyszín (Gábor, 2026-12-15)
  { path: '/szakertok', changeFrequency: 'monthly', priority: 0.6 },
  ...allSeoPaths().map((path) => ({ path, changeFrequency: 'weekly' as const, priority: path.split('/').length > 2 ? 0.6 : 0.5 })),
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const market = await getCurrentMarket();
  // Cikkek: csak a validáltak (Gábor, 2026-12-15).
  const articles = publishedArticles();
  const pages = [
    ...PUBLIC_PAGES,
    ...(articles.length ? [{ path: '/cikkek', changeFrequency: 'weekly' as const, priority: 0.5 }] : []),
    ...articles.map((a) => ({ path: `/cikkek/${a.slug}`, changeFrequency: 'monthly' as const, priority: 0.5 })),
  ];
  return pages.map((p) => ({
    url: `${market.url}${p.path}`,
    lastModified: new Date(),
    changeFrequency: p.changeFrequency,
    priority: p.priority,
    alternates: { languages: hreflangAlternates(p.path) },
  }));
}
