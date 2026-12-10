export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { currentUserId } from '@/lib/request-access';
import { closeRequest } from '@/lib/workflow';

// Lezárás választás nélkül: az ügyfél egyik ajánlatot sem választja.
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await currentUserId();
    if (!userId) return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    const { id } = await params;
    const sr = await prisma.serviceRequest.findUnique({ where: { id }, select: { userId: true } });
    if (!sr || sr.userId !== userId) return NextResponse.json({ error: 'Igény nem található' }, { status: 404 });
    const res = await closeRequest(id, 'NO_SELECTION');
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });
    await logAudit({ action: 'REQUEST_CLOSED_NO_SELECTION', entityType: 'ServiceRequest', entityId: id, userId });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('Request close error:', e);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
