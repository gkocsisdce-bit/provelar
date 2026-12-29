export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { currentUserId } from '@/lib/request-access';
import { accessesForProvider, cleanReason, closeOfferAccess, openOfferAccess, REASON_MIN } from '@/lib/offer-access';

// A szakember saját ajánlata: ügyfélszolgálati kérés kifejezett betekintési engedéllyel (GET: a hozzáférések listája,
// POST: új kérés, DELETE: engedély visszavonása).
async function ownOffer(id: string, userId: string) {
  const offer = await prisma.offer.findUnique({
    where: { id },
    include: { serviceRequest: { select: { categories: true } }, professional: { include: { user: { select: { id: true, name: true, email: true, market: true } } } } },
  });
  if (!offer || offer.professional.userId !== userId) return null;
  return offer;
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
  const { id } = await params;
  if (!(await ownOffer(id, userId))) return NextResponse.json({ error: 'Ajánlat nem található' }, { status: 404 });
  return NextResponse.json({ accesses: await accessesForProvider(id) });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await currentUserId();
    if (!userId) return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    const { id } = await params;
    const offer = await ownOffer(id, userId);
    if (!offer) return NextResponse.json({ error: 'Ajánlat nem található' }, { status: 404 });
    const body = await request.json().catch(() => ({}));
    if (body?.consent !== true) {
      return NextResponse.json({ error: 'A kéréshez engedélyeznie kell az ajánlat megtekintését.' }, { status: 400 });
    }
    const reason = cleanReason(body?.message);
    if (!reason) return NextResponse.json({ error: `Írja le röviden, miben segíthetünk (legalább ${REASON_MIN} karakter).` }, { status: 400 });
    const open = await prisma.offerAccess.count({ where: { offerId: id, kind: 'PROVIDER_REQUEST', closedAt: null } });
    if (open >= 3) return NextResponse.json({ error: 'Ehhez az ajánlathoz már van folyamatban lévő kérése.' }, { status: 429 });
    await openOfferAccess({ offer, kind: 'PROVIDER_REQUEST', reason, createdById: userId });
    return NextResponse.json({ success: true, accesses: await accessesForProvider(id) });
  } catch (e) {
    console.error('Offer support error:', e);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await currentUserId();
    if (!userId) return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    const { id } = await params;
    if (!(await ownOffer(id, userId))) return NextResponse.json({ error: 'Ajánlat nem található' }, { status: 404 });
    const accessId = new URL(request.url).searchParams.get('accessId') ?? '';
    const access = await prisma.offerAccess.findUnique({ where: { id: accessId } });
    if (!access || access.offerId !== id || access.kind !== 'PROVIDER_REQUEST') {
      return NextResponse.json({ error: 'Engedély nem található' }, { status: 404 });
    }
    if (!access.closedAt) await closeOfferAccess(accessId, 'PROVIDER', userId);
    return NextResponse.json({ success: true, accesses: await accessesForProvider(id) });
  } catch (e) {
    console.error('Offer support revoke error:', e);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
