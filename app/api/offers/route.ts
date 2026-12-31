export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { isRequestExpired } from '@/lib/deadline';
import { isSubscriptionActive } from '@/lib/subscription';
import { ineligibilityReason } from '@/lib/eligibility';
import { offerFieldsError, offerFieldsToDb } from '@/lib/offer-fields';
import { extrasFromDb, profileExtrasError, INSURANCE_REQUIRED_CATEGORIES } from '@/lib/profile-options';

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
    const { serviceRequestId, priceNet, priceAccounting, priceTaxAdvisor, feeType } = body;

    // Strukturált ajánlat; benne elérhetőség nem lehet (kölcsönös névtelenség).
    const fieldsErr = offerFieldsError(body);
    if (fieldsErr) return NextResponse.json({ error: fieldsErr }, { status: 400 });

    const sr = await prisma.serviceRequest.findUnique({ where: { id: serviceRequestId } });
    if (!sr || sr.status === 'DRAFT') {
      return NextResponse.json({ error: 'Igény nem található' }, { status: 404 });
    }
    if (sr.userId === userId) {
      return NextResponse.json({ error: 'Saját igényére nem adhat ajánlatot' }, { status: 403 });
    }
    // Ajánlatot az adhat, akihez a kérés az értesítéskor eljutott (RequestDelivery). A kiküldési napló előtti, régi
    // kéréseknél a közös szabály (lib/eligibility) dönt.
    const [myDelivery, deliveryCount] = await Promise.all([
      prisma.requestDelivery.findUnique({ where: { requestId_professionalId: { requestId: sr.id, professionalId: professional.id } } }),
      prisma.requestDelivery.count({ where: { requestId: sr.id } }),
    ]);
    if (!myDelivery) {
      if (deliveryCount > 0) {
        return NextResponse.json({ error: 'Ez a kérés nem jutott el Önhöz, ezért nem adhat rá ajánlatot.' }, { status: 403 });
      }
      const reason = ineligibilityReason(sr as any, professional as any);
      if (reason === 'country') {
        return NextResponse.json({ error: 'Igény nem található' }, { status: 404 });
      }
      if (reason) {
        const msg: Record<string, string> = {
          category: 'Ez az igény nem az Ön szakterületére érkezett',
          language: 'Ez az igény olyan nyelven érkezett, amelyet a profiljában nem jelölt meg',
          foreign: 'Ez határon átnyúló igény, a profilja szerint ilyet nem fogad',
          area: 'Ez az igény nem az Ön elérési beállításaiba esik (online / személyes körzet)',
          segment: 'Ez az igény olyan ügyfélkörből érkezett, amelyet a profiljában nem jelölt meg',
          legalArea: 'Ez az igény olyan ügytípusba tartozik, amelyet a profiljában nem jelölt meg',
        };
        return NextResponse.json({ error: msg[reason] ?? 'Ez az igény nem az Önhöz illő feltételekkel érkezett' }, { status: 403 });
      }
    }

    // Az ügyfél a névtelen szakmai profil alapján választ: hiányos profillal nem adható ajánlat.
    const profCats = (professional.categories ?? []).map((c: any) => c.category);
    if (profileExtrasError(extrasFromDb(professional), profCats)) {
      return NextResponse.json({ error: 'Az ajánlatadáshoz előbb töltse ki a szakmai profilját (Profil szerkesztése).' }, { status: 400 });
    }
    // Könyvvizsgálói és ügyvédi igényre csak érvényes felelősségbiztosítással.
    if ((sr.categories ?? []).some((c) => INSURANCE_REQUIRED_CATEGORIES.includes(c))) {
      const exp = professional.insuranceExpiry;
      if (!professional.hasInsurance || !exp || exp.getTime() < Date.now()) {
        return NextResponse.json({ error: 'Könyvvizsgálói és ügyvédi igényre csak érvényes szakmai felelősségbiztosítással adható ajánlat. Kérjük, frissítse a kötvény adatait a profiljában.' }, { status: 400 });
      }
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
    // (A korábbi 5 perces várakozás megszűnt: a gyorsaság helyett a semleges sorrend és az
    // összesítő értesítés biztosítja, hogy ne az első ajánlat kerüljön előnybe.)

    // Lejárat ellenőrzése: a határidő napján 16:00 (Europe/Budapest) után nem lehet ajánlatot tenni.
    if (sr.status === 'EXPIRED' || sr.status === 'CLOSED' || isRequestExpired(sr.deadline, sr.extendedDeadline)) {
      return NextResponse.json({ error: 'Az ajánlattételi határidő lejárt, erre a megkeresésre már nem lehet ajánlatot tenni' }, { status: 400 });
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
        ...offerFieldsToDb(body),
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

    // Az ügyfél nem minden ajánlatról kap külön levelet: naponta legfeljebb háromszor egy
    // összesítőt (lib/workflow-jobs.ts), így nem az elsőként beérkező ajánlat kapja a figyelmét.

    return NextResponse.json({ success: true, id: offer.id });
  } catch (error: any) {
    console.error('Offer creation error:', error);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
