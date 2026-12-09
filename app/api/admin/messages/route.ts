export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { sendNotificationEmail } from '@/lib/notifications';
import { logAudit } from '@/lib/audit';
import { BRAND_NAME } from '@/lib/brand';

// Admin replies to a professional's validation message thread.
export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).role !== 'ADMIN') {
      return NextResponse.json({ error: 'Nincs jogosultság' }, { status: 403 });
    }
    const adminId = (session.user as any).id;
    const body = await request.json();
    const professionalId = typeof body?.professionalId === 'string' ? body.professionalId : '';
    const text = typeof body?.body === 'string' ? body.body.trim() : '';
    if (!professionalId) {
      return NextResponse.json({ error: 'Hiányzó azonosító' }, { status: 400 });
    }
    if (text.length < 3) {
      return NextResponse.json({ error: 'Az üzenet túl rövid.' }, { status: 400 });
    }
    if (text.length > 2000) {
      return NextResponse.json({ error: 'Az üzenet túl hosszú (max. 2000 karakter).' }, { status: 400 });
    }

    const professional = await prisma.professional.findUnique({
      where: { id: professionalId },
      include: { user: { select: { name: true, email: true } } },
    });
    if (!professional) {
      return NextResponse.json({ error: 'Szolgáltató nem található' }, { status: 404 });
    }

    const message = await prisma.validationMessage.create({
      data: {
        professionalId,
        senderRole: 'ADMIN',
        body: text,
        readByAdmin: true,
        readByProvider: false,
      },
    });

    // Mark provider messages as read by admin.
    await prisma.validationMessage.updateMany({
      where: { professionalId, senderRole: 'PROVIDER', readByAdmin: false },
      data: { readByAdmin: true },
    });

    const escaped = text.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    await sendNotificationEmail({
      notificationId: process.env.NOTIF_ID_ADMIN_VLASZA_AZ_ELUTASTSRA ?? '',
      subject: `Válasz az elutasítással kapcsolatos üzenetére – ${BRAND_NAME}`,
      body: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
        <h2 style="color:#0f2744">Válaszoltunk az üzenetére</h2>
        <p>Kedves ${professional?.user?.name ?? 'Szolgáltató'},</p>
        <p>Az elutasítással kapcsolatos üzenetére a következő választ adtuk:</p>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:16px;margin:16px 0;white-space:pre-wrap;color:#0f2744">${escaped}</div>
        <p>A teljes beszélgetést és a további teendőket a vezérlőpultján éri el.</p>
      </div>`,
      recipientEmail: professional?.user?.email ?? '',
    });

    await logAudit({
      action: 'ADMIN_MESSAGE_SENT',
      entityType: 'Professional',
      entityId: professionalId,
      userId: adminId,
    });

    return NextResponse.json({ success: true, message });
  } catch (error: any) {
    console.error('Admin messages POST error:', error);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
