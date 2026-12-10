export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { processWorkflow } from '@/lib/workflow-jobs';
import { processOutbox } from '@/lib/notifications';
import { decisionDeadlineOf } from '@/lib/workflow';

// CSAK A TESZTKÖRNYEZETBEN (APP_ENV=staging): az idő „előretekerése” a folyamat kipróbálásához.
// Élesben ez a végpont nem létezik (404).
const DAY = 24 * 60 * 60 * 1000;

export async function POST(request: Request) {
  if (process.env.APP_ENV !== 'staging') return NextResponse.json({ error: 'Nem található' }, { status: 404 });
  const session = await auth();
  if ((session?.user as any)?.role !== 'ADMIN') return NextResponse.json({ error: 'Nincs jogosultság' }, { status: 403 });
  const { action, requestId, days } = await request.json().catch(() => ({}));

  if (action === 'end-offers' && requestId) {
    // Az ajánlattételi határidő tegnapra: indul a döntési szakasz.
    await prisma.serviceRequest.update({
      where: { id: requestId },
      data: { deadline: new Date(Date.now() - 2 * DAY), extendedDeadline: null, decisionDeadline: null, reminderStage: 0 },
    });
  } else if (action === 'advance-decision' && requestId) {
    // Mintha `days` nap eltelt volna a döntési szakaszból.
    const sr = await prisma.serviceRequest.findUnique({ where: { id: requestId } });
    if (!sr) return NextResponse.json({ error: 'Igény nem található' }, { status: 404 });
    const dl = decisionDeadlineOf(sr);
    if (!dl) return NextResponse.json({ error: 'Nincs határidő' }, { status: 400 });
    await prisma.serviceRequest.update({ where: { id: requestId }, data: { decisionDeadline: new Date(dl.getTime() - Number(days || 1) * DAY) } });
  } else if (action !== 'run-jobs') {
    return NextResponse.json({ error: 'Ismeretlen művelet' }, { status: 400 });
  }
  const workflow = await processWorkflow(new Date(), { forceDigest: true });
  const outbox = await processOutbox();
  return NextResponse.json({ ok: true, workflow, outbox });
}
