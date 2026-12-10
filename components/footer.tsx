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
          <div className="flex flex-col items-center gap-1 md:items-start">
            <div className="flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-mark-light.svg" alt="" aria-hidden="true" className="h-7 w-auto" />
              <span className="font-display text-lg font-semibold">{BRAND_NAME}</span>
            </div>
            <span className="text-xs text-[#F4F5EF]/60">{t('brand.tagline')}</span>
          </div>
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
          © {new Date().getFullYear()} {BRAND_NAME}. {t('footer.rights')} · {t('footer.geonames')}
        </p>
      </div>
    </footer>
  );
}
