export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

// Forráskövetés: honnan jöttek az ajánlatkérések és a szolgáltatói regisztrációk (utolsó N nap).
export async function GET(request: Request) {
  const session = await auth();
  if ((session?.user as any)?.role !== 'ADMIN') return NextResponse.json({ error: 'Nincs jogosultság' }, { status: 403 });
  const days = Math.min(365, Math.max(1, parseInt(new URL(request.url).searchParams.get('days') ?? '30') || 30));
  const since = new Date(Date.now() - days * 86400000);
  const [reqs, pros] = await Promise.all([
    prisma.serviceRequest.groupBy({ by: ['source'], where: { createdAt: { gte: since } }, _count: { _all: true } }),
    prisma.professional.findMany({ where: { createdAt: { gte: since } }, select: { signupSource: true, status: true } }),
  ]);
  const rows = new Map<string, { source: string; requests: number; signups: number; validated: number }>();
  const row = (s: string | null) => {
    const key = s || 'ismeretlen';
    let r = rows.get(key);
    if (!r) { r = { source: key, requests: 0, signups: 0, validated: 0 }; rows.set(key, r); }
    return r;
  };
  for (const g of reqs) row(g.source).requests += g._count._all;
  for (const p of pros) {
    const r = row(p.signupSource);
    r.signups++;
    if (p.status === 'VALIDATED') r.validated++;
  }
  const list = [...rows.values()].sort((a, b) => b.requests + b.signups - (a.requests + a.signups));
  return NextResponse.json({ days, rows: list });
}
