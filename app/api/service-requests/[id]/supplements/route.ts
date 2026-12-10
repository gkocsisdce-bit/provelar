export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { currentUserId } from '@/lib/request-access';
import { categoryLabel, contactInfoError, link, mailProvider } from '@/lib/workflow';

// Az igény kiegészítése: minden ajánlattevő látja. Akik már ajánlatot adtak vagy kérdeztek,
// levelet is kapnak róla (a kiegészítés szövege nélkül – azt a portálon olvassák).
// Méltányosság: a kiegészítés után minden beküldött ajánlat egyszer újra módosítható,
// akkor is, ha az ügyfél már megnyitotta (különben a korábban megnyitottak hátrányba kerülnének).
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await currentUserId();
    if (!userId) return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    const { id } = await params;
    const sr = await prisma.serviceRequest.findUnique({ where: { id } });
    if (!sr || sr.userId !== userId) return NextResponse.json({ error: 'Igény nem található' }, { status: 404 });
    if (sr.status === 'CLOSED') return NextResponse.json({ error: 'Az igény már lezárult' }, { status: 400 });
    const body = String((await request.json())?.text ?? '').trim();
    if (body.length < 10) return NextResponse.json({ error: 'A kiegészítés legalább 10 karakter legyen' }, { status: 400 });
    if (body.length > 3000) return NextResponse.json({ error: 'A kiegészítés legfeljebb 3000 karakter lehet' }, { status: 400 });
    const err = contactInfoError(body);
    if (err) return NextResponse.json({ error: err }, { status: 400 });

    const supp = await prisma.requestSupplement.create({ data: { serviceRequestId: id, body } });
    await prisma.offer.updateMany({
      where: { serviceRequestId: id, status: { in: ['SENT', 'READ', 'CONTACTED', 'RELEASED'] } },
      data: { editUnlockedAt: new Date() },
    });
    await logAudit({ action: 'REQUEST_SUPPLEMENTED', entityType: 'ServiceRequest', entityId: id, userId });

    try {
      const [offerProfs, threadProfs] = await Promise.all([
        prisma.offer.findMany({ where: { serviceRequestId: id }, select: { professionalId: true } }),
        prisma.requestMessage.findMany({ where: { serviceRequestId: id }, select: { professionalId: true }, distinct: ['professionalId'] }),
      ]);
      const ids = Array.from(new Set([...offerProfs, ...threadProfs].map((x) => x.professionalId)));
      const profs = await prisma.professional.findMany({
        where: { id: { in: ids } },
        include: { user: { select: { name: true, email: true, market: true } } },
      });
      const withOffer = new Set(offerProfs.map((x) => x.professionalId));
      for (const p of profs) {
        await mailProvider(p, 'Az ügyfél kiegészítette az igényét', [
          `Az ügyfél kiegészítést fűzött a(z) <strong>${categoryLabel(sr.categories)}</strong> területen leadott igényéhez.`,
          ...(withOffer.has(p.id) ? ['<strong>Ajánlatát egyszer módosíthatja.</strong>'] : []),
          `A kiegészítést a vezérlőpulton, az igény részletei között olvashatja: ${link(p.user?.market ?? sr.originMarket, '/szolgaltato')}`,
        ]);
      }
    } catch (e) {
      console.error('Kiegészítési értesítés sikertelen:', e);
    }
    return NextResponse.json({ success: true, id: supp.id });
  } catch (e) {
    console.error('Supplement error:', e);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
