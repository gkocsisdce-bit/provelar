'use client';

import Link from 'next/link';
import { BRAND_NAME } from '@/lib/brand';
import { OPERATOR } from '@/lib/legal';
import { getMarketConfig } from '@/lib/markets';
import { useT } from '@/components/i18n-provider';

// Lábléc: balra a teljes logó, mellette három rövid oszlop. Az oszlopcímek a logó tetejéhez igazodnak.
const COLUMNS: { title: string; links: [string, string][] }[] = [
  {
    title: 'Ügyfeleknek',
    links: [
      ['/igeny', 'Ajánlatot kérek'],
      ['/#hogyan-mukodik', 'Hogyan működik?'],
      ['/szakertok', 'Szakértők megyénként'],
      ['/cikkek', 'Szakmai cikkek'],
      ['/bejelentkezes', 'Bejelentkezés'],
    ],
  },
  {
    title: 'Szakértőknek',
    links: [
      ['/szolgaltato-regisztracio', 'Csatlakozás'],
      ['/#szakertoknek', 'Miért a Provelar?'],
      ['/bejelentkezes', 'Bejelentkezés'],
    ],
  },
  {
    title: 'Jogi információk',
    links: [
      ['/aszf', 'ÁSZF'],
      ['/adatvedelem', 'Adatvédelmi tájékoztató'],
      ['/impresszum', 'Impresszum'],
    ],
  },
];

export function Footer() {
  const t = useT();
  return (
    <footer className="section-dark mt-auto">
      <div className="mx-auto max-w-[1200px] px-4 pb-8 pt-14 md:pt-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[auto_1fr] md:gap-16">
          <Link href="/" className="block justify-self-center md:justify-self-start" aria-label={`${BRAND_NAME} – ${t('brand.tagline')}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={getMarketConfig(null).fullLogo} alt={`${BRAND_NAME} – ${t('brand.tagline')}`} className="h-40 w-auto md:h-44" />
          </Link>

          <div className="grid grid-cols-1 gap-8 text-center sm:grid-cols-3 sm:text-left md:pt-2">
            {COLUMNS.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#C79F57]">{col.title}</p>
                <ul className="space-y-1">
                  {col.links.map(([href, label]) => (
                    <li key={href + label}>
                      <Link href={href} className="inline-block py-1 text-sm text-[#F4F5EF]/75 transition-colors hover:text-[#C79F57]">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center gap-2 border-t border-white/10 pt-6 text-xs text-[#F4F5EF]/55 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} {BRAND_NAME}. {t('footer.rights')}</p>
          <a href={`mailto:${OPERATOR.email}`} className="transition-colors hover:text-[#C79F57]">{OPERATOR.email}</a>
        </div>
      </div>
    </footer>
  );
}
