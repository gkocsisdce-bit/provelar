export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { createInvite } from '@/lib/referral-invites';

// Meghívó küldése a portálról ("portal") vagy a saját levelezőből ("mailto").
export async function POST(req: Request) {
  const session = await auth();
  const userId = (session?.user as any)?.id;
  if (!userId) return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
  const p = await prisma.professional.findUnique({
    where: { userId },
    select: { id: true, status: true, country: true, companyName: true, user: { select: { email: true, name: true, market: true } } },
  });
  if (!p || p.status !== 'VALIDATED') return NextResponse.json({ error: 'Meghívót jóváhagyott fiókkal küldhet.' }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  // A meghívót a szakember a saját levelezőjéből küldi (Gábor, 2026-12-29): a portál nem küld levelet a kollégának,
  // mert az a címzett hozzájárulása nélküli reklámlevélnek minősülhetne.
  if (body?.channel !== 'mailto') {
    return NextResponse.json({ error: 'A meghívót a saját levelezőjéből küldheti el, vagy megoszthatja a meghívó linkjét.' }, { status: 400 });
  }
  const channel = 'mailto' as const;
  const r = await createInvite(p, { channel, email: body?.email, displayName: body?.displayName, message: body?.message });
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: 400 });
  return NextResponse.json(r);
}
