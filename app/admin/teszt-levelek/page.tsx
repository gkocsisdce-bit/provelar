import { auth } from '@/auth';
import { notFound, redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { isMailCaptureMode } from '@/lib/notifications';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';

export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false, follow: false }, title: 'Teszt-levelek' };

// Csak a tesztkörnyezetben (MAIL_MODE=capture) létezik: az ott „elküldött” levelek olvashatók
// itt, mert valójában semmi nem megy ki. Élesben ez az oldal nem található (404).
export default async function TestMailsPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  if (!isMailCaptureMode()) notFound();
  const session = await auth();
  if (!session?.user) redirect('/bejelentkezes');
  if ((session.user as any).role !== 'ADMIN') redirect('/');

  const { id } = await searchParams;
  const mails = await prisma.emailOutbox.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: { id: true, to: true, subject: true, createdAt: true },
  });
  const selected = id ? await prisma.emailOutbox.findUnique({ where: { id } }) : null;
  const fmt = (d: Date) => d.toLocaleString('hu-HU', { timeZone: 'Europe/Budapest' });

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-6">
        <div className="mx-auto max-w-[1200px] px-4">
          <h1 className="font-display text-2xl font-semibold mb-1">Teszt-levelek</h1>
          <p className="text-sm text-muted-foreground mb-4">
            A tesztkörnyezet ezeket a leveleket nem küldi el, csak itt mutatja. Legutóbbi 100 levél.
          </p>
          {selected && (
            <div className="mb-6 rounded border bg-background">
              <div className="border-b p-3 text-sm break-words">
                <div><span className="text-muted-foreground">Címzett:</span> {selected.to}</div>
                <div><span className="text-muted-foreground">Tárgy:</span> <strong>{selected.subject}</strong></div>
                <div className="text-muted-foreground">{fmt(selected.createdAt)}</div>
              </div>
              <iframe
                title="Levél tartalma"
                sandbox=""
                srcDoc={selected.html}
                className="h-[70vh] w-full"
              />
            </div>
          )}
          <ul className="divide-y rounded border bg-background">
            {mails.length === 0 && <li className="p-3 text-sm text-muted-foreground">Még nincs levél.</li>}
            {mails.map((m) => (
              <li key={m.id}>
                <a href={`/admin/teszt-levelek?id=${m.id}`} className={`block p-3 hover:bg-muted ${m.id === id ? 'bg-muted' : ''}`}>
                  <div className="text-sm font-medium break-words">{m.subject}</div>
                  <div className="text-xs text-muted-foreground break-all">{m.to} · {fmt(m.createdAt)}</div>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </main>
      <Footer />
    </div>
  );
}
