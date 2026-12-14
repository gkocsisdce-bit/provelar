export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hqCountyOf } from '@/lib/founders';
import { TARGET_CATS, groupOf, parseTargets } from '@/lib/launch-targets';

// Regisztráció közben: a székhely megyéjében szakterületenként hány alapítói hely van még.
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
  const county = hqCountyOf(url.searchParams.get('city'));
  const cats = (url.searchParams.get('cats') ?? '').split(',').filter((c) => (TARGET_CATS as readonly string[]).includes(c));
  if (!county || !cats.length) return NextResponse.json({ county: null, slots: [] });
  const setting = await prisma.appSetting.findUnique({ where: { key: 'launchTargets' } });
  const goal = parseTargets(setting?.value)[groupOf(county)].goal;
  const pros = await prisma.professional.findMany({
    where: { status: 'VALIDATED', categories: { some: { category: { in: cats } } } },
    select: { city: true, categories: { select: { category: true } } },
  });
  const local = pros.filter((p) => hqCountyOf(p.city) === county);
  const slots = cats.map((cat) => {
    const g = goal[TARGET_CATS.indexOf(cat as any)];
    const taken = local.filter((p) => p.categories.some((c) => c.category === cat)).length;
    return { cat, goal: g, remaining: Math.max(0, g - taken), earlyRemaining: Math.max(0, 2 * g - Math.max(taken, g)) };
  });
  return NextResponse.json({ county, slots });
}
