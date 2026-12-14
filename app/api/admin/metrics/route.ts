export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { monthKey, prevMonthKey } from '@/lib/pricing';

// Működési mutatók havonta, szakmánként (Gábor, 2026-12-14 – a külső elemzések javaslata):
//  kérések száma, kiküldések, aktív szolgáltatók (tényleges aktív arány), kérés → ajánlat, ajánlat → kapcsolatfelvétel,
//  megbízás (a szolgáltató visszajelzése szerint), szolgáltatói megtartás (az előző hónapban aktívak közül hányan aktívak most).
const CATS = ['ACCOUNTANT', 'TAX_ADVISOR', 'AUDITOR', 'LAWYER'] as const;
const MONTHS = 6;

export async function GET() {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== 'ADMIN') {
    return NextResponse.json({ error: 'Nincs jogosultság' }, { status: 403 });
  }
  const months: string[] = [];
  let m = monthKey();
  for (let i = 0; i < MONTHS; i++) { months.unshift(m); m = prevMonthKey(m); }
  const since = new Date(Date.now() - (MONTHS + 1) * 31 * 24 * 60 * 60 * 1000);

  const [requests, deliveries, offers, providers] = await Promise.all([
    prisma.serviceRequest.findMany({ where: { createdAt: { gte: since }, status: { not: 'DRAFT' } }, select: { id: true, createdAt: true, categories: true } }),
    prisma.requestDelivery.findMany({ where: { createdAt: { gte: since } }, select: { professionalId: true, requestId: true, createdAt: true, categories: true } }),
    prisma.offer.findMany({
      where: { createdAt: { gte: since } },
      select: { createdAt: true, status: true, contactedAt: true, providerOutcome: true, professionalId: true, serviceRequestId: true, serviceRequest: { select: { categories: true } } },
    }),
    prisma.professional.findMany({ where: { status: 'VALIDATED' }, select: { categories: { where: { acceptingRequests: true }, select: { category: true } } } }),
  ]);

  // A kérés → ajánlat arányhoz csak a kiküldési naplóban szereplő (szolgáltató, kérés) párokra adott ajánlat számít.
  const delivered = new Set(deliveries.map((d) => `${d.requestId}|${d.professionalId}`));
  const has = (cats: string[] | null | undefined, cat: string) => cat === 'ALL' || (cats ?? []).includes(cat);
  const keys = ['ALL', ...CATS];
  const activeSet = (month: string, cat: string) =>
    new Set(deliveries.filter((d) => monthKey(d.createdAt) === month && has(d.categories, cat)).map((d) => d.professionalId));

  const rows = keys.map((cat) => {
    const providersNow = cat === 'ALL' ? providers.filter((p) => p.categories.length > 0).length : providers.filter((p) => p.categories.some((c) => c.category === cat)).length;
    return {
      category: cat,
      providersNow,
      months: months.map((month) => {
        const req = requests.filter((r) => monthKey(r.createdAt) === month && has(r.categories, cat)).length;
        const del = deliveries.filter((d) => monthKey(d.createdAt) === month && has(d.categories, cat)).length;
        const active = activeSet(month, cat);
        const prevActive = activeSet(prevMonthKey(month), cat);
        const kept = [...prevActive].filter((id) => active.has(id)).length;
        const off = offers.filter((o) => monthKey(o.createdAt) === month && has(o.serviceRequest?.categories, cat));
        const contacts = off.filter((o) => o.status === 'ACCEPTED' || o.status === 'CONTACTED' || !!o.contactedAt).length;
        const won = off.filter((o) => o.providerOutcome === 'YES').length;
        return {
          month,
          requests: req,
          deliveries: del,
          activeProviders: active.size,
          activeRate: providersNow > 0 ? active.size / providersNow : null,
          offers: off.length,
          offerRate: del > 0 ? off.filter((o) => delivered.has(`${o.serviceRequestId}|${o.professionalId}`)).length / del : null,
          contacts,
          contactRate: off.length > 0 ? contacts / off.length : null,
          won,
          retention: prevActive.size > 0 ? kept / prevActive.size : null,
        };
      }),
    };
  });
  return NextResponse.json({ months, rows });
}
