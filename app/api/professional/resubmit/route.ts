export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { sendNotificationEmail } from '@/lib/notifications';
import { getAdminEmails } from '@/lib/admin-notify';
import { logAudit } from '@/lib/audit';
import { BRAND_NAME } from '@/lib/brand';

// Provider resubmits a previously rejected profile for re-validation.
export async function POST() {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    }
    const userId = (session.user as any).id;

    const professional = await prisma.professional.findUnique({
      where: { userId },
      include: { user: { select: { name: true, email: true } } },
    });
    if (!professional) {
      return NextResponse.json({ error: 'Nem található szolgáltatói profil' }, { status: 404 });
    }
    if (professional.status !== 'REJECTED') {
      return NextResponse.json({ error: 'Csak elutasított fiók küldhető be újra.' }, { status: 400 });
    }

    await prisma.professional.update({
      where: { id: professional.id },
      data: { status: 'PENDING_VALIDATION', resubmittedAt: new Date() },
    });
    await prisma.license.updateMany({
      where: { professionalId: professional.id },
      data: { validationResult: 'PENDING' },
    });

    // Az adminnak szánt levél az admin(ok) címére megy (korábban tévesen a szolgáltatóhoz ment).
    for (const adminEmail of await getAdminEmails()) {
      await sendNotificationEmail({
        notificationId: process.env.NOTIF_ID_SZOLGLTATI_ZENET_ELUTASTS_UTN ?? '',
        subject: `Szolgáltató újraküldte a profilját – ${BRAND_NAME}`,
        body: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
          <h2 style="color:#0f2744">Újraküldött profil jóváhagyásra</h2>
          <p><strong>${professional?.companyName || professional?.user?.name || 'Szolgáltató'}</strong> (${professional?.user?.email ?? ''}) a korábbi elutasítás után javította és újraküldte a profilját.</p>
          <p>Kérjük, ellenőrizze újra az admin vezérlőpulton.</p>
        </div>`,
        recipientEmail: adminEmail,
      });
    }

    await logAudit({
      action: 'PROFESSIONAL_RESUBMITTED',
      entityType: 'Professional',
      entityId: professional.id,
      userId,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Resubmit error:', error);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
