export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { currentUserId, offerOwnedByRequester } from '@/lib/request-access';
import { cleanReason, openOfferAccess, REASON_MIN } from '@/lib/offer-access';

// Az ügyfél bejelent egy neki küldött ajánlatot (panasz, visszaélés). Ezzel az ügyfélszolgálat megtekintheti ezt az egy
// ajánlatot; a szakember értesítést kap, és elmondhatja az álláspontját.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await currentUserId();
    if (!userId) return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    const { id } = await params;
    const offer = await offerOwnedByRequester(id, userId);
    if (!offer) return NextResponse.json({ error: 'Ajánlat nem található' }, { status: 404 });
    const body = await request.json().catch(() => ({}));
    const reason = cleanReason(body?.reason);
    if (!reason) return NextResponse.json({ error: `Írja le röviden, mi a probléma (legalább ${REASON_MIN} karakter).` }, { status: 400 });
    const open = await prisma.offerAccess.count({ where: { offerId: id, kind: 'CLIENT_REPORT', closedAt: null } });
    if (open > 0) return NextResponse.json({ error: 'Ezt az ajánlatot már bejelentette; kollégánk hamarosan megvizsgálja.' }, { status: 429 });
    await openOfferAccess({ offer, kind: 'CLIENT_REPORT', reason, createdById: userId });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('Offer report error:', e);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
