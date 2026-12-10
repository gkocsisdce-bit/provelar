export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { currentUserId, offerOwnedByRequester } from '@/lib/request-access';
import { MAX_ACTIVE_CONTACTS, categoryLabel, contactLines, link, mailProvider } from '@/lib/workflow';

// Kapcsolatfelvétel: az ügyfél és a szolgáltató elérhetősége kicserélődik.
// Egyszerre legfeljebb MAX_ACTIVE_CONTACTS aktív kapcsolatfelvétel lehet egy igényen.
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await currentUserId();
    if (!userId) return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    const { id } = await params;
    const offer = await offerOwnedByRequester(id, userId);
    if (!offer) return NextResponse.json({ error: 'Ajánlat nem található' }, { status: 404 });
    const sr = offer.serviceRequest;
    if (sr.status === 'CLOSED') return NextResponse.json({ error: 'Az igény már lezárult' }, { status: 400 });
    if (offer.status === 'CONTACTED') return NextResponse.json({ success: true });
    if (!['SENT', 'READ', 'RELEASED'].includes(offer.status)) {
      return NextResponse.json({ error: 'Ezzel az ajánlattal már nem lehet kapcsolatot felvenni' }, { status: 400 });
    }
    const active = await prisma.offer.count({ where: { serviceRequestId: sr.id, status: 'CONTACTED' } });
    if (active >= MAX_ACTIVE_CONTACTS) {
      return NextResponse.json(
        { error: `Egyszerre legfeljebb ${MAX_ACTIVE_CONTACTS} ajánlattevővel lehet kapcsolatban. Ha valamelyikkel nem folytatja, előbb engedje el.` },
        { status: 400 },
      );
    }
    const now = new Date();
    await prisma.offer.update({
      where: { id },
      data: { status: 'CONTACTED', contactedAt: offer.contactedAt ?? now, readAt: offer.readAt ?? now, releasedAt: null },
    });
    await logAudit({ action: 'OFFER_CONTACTED', entityType: 'Offer', entityId: id, userId });

    try {
      await mailProvider(offer.professional, 'Az ügyfél kapcsolatba lépne Önnel', [
        `Az ügyfél a(z) <strong>${categoryLabel(sr.categories)}</strong> területen leadott igényére beküldött ajánlata alapján szeretne egyeztetni Önnel. A döntést még nem hozta meg.`,
        `Az ügyfél elérhetősége:<br/>${contactLines(sr.user ?? {})}`,
        `Kérjük, vegye fel vele a kapcsolatot. Az igény és az ajánlata: ${link(offer.professional.user?.market ?? sr.originMarket, '/szolgaltato')}`,
      ]);
    } catch (e) {
      console.error('Kapcsolatfelvételi értesítés sikertelen:', e);
    }
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('Offer contact error:', e);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
