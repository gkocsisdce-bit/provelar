import { auth } from '@/auth';
import { notFound, redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { TestTools } from './test-tools';
import { categoryLabel, decisionDeadlineOf, phaseOf } from '@/lib/workflow';

export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false, follow: false }, title: 'Teszteszközök' };

// CSAK A TESZTKÖRNYEZETBEN: az igények idejének előretekerése (döntési szakasz, emlékeztetők, lezárás).
export default async function TestToolsPage() {
  if (process.env.APP_ENV !== 'staging') notFound();
  const session = await auth();
  if (!session?.user) redirect('/bejelentkezes');
  if ((session.user as any).role !== 'ADMIN') redirect('/');
  const reqs = await prisma.serviceRequest.findMany({
    orderBy: { createdAt: 'desc' },
    take: 30,
    include: { user: { select: { email: true } }, _count: { select: { offers: true } } },
  });
  const rows = reqs.map((r) => ({
    id: r.id,
    label: `${categoryLabel(r.categories)} – ${r.user?.email}`,
    status: r.status,
    phase: phaseOf(r),
    offers: r._count.offers,
    reminderStage: r.reminderStage,
    decisionDeadline: r.status === 'CLOSED' ? null : decisionDeadlineOf(r)?.toISOString() ?? null,
    closeReason: r.closeReason,
  }));
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-6">
        <div className="mx-auto max-w-[1200px] px-4">
          <h1 className="font-display text-2xl font-semibold mb-1">Teszteszközök</h1>
          <p className="text-sm text-muted-foreground mb-4">Csak a tesztkörnyezetben. Az idő előretekerése a döntési szakasz kipróbálásához.</p>
          <TestTools rows={rows} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
