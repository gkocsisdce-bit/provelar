export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { sendNotificationEmail } from '@/lib/notifications';
import { CATEGORY_MAP } from '@/lib/constants';
import { isRequestExpired } from '@/lib/deadline';
import { isSubscriptionActive } from '@/lib/subscription';
import { ineligibilityReason } from '@/lib/eligibility';
import { BRAND_NAME } from '@/lib/brand';
import { marketUrl } from '@/lib/markets';

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    }
    const userId = (session.user as any).id;
    const professional = await prisma.professional.findUnique({
      where: { userId },
      include: { categories: true, subscription: true, user: { select: { emailVerified: true } } },
    });
    if (!professional) {
      return NextResponse.json({ error: 'Csak szolgáltatók küldhetnek ajánlatot' }, { status: 403 });
    }
    // Szerveroldali jogosultság: nem elég, ha csak a felület tiltja.
    if (professional.status !== 'VALIDATED' || !professional.user?.emailVerified) {
      return NextResponse.json({ error: 'Ajánlatot csak jóváhagyott fiókkal lehet küldeni' }, { status: 403 });
    }
    if (!isSubscriptionActive(professional.subscription)) {
      return NextResponse.json({ error: 'Ajánlat küldéséhez érvényes előfizetés vagy próbaidőszak szükséges' }, { status: 403 });
    }

    const body = await request.json();
    const { serviceRequestId, description, priceNet, priceAccounting, priceTaxAdvisor, feeType } = body;

    if (!description || (description?.length ?? 0) < 200) {
      return NextResponse.json({ error: 'Az ajánlat leírása legalább 200 karakter kell legyen' }, { status: 400 });
    }

    // Check 5-min wait
    const sr = await prisma.serviceRequest.findUnique({ where: { id: serviceRequestId } });
    if (!sr || sr.status === 'DRAFT') {
      return NextResponse.json({ error: 'Igény nem található' }, { status: 404 });
    }
    if (sr.userId === userId) {
      return NextResponse.json({ error: 'Saját igényére nem adhat ajánlatot' }, { status: 403 });
    }
    // Közös szabály (lib/eligibility): célország, szakterület, nyelv, határon átnyúló kérés, terület.
    const reason = ineligibilityReason(sr as any, professional as any);
    if (reason === 'country') {
      return NextResponse.json({ error: 'Igény nem található' }, { status: 404 });
    }
    if (reason) {
      const msg: Record<string, string> = {
        category: 'Ez az igény nem az Ön szakterületére érkezett',
        language: 'Ez az igény olyan nyelven érkezett, amelyet a profiljában nem jelölt meg',
        foreign: 'Ez határon átnyúló igény, a profilja szerint ilyet nem fogad',
        area: 'Ez az igény nem az Ön működési területére érkezett',
      };
      return NextResponse.json({ error: msg[reason] }, { status: 403 });
    }

    // Közös könyvelés+adótanácsadás kérés: két külön nettó ár (nem összevont summa).
    const isJoint = (sr.categories ?? []).includes('ACCOUNTANT') && (sr.categories ?? []).includes('TAX_ADVISOR');
    let accPrice: number | null = null;
    let taxPrice: number | null = null;
    let finalPriceNet: number;
    if (isJoint) {
      accPrice = parseInt(priceAccounting);
      taxPrice = parseInt(priceTaxAdvisor);
      if (!accPrice || accPrice <= 0 || !taxPrice || taxPrice <= 0) {
        return NextResponse.json({ error: 'Kérjük, adjon meg érvényes díjat külön a könyvelésre és az adótanácsadásra' }, { status: 400 });
      }
      finalPriceNet = accPrice + taxPrice;
    } else {
      finalPriceNet = parseInt(priceNet);
      if (!finalPriceNet || finalPriceNet <= 0) {
        return NextResponse.json({ error: 'Kérjük, adjon meg érvényes díjat' }, { status: 400 });
      }
    }
    const fiveMinAgo = new Date(sr.createdAt.getTime() + 5 * 60 * 1000);
    if (new Date() < fiveMinAgo) {
      return NextResponse.json({ error: 'Ajánlat beküldése az igény beérkezésétől számított 5 percen belül nem lehetséges' }, { status: 400 });
    }

    // Lejárat ellenőrzése: a határidő napján 16:00 (Europe/Budapest) után nem lehet ajánlatot tenni.
    if (sr.status === 'EXPIRED' || sr.status === 'CLOSED' || isRequestExpired(sr.deadline, sr.extendedDeadline)) {
      return NextResponse.json({ error: 'Az ajánlati határidő lejárt, erre a megkeresésre már nem lehet ajánlatot tenni' }, { status: 400 });
    }

    // Check existing offer
    const existing = await prisma.offer.findUnique({
      where: { serviceRequestId_professionalId: { serviceRequestId, professionalId: professional.id } },
    });
    if (existing) {
      return NextResponse.json({ error: 'Már küldött ajánlatot erre az igényre' }, { status: 400 });
    }

    const offer = await prisma.offer.create({
      data: {
        serviceRequestId,
        professionalId: professional.id,
        description,
        priceNet: finalPriceNet,
        currency: sr.currency,
        priceAccounting: accPrice,
        priceTaxAdvisor: taxPrice,
        feeType: feeType || sr.feeType,
        isVatPayer: professional.isVatPayer,
        status: 'SENT',
      },
    });

    await logAudit({
      action: 'OFFER_CREATED',
      entityType: 'Offer',
      entityId: offer.id,
      userId,
    });

    // Ügyfél értesítése: új ajánlat érkezett a kérésére.
    try {
      const owner = await prisma.user.findUnique({
        where: { id: sr.userId },
        select: { email: true, name: true },
      });
      if (owner?.email) {
        const link = marketUrl(sr.originMarket, '/ugyfel');
        await sendNotificationEmail({
          notificationId: process.env.NOTIF_ID_J_AJNLAT_RKEZETT || '',
          recipientEmail: owner.email,
          subject: `Új ajánlat érkezett a kérésére – ${BRAND_NAME}`,
          body: `
            <p>Kedves ${owner.name || 'Ügyfél'}!</p>
            <p>Új ajánlat érkezett a leadott igényére a <strong>${(sr.categories ?? []).map((c) => CATEGORY_MAP[c] ?? c).join(', ')}</strong> területen.</p>
            <p>A <strong>${professional.companyName || professional.responsiblePerson || 'egy szolgáltató'}</strong> küldött ajánlatot. Az ajánlat részleteit és az elérhetőséget a vezérlőpulton tekintheti meg${link ? `: <a href="${link}">${link}</a>` : '.'}</p>
            <p>Üdvözlettel,<br/>${BRAND_NAME}</p>
          `,
        });
      }
    } catch (e) {
      console.error('New offer notification failed:', e);
    }

    return NextResponse.json({ success: true, id: offer.id });
  } catch (error: any) {
    console.error('Offer creation error:', error);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
