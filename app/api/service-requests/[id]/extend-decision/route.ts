export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { currentUserId } from '@/lib/request-access';
import { DECISION_DAYS, decisionDeadlineOf, phaseOf } from '@/lib/workflow';

// A döntési idő egyszeri meghosszabbítása további DECISION_DAYS nappal.
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await currentUserId();
    if (!userId) return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    const { id } = await params;
    const sr = await prisma.serviceRequest.findUnique({ where: { id } });
    if (!sr || sr.userId !== userId) return NextResponse.json({ error: 'Igény nem található' }, { status: 404 });
    if (phaseOf(sr) !== 'DECISION') return NextResponse.json({ error: 'A döntési idő csak az ajánlattételi határidő után hosszabbítható meg' }, { status: 400 });
    if (sr.decisionExtended) return NextResponse.json({ error: 'A döntési időt már egyszer meghosszabbította' }, { status: 400 });
    const current = decisionDeadlineOf(sr)!;
    const next = new Date(current.getTime() + DECISION_DAYS * 24 * 60 * 60 * 1000);
    await prisma.serviceRequest.update({
      where: { id },
      data: { decisionDeadline: next, decisionExtended: true, reminderStage: 0 },
    });
    await logAudit({ action: 'DECISION_EXTENDED', entityType: 'ServiceRequest', entityId: id, userId });
    return NextResponse.json({ success: true, decisionDeadline: next });
  } catch (e) {
    console.error('Decision extend error:', e);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
