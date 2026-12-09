export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { sendNotificationEmail } from '@/lib/notifications';
import { BRAND_NAME } from '@/lib/brand';
import { getMarketConfig } from '@/lib/markets';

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

    if (action === 'approve') {
      // Próbaidőre jogosultság. A keret szakterületenként van (ACCOUNTANT, TAX_ADVISOR, AUDITOR, LAWYER),
      // ezért a szolgáltató szakterületei közül az első olyat használjuk, ahol még van szabad hely.
      // Újbóli jóváhagyásnál (pl. profilmódosítás után) meglévő előfizetés esetén nem foglalunk új helyet.
      const existingSub = await prisma.subscription.findUnique({ where: { professionalId } });
      const categoryOrder = ['ACCOUNTANT', 'TAX_ADVISOR', 'AUDITOR', 'LAWYER'];
      const profCategories: string[] = (professional.categories ?? [])
        .map((c: any) => c.category)
        .sort((a: string, b: string) => categoryOrder.indexOf(a) - categoryOrder.indexOf(b));
      let trialEligible = false;
      let trialCategory: string | null = null;
      if (!existingSub) {
        for (const cat of profCategories) {
          // Feltételes növelés: párhuzamos jóváhagyásnál sem lépi túl a keretet.
          const updated = await prisma.trialQuota.updateMany({
            where: { country: professional.country, category: cat, used: { lt: prisma.trialQuota.fields.maxQuota } },
            data: { used: { increment: 1 } },
          });
          if (updated.count > 0) {
            trialEligible = true;
            trialCategory = cat;
            break;
          }
        }
      }

      const trialEnd = new Date();
      trialEnd.setMonth(trialEnd.getMonth() + getMarketConfig(professional.country).trialMonths);

      await prisma.professional.update({
        where: { id: professionalId },
        data: {
          status: 'VALIDATED',
          trialEligible: trialEligible || professional.trialEligible,
          primaryCategory: trialCategory ?? professional.primaryCategory ?? profCategories[0] ?? null,
        },
      });

      // Update license validation
      await prisma.license.updateMany({
        where: { professionalId },
        data: { validationResult: 'SUCCESS', lastValidated: new Date() },
      });

      // Create subscription
      if (trialEligible) {
        await prisma.subscription.create({
          data: {
            professionalId,
            status: 'TRIAL',
            endDate: trialEnd,
            trialEnd,
          },
        });
      }

      // Send notification
      await sendNotificationEmail({
        notificationId: process.env.NOTIF_ID_SZOLGLTAT_VALIDLVA ?? '',
        subject: `Fiókja jóváhagyva – ${BRAND_NAME}`,
        body: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
          <h2 style="color:#0f2744">Fiókja jóváhagyva!</h2>
          <p>Kedves ${professional?.user?.name ?? 'Szolgáltató'},</p>
          <p>Engedélyeit ellenőriztük és fiókját jóváhagytuk.</p>
          ${trialEligible
            ? '<p><strong>3 hónapos ingyenes próbaidőszak</strong> aktiválva!</p>'
            : existingSub
              ? '<p>Profilja módosításait jóváhagytuk, a fiókja ismét aktív.</p>'
              : '<p>A próbaidős helyek a szakterületén elfogytak. Az előfizetés aktiválásával kapcsolatban hamarosan tájékoztatjuk.</p>'}
        </div>`,
        recipientEmail: professional?.user?.email ?? '',
      });

      await logAudit({
        action: 'PROFESSIONAL_APPROVED',
        entityType: 'Professional',
        entityId: professionalId,
        userId: adminId,
        details: `Trial: ${trialEligible}${trialCategory ? ` (${trialCategory})` : ''}`,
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
