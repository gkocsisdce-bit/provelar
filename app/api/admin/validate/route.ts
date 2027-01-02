export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { isBlockedProvider } from '@/lib/provider-blocklist';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { sendNotificationEmail } from '@/lib/notifications';
import { BRAND_NAME } from '@/lib/brand';
import { creditReferral } from '@/lib/referrals';
import { decideTier, trialMonthsFor, TRIAL_NOT_STARTED_END } from '@/lib/founders';
import { regionAdjective, regionOf } from '@/lib/regions';
import { FOUNDER_PRICE_YEARS } from '@/lib/pricing';

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).role !== 'ADMIN') {
      return NextResponse.json({ error: 'Nincs jogosultság' }, { status: 403 });
    }
    const adminId = (session.user as any).id;
    const { professionalId, action, reason } = await request.json();
    const rejectionReason = typeof reason === 'string' ? reason.trim() : '';

    const professional = await prisma.professional.findUnique({
      where: { id: professionalId },
      include: { user: true, licenses: true, categories: true },
    });
    if (!professional) {
      return NextResponse.json({ error: 'Szolgáltató nem található' }, { status: 404 });
    }

    if (action === 'approve' && isBlockedProvider({ email: professional.user?.email, taxNumber: professional.taxNumber })) {
      return NextResponse.json({ error: 'A szolgáltató a tiltólistán van (függetlenségi szabályzat), nem hagyható jóvá.' }, { status: 403 });
    }

    if (action === 'approve') {
      // Ingyenes időszak: minden jóváhagyott szolgáltató kapja; alapítónak hosszabb. Nem a jóváhagyással indul,
      // hanem az első értesített ügyfélkéréssel (lib/matching.ts). Addig az előfizetés aktív, lejárat nélkül.
      // Újbóli jóváhagyásnál (pl. profilmódosítás után) a meglévő előfizetés és alapítói jelölés marad.
      const existingSub = await prisma.subscription.findUnique({ where: { professionalId } });
      const tier = professional.isFounder || professional.isEarly ? null : await decideTier(professional);
      const founder = professional.isFounder
        ? { isFounder: true, county: professional.founderCounty, region: regionOf(professional.founderCounty ?? null) }
        : { isFounder: tier?.tier === 'FOUNDER', county: tier?.county ?? null, region: tier?.region ?? null };
      const isEarly = professional.isEarly || tier?.tier === 'EARLY';

      await prisma.professional.update({
        where: { id: professionalId },
        data: {
          status: 'VALIDATED',
          trialEligible: true,
          isFounder: founder.isFounder,
          isEarly: !founder.isFounder && isEarly,
          founderCounty: founder.isFounder ? founder.county : null,
          primaryCategory: professional.primaryCategory ?? (professional.categories ?? [])[0]?.category ?? null,
        },
      });

      // Update license validation
      await prisma.license.updateMany({
        where: { professionalId },
        data: { validationResult: 'SUCCESS', lastValidated: new Date() },
      });

      if (!existingSub) {
        await prisma.subscription.create({
          data: {
            professionalId,
            status: 'TRIAL',
            endDate: TRIAL_NOT_STARTED_END,
            trialEnd: null,
            trialMonths: trialMonthsFor(founder.isFounder, professional.country),
          },
        });
      }

      // Ajánlás: egy félárú hónap az ajánlónak (egyszer, a jóváhagyáskor, ha 14 napon belül regisztrált).
      await creditReferral(professionalId).catch((e) => console.error('referral credit failed:', e));

      // Send notification
      await sendNotificationEmail({
        notificationId: process.env.NOTIF_ID_SZOLGLTAT_VALIDLVA ?? '',
        subject: `Fiókja jóváhagyva – ${BRAND_NAME}`,
        body: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
          <h2 style="color:#0f2744">Fiókja jóváhagyva!</h2>
          <p>Kedves ${professional?.user?.name ?? 'Szolgáltató'},</p>
          <p>Engedélyeit ellenőriztük és fiókját jóváhagytuk.</p>
          ${existingSub
            ? '<p>Profilja módosításait jóváhagytuk, a fiókja ismét aktív.</p>'
            : `${founder.isFounder ? `<p>Ön a ${founder.region ? regionAdjective(founder.region) : ''} <strong>alapító szolgáltatók</strong> egyike: a díjmentes időszak után ${FOUNDER_PRICE_YEARS} évig kedvezményes alapítói díjat fizet.</p>` : isEarly ? `<p>Ön a ${tier?.region ? regionAdjective(tier.region) : ''} <strong>korai csatlakozók</strong> egyike: a díjmentes időszak után az első díjköteles hónaptól 6 hónapig alapítói díjat fizet.</p>` : ''}
              <p>Díjat addig nem fizet, amíg nem kapott ajánlatkérést: <strong>${trialMonthsFor(founder.isFounder, professional.country)} hónapos ingyenes időszaka</strong>
              az első ajánlatkéréssel indul, amelyről értesítjük.</p>
              <p>Ajánlja a portált kollégáinak: minden jóváhagyott ajánlás fél havidíjat ér, két ajánlással egy teljes havidíjat megspórol. Meghívót a vezérlőpultjáról küldhet.</p>`}
        </div>`,
        recipientEmail: professional?.user?.email ?? '',
      });

      await logAudit({
        action: 'PROFESSIONAL_APPROVED',
        entityType: 'Professional',
        entityId: professionalId,
        userId: adminId,
        details: `Founder: ${founder.isFounder}, early: ${!founder.isFounder && isEarly}${founder.county ? ` (${founder.county})` : ''}`,
      });
    } else {
      await prisma.professional.update({
        where: { id: professionalId },
        data: { status: 'REJECTED', rejectionReason: rejectionReason || null },
      });

      await prisma.license.updateMany({
        where: { professionalId },
        data: { validationResult: 'FAILED', lastValidated: new Date() },
      });

      await sendNotificationEmail({
        notificationId: process.env.NOTIF_ID_SZOLGLTAT_VALIDLVA ?? '',
        subject: `Fiókjával kapcsolatban kiegészítésre van szükség – ${BRAND_NAME}`,
        body: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
          <h2 style="color:#0f2744">Fiókja jelenleg nem hagyható jóvá</h2>
          <p>Kedves ${professional?.user?.name ?? 'Szolgáltató'},</p>
          <p>Az engedélyeinek ellenőrzése során az alábbi okból nem tudtuk jóváhagyni a fiókját:</p>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:16px;margin:16px 0;white-space:pre-wrap;color:#0f2744">${rejectionReason ? rejectionReason.replace(/</g, '&lt;').replace(/>/g, '&gt;') : 'Kérjük, ellenőrizze és egészítse ki a megadott adatokat, engedélyeket és nyilvántartási számokat.'}</div>
          <p>A vezérlőpulton javíthatja a profilját és újraküldheti jóváhagyásra, illetve üzenetet is írhat nekünk az elutasítással kapcsolatban.</p>
        </div>`,
        recipientEmail: professional?.user?.email ?? '',
      });

      await logAudit({
        action: 'PROFESSIONAL_REJECTED',
        entityType: 'Professional',
        entityId: professionalId,
        userId: adminId,
        details: rejectionReason || undefined,
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Validation error:', error);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
