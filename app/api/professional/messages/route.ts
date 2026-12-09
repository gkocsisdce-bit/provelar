export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { sendNotificationEmail } from '@/lib/notifications';
import { getAdminEmails } from '@/lib/admin-notify';
import { logAudit } from '@/lib/audit';
import { BRAND_NAME } from '@/lib/brand';

// Provider fetches their validation message thread (and marks admin messages as read).
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    }
    const userId = (session.user as any).id;
    const professional = await prisma.professional.findUnique({ where: { userId } });
    if (!professional) {
      return NextResponse.json({ error: 'Nem található szolgáltatói profil' }, { status: 404 });
    }

    const messages = await prisma.validationMessage.findMany({
      where: { professionalId: professional.id },
      orderBy: { createdAt: 'asc' },
    });

    // Mark admin messages as read by the provider.
    await prisma.validationMessage.updateMany({
      where: { professionalId: professional.id, senderRole: 'ADMIN', readByProvider: false },
      data: { readByProvider: true },
    });

    return NextResponse.json({ messages });
  } catch (error: any) {
    console.error('Provider messages GET error:', error);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}

// Provider sends a message (dispute / question) to the admin.
export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    }
    const userId = (session.user as any).id;
    const body = await request.json();
    const text = typeof body?.body === 'string' ? body.body.trim() : '';
    if (text.length < 3) {
      return NextResponse.json({ error: 'Az üzenet túl rövid.' }, { status: 400 });
    }
    if (text.length > 2000) {
      return NextResponse.json({ error: 'Az üzenet túl hosszú (max. 2000 karakter).' }, { status: 400 });
    }

    const professional = await prisma.professional.findUnique({
      where: { userId },
      include: { user: { select: { name: true, email: true } } },
    });
    if (!professional) {
      return NextResponse.json({ error: 'Nem található szolgáltatói profil' }, { status: 404 });
    }

    const message = await prisma.validationMessage.create({
      data: {
        professionalId: professional.id,
        senderRole: 'PROVIDER',
        body: text,
        readByAdmin: false,
        readByProvider: true,
      },
    });

    const escaped = text.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    // Az adminnak szánt levél az admin(ok) címére megy (korábban tévesen a szolgáltatóhoz ment).
    for (const adminEmail of await getAdminEmails()) {
      await sendNotificationEmail({
        notificationId: process.env.NOTIF_ID_SZOLGLTATI_ZENET_ELUTASTS_UTN ?? '',
        subject: `Új szolgáltatói üzenet (elutasítás után) – ${BRAND_NAME}`,
        body: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
          <h2 style="color:#0f2744">Új üzenet egy elutasított szolgáltatótól</h2>
          <p><strong>${professional?.companyName || professional?.user?.name || 'Szolgáltató'}</strong> (${professional?.user?.email ?? ''}) üzenetet küldött:</p>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:16px;margin:16px 0;white-space:pre-wrap;color:#0f2744">${escaped}</div>
          <p>Válaszoljon az admin vezérlőpulton a szolgáltató adatlapjáról.</p>
        </div>`,
        recipientEmail: adminEmail,
        replyTo: professional?.user?.email ?? undefined,
      });
    }

    await logAudit({
      action: 'PROFESSIONAL_MESSAGE_SENT',
      entityType: 'Professional',
      entityId: professional.id,
      userId,
    });

    return NextResponse.json({ success: true, message });
  } catch (error: any) {
    console.error('Provider messages POST error:', error);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
