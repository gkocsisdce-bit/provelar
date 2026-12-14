export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { sendNotificationEmail } from '@/lib/notifications';
import { marketUrl } from '@/lib/markets';
import { BRAND_NAME } from '@/lib/brand';

// Az ügyfél jelzi, hogy egy ajánlattevő a választása előtt a portálon kívül megkereste (ÁSZF 6. pont).
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const userId = (session?.user as any)?.id;
  if (!userId) return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
  const { id } = await params;
  const sr = await prisma.serviceRequest.findUnique({ where: { id }, select: { id: true, userId: true, categories: true } });
  if (!sr || sr.userId !== userId) return NextResponse.json({ error: 'Igény nem található' }, { status: 404 });
  const body = await request.json().catch(() => ({}));
  const note = String(body?.note ?? '').trim().slice(0, 2000);
  if (note.length < 5) return NextResponse.json({ error: 'Kérjük, írja le röviden, ki és hogyan kereste meg.' }, { status: 400 });

  await logAudit({ action: 'DIRECT_CONTACT_REPORTED', entityType: 'ServiceRequest', entityId: id, userId, details: note.slice(0, 500) });
  const admins = await prisma.user.findMany({ where: { role: 'ADMIN' }, select: { email: true } });
  const esc = (t: string) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c] as string);
  for (const a of admins) {
    if (!a.email) continue;
    await sendNotificationEmail({
      recipientEmail: a.email,
      subject: `Bejelentés: közvetlen megkeresés a választás előtt – ${BRAND_NAME}`,
      body: `<p>Egy ügyfél jelezte, hogy egy ajánlattevő a választása előtt a portálon kívül megkereste.</p>
        <p>Igény: ${id} (${sr.categories.join(', ')})</p>
        <p>Az ügyfél leírása:<br/>${esc(note).replace(/\n/g, '<br/>')}</p>
        <p><a href="${marketUrl('HU', '/admin')}">Admin felület</a></p>`,
    }).catch((e) => console.error('report mail failed:', e));
  }
  return NextResponse.json({ ok: true });
}
