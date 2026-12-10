export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { contactInfoError } from '@/lib/workflow';

// Ajánlat szerkesztése a szolgáltató által, amíg az igény nyitott:
//  - amíg az ügyfél meg nem nyitotta (SENT, olvasatlan), tetszőlegesen;
//  - az ügyfél kiegészítése után egyszer, akkor is, ha már megnyitotta (editUnlockedAt).
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    const userId = (session.user as any).id;
    const { id } = await params;
    const offer = await prisma.offer.findUnique({
      where: { id },
      include: { professional: { select: { userId: true } }, serviceRequest: true },
    });
    if (!offer || offer.professional.userId !== userId) {
      return NextResponse.json({ error: 'Ajánlat nem található' }, { status: 404 });
    }
    const unopened = offer.status === 'SENT' && !offer.readAt;
    const unlocked = !!offer.editUnlockedAt && ['SENT', 'READ', 'CONTACTED', 'RELEASED'].includes(offer.status);
    if (!unopened && !unlocked) {
      return NextResponse.json({ error: 'Az ügyfél már megnyitotta az ajánlatot, ezért nem módosítható' }, { status: 400 });
    }
    if (offer.serviceRequest.status === 'CLOSED') {
      return NextResponse.json({ error: 'Az igény lezárult' }, { status: 400 });
    }

    const body = await request.json();
    const description = String(body?.description ?? '');
    if (description.length < 200) {
      return NextResponse.json({ error: 'Az ajánlat leírása legalább 200 karakter kell legyen' }, { status: 400 });
    }
    const contactErr = contactInfoError(description);
    if (contactErr) return NextResponse.json({ error: contactErr }, { status: 400 });

    const isJoint = offer.priceAccounting != null && offer.priceTaxAdvisor != null;
    let data: any = { description };
    if (isJoint) {
      const acc = parseInt(body?.priceAccounting);
      const tax = parseInt(body?.priceTaxAdvisor);
      if (!acc || acc <= 0 || !tax || tax <= 0) {
        return NextResponse.json({ error: 'Kérjük, adjon meg érvényes díjat külön a könyvelésre és az adótanácsadásra' }, { status: 400 });
      }
      data = { ...data, priceAccounting: acc, priceTaxAdvisor: tax, priceNet: acc + tax };
    } else {
      const net = parseInt(body?.priceNet);
      if (!net || net <= 0) return NextResponse.json({ error: 'Kérjük, adjon meg érvényes díjat' }, { status: 400 });
      data = { ...data, priceNet: net };
    }

    // Versenyhelyzet ellen: a feltételt az íráskor újra ellenőrizzük.
    const updated = unopened
      ? await prisma.offer.updateMany({ where: { id, status: 'SENT', readAt: null }, data })
      : await prisma.offer.updateMany({
          where: { id, editUnlockedAt: { not: null } },
          data: { ...data, editUnlockedAt: null, revisedAfterSupplementAt: new Date() },
        });
    if (updated.count === 0) {
      return NextResponse.json({ error: 'Az ügyfél közben megnyitotta az ajánlatot, ezért már nem módosítható' }, { status: 409 });
    }
    await logAudit({ action: 'OFFER_EDITED', entityType: 'Offer', entityId: id, userId });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('Offer edit error:', e);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
