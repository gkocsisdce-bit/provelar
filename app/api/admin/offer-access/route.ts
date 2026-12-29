export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { ACCESS_KIND_ADMIN_LABEL, cleanReason, openOfferAccess, REASON_MIN, type OfferAccessKind } from '@/lib/offer-access';
import { categoryLabel } from '@/lib/workflow';

// Admin: betekintési hozzáférések listája (csak metaadat, az ajánlat tartalma nélkül), és új hozzáférés
// jogszabályi kötelezettség alapján.
async function adminId(): Promise<string | null> {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== 'ADMIN') return null;
  return (session.user as any).id;
}

export async function GET() {
  if (!(await adminId())) return NextResponse.json({ error: 'Nincs jogosultság' }, { status: 403 });
  const rows = await prisma.offerAccess.findMany({
    orderBy: [{ closedAt: { sort: 'asc', nulls: 'first' } }, { createdAt: 'desc' }],
    take: 200,
    include: {
      views: { select: { createdAt: true } },
      offer: { select: { id: true, createdAt: true, serviceRequest: { select: { id: true, categories: true } } } },
    },
  });
  return NextResponse.json(
    rows.map((a) => ({
      id: a.id,
      kind: a.kind,
      kindLabel: ACCESS_KIND_ADMIN_LABEL[a.kind as OfferAccessKind] ?? a.kind,
      reason: a.reason,
      createdAt: a.createdAt,
      closedAt: a.closedAt,
      closedBy: a.closedBy,
      notifyProvider: a.notifyProvider,
      views: a.views.length,
      offerId: a.offer.id,
      requestId: a.offer.serviceRequest.id,
      area: categoryLabel(a.offer.serviceRequest.categories),
    })),
  );
}

export async function POST(request: Request) {
  try {
    const uid = await adminId();
    if (!uid) return NextResponse.json({ error: 'Nincs jogosultság' }, { status: 403 });
    const body = await request.json().catch(() => ({}));
    const offerId = typeof body?.offerId === 'string' ? body.offerId.trim() : '';
    const reason = cleanReason(body?.reason);
    if (!reason) return NextResponse.json({ error: `Adja meg a jogalapot és a megkeresés azonosítóját (legalább ${REASON_MIN} karakter).` }, { status: 400 });
    const offer = await prisma.offer.findUnique({
      where: { id: offerId },
      include: { serviceRequest: { select: { categories: true } }, professional: { include: { user: { select: { name: true, email: true, market: true } } } } },
    });
    if (!offer) return NextResponse.json({ error: 'Ajánlat nem található' }, { status: 404 });
    const access = await openOfferAccess({ offer, kind: 'LEGAL', reason, createdById: uid, notifyProvider: body?.notifyProvider !== false });
    return NextResponse.json({ success: true, id: access.id });
  } catch (e) {
    console.error('Admin offer access error:', e);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
