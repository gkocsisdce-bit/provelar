import type { MetadataRoute } from 'next';
import { getCurrentMarket } from '@/lib/markets';

// Piaconként: minden domain a saját sitemapjára mutat. A vezérlőpultok és az API nem indexelhetők.
export default async function robots(): Promise<MetadataRoute.Robots> {
  const market = await getCurrentMarket();
  // A tesztkörnyezetet semmilyen kereső nem járhatja be.
  if (process.env.APP_ENV === 'staging') {
    return { rules: { userAgent: '*', disallow: '/' } };
  }
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/admin', '/ugyfel', '/szolgaltato$', '/szolgaltato/', '/bejelentkezes', '/elfelejtett-jelszo', '/jelszo-visszaallitas', '/email-megerosites'],
    },
    sitemap: `${market.url}/sitemap.xml`,
    host: market.url,
  };
}
