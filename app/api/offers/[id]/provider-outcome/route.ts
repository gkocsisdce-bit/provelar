export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { recordProviderOutcome } from '@/lib/outcomes';

// A szolgáltató a vezérlőpulton jelzi: kapott-e megbízást az ügyféltől (kapcsolatfelvétel után).
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
  const userId = (session.user as any).id;
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const v = body?.v === 'yes' ? 'yes' : body?.v === 'no' ? 'no' : null;
  if (!v) return NextResponse.json({ error: 'Érvénytelen válasz' }, { status: 400 });
  const offer = await prisma.offer.findUnique({ where: { id }, include: { professional: { select: { userId: true } } } });
  if (!offer || offer.professional.userId !== userId) return NextResponse.json({ error: 'Ajánlat nem található' }, { status: 404 });
  const r = await recordProviderOutcome(id, v, userId);
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: 400 });
  return NextResponse.json({ success: true });
}
