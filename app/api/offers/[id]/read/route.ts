export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    }
    const { id } = await params;
    const offer = await prisma.offer.findUnique({
      where: { id },
      include: { serviceRequest: true },
    });
    if (!offer) {
      return NextResponse.json({ error: 'Ajánlat nem található' }, { status: 404 });
    }
    const userId = (session.user as any).id;
    if (offer.serviceRequest.userId !== userId) {
      return NextResponse.json({ error: 'Nincs jogosultsága' }, { status: 403 });
    }

    // Csak az el nem olvasott (SENT) ajánlatot jelöljük olvasottnak;
    // az ACCEPTED/DECLINED végállapotokat nem írjuk felül.
    if (offer.status === 'SENT') {
      await prisma.offer.update({
        where: { id },
        data: { status: 'READ', readAt: new Date() },
      });
    }

    const fullOffer = await prisma.offer.findUnique({
      where: { id },
      include: {
        professional: {
          select: {
            id: true, companyName: true, logoPath: true, logoIsPublic: true, introText: true,
            website: true, isVatPayer: true, servicesDescription: true, city: true,
            user: { select: { name: true, email: true, phone: true } },
          },
        },
      },
    });

    return NextResponse.json(fullOffer);
  } catch (error: any) {
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
