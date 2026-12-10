export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { currentUserId } from '@/lib/request-access';
import { providerViewForClient, PROFESSIONAL_FOR_CLIENT } from '@/lib/workflow';
import { fileUrl } from '@/lib/storage';

// Az ügyfél megnyitja az ajánlatot. A szolgáltató neve és elérhetősége csak a kapcsolatfelvétel
// (vagy a megbízás) után látszik – addig névtelen, az ellenőrzött engedélyeivel.
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await currentUserId();
    if (!userId) return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    const { id } = await params;
    const offer = await prisma.offer.findUnique({
      where: { id },
      include: { serviceRequest: { select: { userId: true, targetCountry: true } }, professional: PROFESSIONAL_FOR_CLIENT },
    });
    if (!offer || offer.serviceRequest.userId !== userId) {
      return NextResponse.json({ error: 'Ajánlat nem található' }, { status: 404 });
    }
    // Csak az olvasatlan ajánlatot jelöljük olvasottnak (a végállapotokat nem írjuk felül).
    if (offer.status === 'SENT') {
      await prisma.offer.updateMany({ where: { id, status: 'SENT' }, data: { status: 'READ', readAt: new Date() } });
      offer.status = 'READ';
    }
    const provider: any = providerViewForClient(offer.serviceRequestId, offer, offer.professional, offer.serviceRequest.targetCountry);
    if (provider.logoPath) {
      try {
        provider.logoUrl = fileUrl(provider.logoPath);
      } catch {
        provider.logoUrl = null;
      }
    }
    delete provider.logoPath;
    const { professional: _p, serviceRequest: _s, ...rest } = offer as any;
    return NextResponse.json({ ...rest, provider });
  } catch (e) {
    console.error('Offer read error:', e);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
