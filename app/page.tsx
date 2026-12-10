import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { HomeContent } from './_components/home-content';
import { prisma } from '@/lib/prisma';
import { seoAlternates } from '@/lib/seo';
import { getCurrentMarket } from '@/lib/markets';

export const dynamic = 'force-dynamic';

export const metadata = {
  alternates: seoAlternates('/'),
};

async function getCategoryCounts() {
  const market = await getCurrentMarket();
  const cats = market.categories;
  const counts: Record<string, number> = { ACCOUNTANT: 0, TAX_ADVISOR: 0, AUDITOR: 0, LAWYER: 0 };
  // Ha az adatbázis átmenetileg nem érhető el, a főoldal akkor is megjelenjen (számlálók nélkül).
  let grouped: { category: string; _count: { _all: number } }[] = [];
  try {
  grouped = await prisma.professionalCategory.groupBy({
    by: ['category'],
    where: {
      professional: {
        status: 'VALIDATED',
        country: market.code,
        subscription: { status: { in: ['ACTIVE', 'TRIAL'] } },
      },
    },
    _count: { _all: true },
  }) as any;
  } catch (e) {
    console.error('Főoldali számlálók lekérése sikertelen:', e);
  }
  for (const g of grouped) {
    if (cats.includes(g.category as string)) {
      counts[g.category as string] = g._count._all;
    }
  }
  return counts;
}

export default async function HomePage() {
  const counts = await getCategoryCounts();
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <HomeContent counts={counts} />
      </main>
      <Footer />
    </div>
  );
}
