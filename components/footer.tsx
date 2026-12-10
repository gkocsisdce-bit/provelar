'use client';

import { Scale } from 'lucide-react';
import Link from 'next/link';
import { BRAND_NAME } from '@/lib/brand';
import { useT } from '@/components/i18n-provider';

export function Footer() {
  const t = useT();
  return (
    <footer className="border-t border-border bg-muted/30 mt-auto">
      <div className="mx-auto max-w-[1200px] px-4 py-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-primary" />
            <span className="font-display font-semibold text-primary">{BRAND_NAME}</span>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-6">
            {[
              ['/aszf', 'ÁSZF'],
              ['/adatvedelem', 'Adatvédelmi tájékoztató'],
              ['/impresszum', 'Impresszum'],
            ].map(([href, label]) => (
              <Link key={href} href={href} className="text-sm text-muted-foreground hover:text-primary transition-colors">
                {label}
              </Link>
            ))}
            <p className="text-sm text-muted-foreground">
              © {new Date().getFullYear()} {BRAND_NAME}. {t('footer.rights')} · {t('footer.geonames')}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
