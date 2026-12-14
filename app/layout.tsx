import { Inter, Source_Serif_4, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/components/theme-provider';
import { Toaster } from '@/components/ui/sonner';
import { ChunkLoadErrorHandler } from '@/components/chunk-load-error-handler';
import { Providers } from '@/components/providers';
import type { Metadata } from 'next';
import { BRAND_NAME } from '@/lib/brand';
import { getCurrentMarket } from '@/lib/markets';
import { StructuredData } from '@/components/structured-data';
import { I18nProvider } from '@/components/i18n-provider';

export const dynamic = 'force-dynamic';

const dmSans = Inter({ subsets: ['latin', 'latin-ext'], variable: '--font-sans' });
const jakartaSans = Source_Serif_4({ subsets: ['latin', 'latin-ext'], variable: '--font-display' });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin', 'latin-ext'], variable: '--font-mono' });

export async function generateMetadata(): Promise<Metadata> {
  // A piac a kérés domainjéből jön (provelar.hu → HU): ettől függ a cím, a nyelv és a hreflang.
  const market = await getCurrentMarket();
  const title = `${BRAND_NAME} – ${market.tagline}`;
  const description = 'Ellenőrzött könyvelők, adótanácsadók, könyvvizsgálók és ügyvédek küldenek személyre szabott ajánlatot az Ön igényére.';
  return {
    metadataBase: new URL(market.url),
    title: { default: title, template: `%s – ${BRAND_NAME}` },
    description,
    // A canonical és a hreflang oldalanként van megadva (seoAlternates), mert a layoutból öröklődne.
    icons: {
      icon: [
        { url: '/favicon-v4.svg', type: 'image/svg+xml' },
        { url: '/favicon-v4-32.png', sizes: '32x32', type: 'image/png' },
      ],
      shortcut: '/favicon-v4-32.png',
      apple: '/apple-touch-icon-v3.png',
    },
    manifest: '/manifest.webmanifest',
    openGraph: {
      title,
      description,
      siteName: BRAND_NAME,
      locale: market.locale.replace('-', '_'),
      type: 'website',
      url: market.url,
      images: [{ url: '/og-image.png', width: 1200, height: 630, alt: BRAND_NAME }],
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const market = await getCurrentMarket();
  return (
    <html lang={market.locale} suppressHydrationWarning>
      <body className={`${dmSans.variable} ${jakartaSans.variable} ${jetbrainsMono.variable} font-sans`}>
        {process.env.APP_ENV === 'staging' && (
          <div className="bg-amber-400 px-4 py-1.5 text-center text-xs font-medium text-black">
            TESZTKÖRNYEZET – kitalált adatok, kimenő levél nincs ·{' '}
            <a href="/admin/teszt-levelek" className="underline underline-offset-2">Teszt-levelek</a>
          </div>
        )}
        <StructuredData market={market} />
        <ThemeProvider attribute="class" defaultTheme="light" forcedTheme="light" disableTransitionOnChange>
          <Providers>
            <I18nProvider language={market.language}>
            {children}
            <Toaster />
            <ChunkLoadErrorHandler />
            </I18nProvider>
          </Providers>
        </ThemeProvider>
      </body>
    </html>
  );
}
