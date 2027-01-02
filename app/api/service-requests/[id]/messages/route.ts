export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { clientLinkById } from '@/lib/login-tokens';
import { prisma } from '@/lib/prisma';
import { currentUserId } from '@/lib/request-access';
import { DELIVERY_LOG_START, isEligible } from '@/lib/eligibility';
import { aliasFor, categoryLabel, contactInfoError, isRevealed, link, mailClient, mailProvider } from '@/lib/workflow';

// Kérdés-válasz egy igényhez, szálanként (igény + szolgáltató). Szabályok:
//  - kérdezhet minden szolgáltató, aki az igényt megkapta (ajánlat előtt is), amíg az igény nyitott;
//  - szolgáltatónként egyszerre egy nyitott kérdés: újat csak az ügyfél válasza után küldhet;
//  - a kapcsolatfelvétel előtt elérhetőség nem küldhető (szűrő), és mindkét fél névtelen;
//  - csak szöveg, csatolmány nincs; értesítő levél a szöveg nélkül megy.

const MAX_LEN = 2000;

type Ctx = {
  sr: any;
  role: 'CLIENT' | 'PROVIDER';
  professionalId: string;
  revealed: boolean;
};

async function resolve(requestId: string, userId: string, professionalIdParam: string | null): Promise<Ctx | { error: string; status: number }> {
  const sr = await prisma.serviceRequest.findUnique({
    where: { id: requestId },
    include: { user: { select: { name: true, email: true, market: true } } },
  });
  if (!sr) return { error: 'Igény nem található', status: 404 };

  if (sr.userId === userId) {
    if (!professionalIdParam) return { error: 'Hiányzó ajánlattevő', status: 400 };
    const [offer, anyMsg] = await Promise.all([
      prisma.offer.findUnique({ where: { serviceRequestId_professionalId: { serviceRequestId: sr.id, professionalId: professionalIdParam } } }),
      prisma.requestMessage.findFirst({ where: { serviceRequestId: sr.id, professionalId: professionalIdParam } }),
    ]);
    if (!offer && !anyMsg) return { error: 'Beszélgetés nem található', status: 404 };
    return { sr, role: 'CLIENT', professionalId: professionalIdParam, revealed: !!offer && isRevealed(offer) };
  }

  const prof = await prisma.professional.findUnique({ where: { userId }, include: { categories: true } });
  if (!prof) return { error: 'Nincs jogosultsága', status: 403 };
  const offer = await prisma.offer.findUnique({
    where: { serviceRequestId_professionalId: { serviceRequestId: sr.id, professionalId: prof.id } },
  });
  if (!offer) {
    // Jóváhagyás előtt a szolgáltató nem lát ajánlatkérést (Gábor, 2027-01-02); a saját ajánlatos beszélgetése marad.
    if (prof.status !== 'VALIDATED') return { error: 'Igény nem található', status: 404 };
    // Az értesítéskor rögzített kiküldés dönt; a napló előtti, régi kéréseknél a közös szabály.
    const [mine, total] = await Promise.all([
      prisma.requestDelivery.findUnique({ where: { requestId_professionalId: { requestId: sr.id, professionalId: prof.id } } }),
      prisma.requestDelivery.count({ where: { requestId: sr.id } }),
    ]);
    const allowed = mine ? true : total > 0 || new Date(sr.createdAt).getTime() >= DELIVERY_LOG_START ? false : isEligible(sr as any, prof as any);
    if (!allowed) return { error: 'Igény nem található', status: 404 };
  }
  return { sr, role: 'PROVIDER', professionalId: prof.id, revealed: !!offer && isRevealed(offer) };
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await currentUserId();
    if (!userId) return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    const { id } = await params;
    const ctx = await resolve(id, userId, new URL(request.url).searchParams.get('p'));
    if ('error' in ctx) return NextResponse.json({ error: ctx.error }, { status: ctx.status });

    const messages = await prisma.requestMessage.findMany({
      where: { serviceRequestId: id, professionalId: ctx.professionalId },
      orderBy: { createdAt: 'asc' },
      select: { id: true, senderRole: true, body: true, createdAt: true, readAt: true },
    });
    // A másik fél üzeneteit olvasottnak jelöljük.
    const other = ctx.role === 'CLIENT' ? 'PROVIDER' : 'CLIENT';
    await prisma.requestMessage.updateMany({
      where: { serviceRequestId: id, professionalId: ctx.professionalId, senderRole: other, readAt: null },
      data: { readAt: new Date() },
    });
    const last = messages[messages.length - 1];
    // Az ügyfél bármikor írhat; a szolgáltató a kapcsolatfelvétel előtt csak az ügyfél válasza után kérdezhet újra.
    const canSend =
      ctx.sr.status !== 'CLOSED' &&
      (ctx.role === 'CLIENT' || ctx.revealed || !last || last.senderRole === 'CLIENT');
    return NextResponse.json({
      messages,
      alias: aliasFor(id, ctx.professionalId),
      revealed: ctx.revealed,
      canSend,
      waitingForClient: ctx.role === 'PROVIDER' && !ctx.revealed && last?.senderRole === 'PROVIDER',
      closed: ctx.sr.status === 'CLOSED',
    });
  } catch (e) {
    console.error('Messages GET error:', e);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await currentUserId();
    if (!userId) return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    const { id } = await params;
    const payload = await request.json().catch(() => ({}));
    const ctx = await resolve(id, userId, payload?.professionalId ?? null);
    if ('error' in ctx) return NextResponse.json({ error: ctx.error }, { status: ctx.status });
    if (ctx.sr.status === 'CLOSED') return NextResponse.json({ error: 'Az ajánlatkérés lezárult, üzenet már nem küldhető' }, { status: 400 });

    const text = String(payload?.text ?? '').trim();
    if (text.length < 2) return NextResponse.json({ error: 'Az üzenet üres' }, { status: 400 });
    if (text.length > MAX_LEN) return NextResponse.json({ error: `Az üzenet legfeljebb ${MAX_LEN} karakter lehet` }, { status: 400 });
    if (!ctx.revealed) {
      const err = contactInfoError(text);
      if (err) return NextResponse.json({ error: err }, { status: 400 });
    }

    const last = await prisma.requestMessage.findFirst({
      where: { serviceRequestId: id, professionalId: ctx.professionalId },
      orderBy: { createdAt: 'desc' },
    });
    if (ctx.role === 'PROVIDER' && !ctx.revealed && last?.senderRole === 'PROVIDER') {
      return NextResponse.json({ error: 'Az előző kérdésére még nem érkezett válasz. Új kérdést a válasz után küldhet.' }, { status: 400 });
    }

    const msg = await prisma.requestMessage.create({
      data: { serviceRequestId: id, professionalId: ctx.professionalId, senderRole: ctx.role, body: text },
    });

    // Értesítés a másik félnek – a szöveg nélkül. Ha ugyanez a fél 15 percen belül már írt, nem küldünk újat.
    const recent = last && last.senderRole === ctx.role && Date.now() - last.createdAt.getTime() < 15 * 60 * 1000;
    if (!recent) {
      try {
        const cat = categoryLabel(ctx.sr.categories);
        if (ctx.role === 'PROVIDER') {
          await mailClient(ctx.sr.user, 'Új kérdés az igényével kapcsolatban', [
            `Egy ajánlattevő (${aliasFor(id, ctx.professionalId)}) kérdést küldött a(z) <strong>${cat}</strong> területen leadott igényével kapcsolatban.`,
            `A kérdést a vezérlőpulton olvashatja és válaszolhat rá: ${await clientLinkById(ctx.sr.userId, ctx.sr.originMarket, { requestId: ctx.sr.id })}`,
          ]);
        } else {
          const prof = await prisma.professional.findUnique({
            where: { id: ctx.professionalId },
            include: { user: { select: { name: true, email: true, market: true } } },
          });
          if (prof) {
            await mailProvider(prof, 'Válasz érkezett az ügyféltől', [
              `Az ügyfél üzenetet küldött a(z) <strong>${cat}</strong> területen leadott igénnyel kapcsolatban.`,
              `Az üzenetet a vezérlőpulton olvashatja: ${link(prof.user?.market ?? ctx.sr.originMarket, '/szolgaltato')}`,
            ]);
          }
        }
      } catch (e) {
        console.error('Üzenet-értesítés sikertelen:', e);
      }
    }
    return NextResponse.json({ success: true, id: msg.id });
  } catch (e) {
    console.error('Messages POST error:', e);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
