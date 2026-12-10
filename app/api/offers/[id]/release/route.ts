export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { currentUserId, offerOwnedByRequester } from '@/lib/request-access';
import { categoryLabel, mailProvider } from '@/lib/workflow';

// Elengedés: az ügyfél a kapcsolatfelvétel után nem folytatja ezzel az ajánlattevővel.
// Felszabadul egy hely a szűkebb körben. A szolgáltató udvarias értesítést kap.
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await currentUserId();
    if (!userId) return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    const { id } = await params;
    const offer = await offerOwnedByRequester(id, userId);
    if (!offer) return NextResponse.json({ error: 'Ajánlat nem található' }, { status: 404 });
    if (offer.serviceRequest.status === 'CLOSED') return NextResponse.json({ error: 'Az igény már lezárult' }, { status: 400 });
    if (offer.status !== 'CONTACTED') return NextResponse.json({ error: 'Ezzel az ajánlattevővel nincs aktív kapcsolatfelvétel' }, { status: 400 });

    await prisma.offer.update({ where: { id }, data: { status: 'RELEASED', releasedAt: new Date() } });
    await logAudit({ action: 'OFFER_RELEASED', entityType: 'Offer', entityId: id, userId });
    try {
      await mailProvider(offer.professional, 'Az ügyfél nem folytatja az egyeztetést', [
        `Az ügyfél a(z) <strong>${categoryLabel(offer.serviceRequest.categories)}</strong> területen leadott igényével kapcsolatban úgy döntött, hogy Önnel nem folytatja az egyeztetést.`,
        'Köszönjük az ajánlatát és az egyeztetésre fordított idejét.',
      ]);
    } catch (e) {
      console.error('Elengedési értesítés sikertelen:', e);
    }
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('Offer release error:', e);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
