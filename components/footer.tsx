'use client';

import Link from 'next/link';
import { BRAND_NAME } from '@/lib/brand';
import { useT } from '@/components/i18n-provider';

export function Footer() {
  const t = useT();
  return (
    <footer className="section-dark mt-auto">
      <div className="mx-auto max-w-[1200px] px-4 py-10">
        <div className="flex flex-col items-center gap-6 md:flex-row md:items-start md:justify-between">
          <Link href="/" className="block" aria-label={`${BRAND_NAME} – ${t('brand.tagline')}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-light.svg" alt={`${BRAND_NAME} – ${t('brand.tagline')}`} className="h-32 w-auto md:h-36" />
          </Link>
          <nav className="flex flex-col items-center gap-1 sm:flex-row sm:gap-6">
            {[
              ['/aszf', 'ÁSZF'],
              ['/adatvedelem', 'Adatvédelmi tájékoztató'],
              ['/impresszum', 'Impresszum'],
            ].map(([href, label]) => (
              <Link key={href} href={href} className="inline-block py-2 text-sm text-[#F4F5EF]/75 transition-colors hover:text-[#C79F57]">
                {label}
              </Link>
            ))}
          </nav>
        </div>
        <p className="mt-8 border-t border-white/10 pt-6 text-center text-xs text-[#F4F5EF]/55 md:text-left">
          © {new Date().getFullYear()} {BRAND_NAME}. {t('footer.rights')}
        </p>
      </div>
    </footer>
  );
}
