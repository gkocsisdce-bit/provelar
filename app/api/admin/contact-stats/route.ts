export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { categoryLabel, contactLimitFor } from '@/lib/workflow';

// Csendes mérés: szűk-e a kérésenkénti 3 kapcsolatfelvételes korlát? Szakterületenként (kérésenként) számol.
// „Korlátba ütközött” = elfogyott a keret, és maradt még ajánlat, amellyel nem léphetett kapcsolatba.
// „Megbízás lett” = az ügyfél jelölte, VAGY a szolgáltató jelezte (és az ügyfél nem cáfolta).
type Row = {
  area: string;
  requests: number;      // legalább 1 ajánlatot kapott kérések
  contacted: number;     // ebből legalább 1 kapcsolatfelvétel
  hitLimit: number;      // elfogyott a keret
  binding: number;       // elfogyott a keret és maradt ajánlat
  bindingAwarded: number;
  bindingClosedNoAward: number;
  bindingOpen: number;
  awarded: number;       // összes kérésből megbízás lett
};

export async function GET() {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== 'ADMIN') {
    return NextResponse.json({ error: 'Nincs jogosultság' }, { status: 403 });
  }
  const reqs = await prisma.serviceRequest.findMany({
    where: { offers: { some: { status: { not: 'DRAFT' } } } },
    select: {
      id: true, categories: true, status: true, closeReason: true, originMarket: true,
      offers: { where: { status: { not: 'DRAFT' } }, select: { contactedAt: true, providerOutcome: true, clientDisputedAt: true } },
    },
  });
  const rows = new Map<string, Row>();
  const blank = (area: string): Row => ({ area, requests: 0, contacted: 0, hitLimit: 0, binding: 0, bindingAwarded: 0, bindingClosedNoAward: 0, bindingOpen: 0, awarded: 0 });
  const total = blank('Összesen');
  for (const r of reqs) {
    const area = categoryLabel(r.categories);
    const row = rows.get(area) ?? blank(area);
    rows.set(area, row);
    const limit = contactLimitFor(r.originMarket);
    const used = r.offers.filter((o) => o.contactedAt).length;
    const remaining = r.offers.length - used;
    const awarded = r.closeReason === 'AWARDED' || r.offers.some((o) => o.providerOutcome === 'YES' && !o.clientDisputedAt);
    const hit = used >= limit;
    const binding = hit && remaining > 0;
    for (const x of [row, total]) {
      x.requests++;
      if (used > 0) x.contacted++;
      if (hit) x.hitLimit++;
      if (awarded) x.awarded++;
      if (binding) {
        x.binding++;
        if (awarded) x.bindingAwarded++;
        else if (r.status === 'CLOSED') x.bindingClosedNoAward++;
        else x.bindingOpen++;
      }
    }
  }
  const list = [...rows.values()].sort((a, b) => b.requests - a.requests);
  return NextResponse.json({ rows: list, total });
}
