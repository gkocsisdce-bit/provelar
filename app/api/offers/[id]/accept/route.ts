export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { logAudit } from '@/lib/audit';
import { currentUserId, offerOwnedByRequester } from '@/lib/request-access';
import { closeRequest } from '@/lib/workflow';

// Megbízás: az ügyfél ezt az ajánlatot választja. Az igény lezárul (AWARDED), a többi ajánlat
// „nem választott” lesz, mindenki értesítést kap (lib/workflow.ts → closeRequest).
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await currentUserId();
    if (!userId) return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    const { id } = await params;
    const offer = await offerOwnedByRequester(id, userId);
    if (!offer) return NextResponse.json({ error: 'Ajánlat nem található' }, { status: 404 });
    const res = await closeRequest(offer.serviceRequestId, 'AWARDED', id);
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });
    await logAudit({ action: 'OFFER_ACCEPTED', entityType: 'Offer', entityId: id, userId });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('Offer accept error:', e);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
