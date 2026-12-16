export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hqCountyOf } from '@/lib/founders';
import { isKnownCounty } from '@/lib/launch';
import { isSubscriptionActive } from '@/lib/subscription';
import { countyAvailability } from '@/lib/county-availability';
import { REGION_LABEL } from '@/lib/regions';

// Beküldés előtt (személyes kérésnél): van-e a megyében személyes munkát vállaló szakember a kért szakterületeken.
// Csak szakterület-neveket ad vissza, létszámot nem.
const CATS = ['ACCOUNTANT', 'TAX_ADVISOR', 'AUDITOR', 'LAWYER'];
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 30;
}

export async function GET(request: Request) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'ismeretlen';
  if (limited(ip)) return NextResponse.json({ error: 'Túl sok kérés' }, { status: 429 });
  const url = new URL(request.url);
  const county = url.searchParams.get('county');
  const cats = (url.searchParams.get('cats') ?? '').split(',').filter((c) => CATS.includes(c));
  if (!isKnownCounty(county) || !cats.length) return NextResponse.json({ region: null, regionLabel: null, missingInCounty: [], missingInRegion: [] });
  const pros = await prisma.professional.findMany({
    where: { status: 'VALIDATED', country: 'HU', inPersonRadiusKm: { gt: 0 }, categories: { some: { category: { in: cats }, acceptingRequests: true } } },
    select: { city: true, subscription: true, categories: { where: { acceptingRequests: true }, select: { category: true } } },
  });
  const profs = pros
    .filter((p) => isSubscriptionActive(p.subscription))
    .map((p) => ({ county: hqCountyOf(p.city), cats: p.categories.map((c) => c.category) }));
  const a = countyAvailability(county, cats, profs);
  return NextResponse.json({ ...a, regionLabel: a.region ? REGION_LABEL[a.region] : null });
}
