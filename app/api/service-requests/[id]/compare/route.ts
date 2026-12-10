export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { currentUserId } from '@/lib/request-access';
import { PROFESSIONAL_FOR_CLIENT, neutralSortKey, providerViewForClient } from '@/lib/workflow';

// Az ajánlatok egymás melletti összehasonlítása. Mivel az ügyfél itt az ajánlatok tartalmát látja,
// a megnyitás olvasottnak jelöli őket (ugyanúgy, mint az egyenkénti megnyitás).
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await currentUserId();
    if (!userId) return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    const { id } = await params;
    const sr = await prisma.serviceRequest.findUnique({ where: { id }, select: { userId: true, targetCountry: true } });
    if (!sr || sr.userId !== userId) return NextResponse.json({ error: 'Igény nem található' }, { status: 404 });

    await prisma.offer.updateMany({ where: { serviceRequestId: id, status: 'SENT' }, data: { status: 'READ', readAt: new Date() } });
    const offers = await prisma.offer.findMany({ where: { serviceRequestId: id }, include: { professional: PROFESSIONAL_FOR_CLIENT } });
    const out = offers
      .map((o) => {
        const { professional, ...rest } = o as any;
        return { ...rest, provider: providerViewForClient(id, o, professional, sr.targetCountry), _sort: neutralSortKey(id, o.professionalId) };
      })
      .sort((a, b) => (a._sort < b._sort ? -1 : 1))
      .map(({ _sort, ...o }) => {
        delete (o.provider as any).logoPath;
        return o;
      });
    return NextResponse.json(out);
  } catch (e) {
    console.error('Compare error:', e);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
