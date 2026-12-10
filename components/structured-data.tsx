import { BRAND_NAME } from '@/lib/brand';
import { CATEGORY_MAP } from '@/lib/constants';
import type { MarketConfig } from '@/lib/markets';

// schema.org strukturált adatok (JSON-LD): a keresők és az AI-alapú keresők (GEO) ebből értik meg,
// mi az oldal, kinek szól és melyik országban működik.
export function StructuredData({ market }: { market: MarketConfig }) {
  const orgId = `${market.url}/#organization`;
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': orgId,
        name: BRAND_NAME,
        url: market.url,
        logo: `${market.url}/icon-512.png`,
        description: `${BRAND_NAME} – ${market.tagline}`,
      },
      {
        '@type': 'WebSite',
        '@id': `${market.url}/#website`,
        name: BRAND_NAME,
        url: market.url,
        inLanguage: market.locale,
        publisher: { '@id': orgId },
      },
      ...market.categories.map((c) => ({
        '@type': 'Service',
        name: CATEGORY_MAP[c] ?? c,
        serviceType: CATEGORY_MAP[c] ?? c,
        provider: { '@id': orgId },
        areaServed: { '@type': 'Country', name: market.country },
        url: `${market.url}/igeny`,
      })),
    ],
  };
  return (
    <script
      type="application/ld+json"
      // A tartalom saját, szerveroldali adat (nem felhasználói bevitel).
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}
