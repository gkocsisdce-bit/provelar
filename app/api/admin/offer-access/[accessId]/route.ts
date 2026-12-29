export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { closeOfferAccess, recordAccessView } from '@/lib/offer-access';

// Admin: egy nyitott hozzáférésen keresztül az ajánlat teljes tartalma (minden megtekintés naplózva, az elsőről a
// szakember értesítést kap), illetve a hozzáférés lezárása.
async function adminId(): Promise<string | null> {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== 'ADMIN') return null;
  return (session.user as any).id;
}

export async function GET(_request: Request, { params }: { params: Promise<{ accessId: string }> }) {
  const uid = await adminId();
  if (!uid) return NextResponse.json({ error: 'Nincs jogosultság' }, { status: 403 });
  const { accessId } = await params;
  const access = await recordAccessView(accessId, uid);
  if (!access) return NextResponse.json({ error: 'A hozzáférés nem létezik vagy lezárult' }, { status: 404 });
  const o = access.offer;
  return NextResponse.json({
    offer: {
      id: o.id,
      status: o.status,
      createdAt: o.createdAt,
      description: o.description,
      priceNet: o.priceNet,
      currency: o.currency,
      priceAccounting: o.priceAccounting,
      priceTaxAdvisor: o.priceTaxAdvisor,
      feeType: o.feeType,
      isVatPayer: o.isVatPayer,
      scopeIncluded: o.scopeIncluded,
      scopeExcluded: o.scopeExcluded,
      deliverable: o.deliverable,
      deliveryTime: o.deliveryTime,
      priceAssumptions: o.priceAssumptions,
      providerName: o.professional.user?.name ?? null,
      providerEmail: o.professional.user?.email ?? null,
    },
  });
}

export async function PATCH(_request: Request, { params }: { params: Promise<{ accessId: string }> }) {
  const uid = await adminId();
  if (!uid) return NextResponse.json({ error: 'Nincs jogosultság' }, { status: 403 });
  const { accessId } = await params;
  const access = await prisma.offerAccess.findUnique({ where: { id: accessId } });
  if (!access) return NextResponse.json({ error: 'Nem található' }, { status: 404 });
  if (!access.closedAt) await closeOfferAccess(accessId, 'ADMIN', uid);
  return NextResponse.json({ success: true });
}
