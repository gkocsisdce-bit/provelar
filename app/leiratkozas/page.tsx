import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { UnsubscribeButton } from './unsubscribe-button';

export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false, follow: false }, title: 'Leiratkozás' };

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-md px-4">
          <div className="rounded border bg-background p-6 text-center">
            <h1 className="font-display text-2xl font-semibold mb-2">Leiratkozás az értesítésről</h1>
            {t ? (
              <UnsubscribeButton token={t} />
            ) : (
              <p className="text-sm text-muted-foreground">A leiratkozó link hiányos. Kérjük, használja a levélben kapott linket.</p>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
