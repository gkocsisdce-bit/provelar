export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { sendNotificationEmail } from '@/lib/notifications';
import { CATEGORY_MAP } from '@/lib/constants';
import { BRAND_NAME } from '@/lib/brand';
import { marketUrl } from '@/lib/markets';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    }
    const userId = (session.user as any).id;
    const { id } = await params;

    const offer = await prisma.offer.findUnique({
      where: { id },
      include: {
        serviceRequest: true,
        professional: { include: { user: { select: { name: true, email: true } } } },
      },
    });
    if (!offer) {
      return NextResponse.json({ error: 'Ajánlat nem található' }, { status: 404 });
    }
    if (offer.serviceRequest.userId !== userId) {
      return NextResponse.json({ error: 'Nincs jogosultsága' }, { status: 403 });
    }
    if (offer.serviceRequest.status === 'CLOSED' || offer.status === 'ACCEPTED') {
      return NextResponse.json({ error: 'Ez az igény már lezárult, ajánlat már elfogadva' }, { status: 400 });
    }

    const srId = offer.serviceRequestId;

    // Elfogadás: ez az ajánlat ACCEPTED, az igény CLOSED, a többi ajánlat DECLINED.
    await prisma.$transaction([
      prisma.offer.update({
        where: { id },
        data: { status: 'ACCEPTED', acceptedAt: new Date() },
      }),
      prisma.serviceRequest.update({
        where: { id: srId },
        data: { status: 'CLOSED' },
      }),
      prisma.offer.updateMany({
        where: { serviceRequestId: srId, id: { not: id }, status: { in: ['SENT', 'READ'] } },
        data: { status: 'DECLINED' },
      }),
    ]);

    await logAudit({
      action: 'OFFER_ACCEPTED',
      entityType: 'Offer',
      entityId: id,
      userId,
    });

    const appUrl = marketUrl(offer.serviceRequest.originMarket, '').replace(/\/$/, '');
    const catLabel = (offer.serviceRequest.categories ?? []).map((c) => CATEGORY_MAP[c] ?? c).join(', ');

    // Ügyfél elérhetősége a nyertes szolgáltatónak.
    try {
      const client = await prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, email: true, phone: true },
      });
      if (offer.professional?.user?.email) {
        const contactLines = [
          client?.name ? `Név: ${client.name}` : '',
          client?.email ? `Email: ${client.email}` : '',
          client?.phone ? `Telefon: ${client.phone}` : '',
        ].filter(Boolean).join('<br/>');
        await sendNotificationEmail({
          notificationId: process.env.NOTIF_ID_AJNLATT_ELFOGADTK || '',
          recipientEmail: offer.professional.user.email,
          subject: `Ajánlatát elfogadták – ${BRAND_NAME}`,
          body: `
            <p>Kedves ${offer.professional.user.name || 'Szolgáltató'}!</p>
            <p>Jó hírünk van: az ügyfél <strong>elfogadta</strong> a(z) <strong>${catLabel}</strong> területen beküldött ajánlatát.</p>
            <p>Az ügyfél elérhetősége a kapcsolatfelvételhez:</p>
            <p>${contactLines || 'Az ügyfél elérhetőségét a vezérlőpulton találja.'}</p>
            <p>Kérjük, mielőbb vegye fel a kapcsolatot az ügyféllel a megbízás részleteinek egyeztetéséhez.</p>
            <p>Üdvözlettel,<br/>${BRAND_NAME}</p>
          `,
        });
      }
    } catch (e) {
      console.error('Accepted-provider notification failed:', e);
    }

    // Udvarias értesítés a nem választott szolgáltatóknak.
    try {
      const declined = await prisma.offer.findMany({
        where: { serviceRequestId: srId, status: 'DECLINED' },
        include: { professional: { include: { user: { select: { name: true, email: true } } } } },
      });
      for (const d of declined) {
        const email = d.professional?.user?.email;
        if (!email) continue;
        await sendNotificationEmail({
          notificationId: process.env.NOTIF_ID_AJNLATT_NEM_VLASZTOTTK || '',
          recipientEmail: email,
          subject: `Értesítés ajánlatáról – ${BRAND_NAME}`,
          body: `
            <p>Kedves ${d.professional?.user?.name || 'Szolgáltató'}!</p>
            <p>Tájékoztatjuk, hogy a(z) <strong>${catLabel}</strong> területen leadott igényre az ügyfél másik ajánlatot választott, így ez az igény lezárult.</p>
            <p>Köszönjük, hogy ajánlatot adott. Bízunk benne, hogy a következő megkeresésnél sikerrel jár.</p>
            <p>Üdvözlettel,<br/>${BRAND_NAME}</p>
          `,
        });
      }
    } catch (e) {
      console.error('Declined-providers notification failed:', e);
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Offer accept error:', error);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
