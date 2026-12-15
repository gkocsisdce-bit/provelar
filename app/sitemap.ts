import type { MetadataRoute } from 'next';
import { getCurrentMarket, hreflangAlternates } from '@/lib/markets';
import { allSeoPaths } from '@/lib/seo-pages';

// Piaconkénti sitemap a nyilvános oldalakkal, hreflang-hivatkozásokkal a többi élő piacra.
const PUBLIC_PAGES: { path: string; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']; priority: number }[] = [
  { path: '/', changeFrequency: 'weekly', priority: 1 },
  { path: '/igeny', changeFrequency: 'monthly', priority: 0.9 },
  { path: '/szolgaltato-regisztracio', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/adatvedelem', changeFrequency: 'yearly', priority: 0.2 },
  { path: '/aszf', changeFrequency: 'yearly', priority: 0.2 },
  { path: '/impresszum', changeFrequency: 'yearly', priority: 0.1 },
  // Helyi aloldalak: szakterület × helyszín (Gábor, 2026-12-15)
  { path: '/szakertok', changeFrequency: 'monthly', priority: 0.6 },
  ...allSeoPaths().map((path) => ({ path, changeFrequency: 'weekly' as const, priority: path.split('/').length > 2 ? 0.6 : 0.5 })),
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const market = await getCurrentMarket();
  return PUBLIC_PAGES.map((p) => ({
    url: `${market.url}${p.path}`,
    lastModified: new Date(),
    changeFrequency: p.changeFrequency,
    priority: p.priority,
    alternates: { languages: hreflangAlternates(p.path) },
  }));
}
