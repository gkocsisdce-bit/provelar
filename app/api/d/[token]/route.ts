export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { closeRequest } from '@/lib/workflow';
import { recordProviderOutcome } from '@/lib/outcomes';

// Egykattintásos levél-linkek művelete (bejelentkezés nélkül, a link titkos azonosítójával).
// Csak POST-ra fut (a megerősítő oldal gombja), így a levelezők linkellenőrzői nem indítják el.
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const form = await request.formData().catch(() => null);
  const v = String(form?.get('v') ?? '');
  // Relatív átirányítás: a szerver mögött (nginx) a kérés belső címe nem a nyilvános domain.
  const back = (q: string) => new NextResponse(null, { status: 303, headers: { Location: `/d/${token}?${q}` } });
  try {
    const t = await prisma.actionToken.findUnique({ where: { id: token } });
    if (!t || t.expiresAt < new Date()) return back('err=expired');

    if (t.kind === 'PROVIDER_OUTCOME') {
      if (v !== 'yes' && v !== 'no' || !t.offerId) return back('err=bad');
      const r = await recordProviderOutcome(t.offerId, v as 'yes' | 'no', t.userId);
      if (!r.ok) return back('err=bad');
      await prisma.actionToken.update({ where: { id: token }, data: { usedAt: new Date(), result: v } });
      return back(`done=${v}`);
    }

    if (t.kind === 'CLIENT_DECISION') {
      const sr = await prisma.serviceRequest.findUnique({ where: { id: t.serviceRequestId } });
      if (!sr || sr.userId !== t.userId) return back('err=bad');
      if (sr.status === 'CLOSED') return back('err=closed');
      if (v.startsWith('deny:')) {
        // Az ügyfél cáfolja a szolgáltató által jelzett megbízást (az igény nyitva marad).
        const offerId = v.slice(5);
        const offer = await prisma.offer.findUnique({ where: { id: offerId } });
        if (!offer || offer.serviceRequestId !== sr.id) return back('err=bad');
        await prisma.offer.update({ where: { id: offerId }, data: { clientDisputedAt: new Date() } });
        await prisma.actionToken.update({ where: { id: token }, data: { usedAt: new Date(), result: v } });
        await logAudit({ action: 'CLIENT_DISPUTED_AWARD', entityType: 'Offer', entityId: offerId, userId: t.userId });
        return back('done=deny');
      }
      if (v === 'later') {
        await prisma.serviceRequest.update({ where: { id: sr.id }, data: { clientOutcome: 'LATER' } });
      } else if (v === 'none') {
        const res = await closeRequest(sr.id, 'NO_SELECTION');
        if (!res.ok) return back('err=closed');
        await prisma.serviceRequest.update({ where: { id: sr.id }, data: { clientOutcome: 'NONE' } });
      } else if (v.startsWith('award:')) {
        const offerId = v.slice(6);
        const offer = await prisma.offer.findUnique({ where: { id: offerId } });
        if (!offer || offer.serviceRequestId !== sr.id || !offer.contactedAt) return back('err=bad');
        const res = await closeRequest(sr.id, 'AWARDED', offerId);
        if (!res.ok) return back('err=closed');
      } else {
        return back('err=bad');
      }
      await prisma.actionToken.update({ where: { id: token }, data: { usedAt: new Date(), result: v } });
      await logAudit({ action: 'CLIENT_DECISION_LINK', entityType: 'ServiceRequest', entityId: sr.id, userId: t.userId, details: v });
      return back(`done=${encodeURIComponent(v.startsWith('award:') ? 'award' : v)}`);
    }
    return back('err=bad');
  } catch (e) {
    console.error('Action token error:', e);
    return back('err=server');
  }
}
