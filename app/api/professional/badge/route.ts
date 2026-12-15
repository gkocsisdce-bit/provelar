export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { marketUrl } from '@/lib/markets';
import { localCountiesOf } from '@/lib/launch-geo';
import { badgeTargets } from '@/lib/badge';

// A „Megtalál a Provelaron” jelvény céloldalai a vezérlőpult kártyájához.
export async function GET() {
  const session = await auth();
  const userId = (session?.user as any)?.id;
  if (!userId) return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
  const p = await prisma.professional.findUnique({
    where: { userId },
    select: { status: true, country: true, city: true, categories: { select: { category: true } } },
  });
  if (!p || p.status !== 'VALIDATED') return NextResponse.json({ available: false });
  const base = marketUrl(p.country, '').replace(/\/$/, '');
  const county = localCountiesOf({ city: p.city })[0] ?? null;
  return NextResponse.json({ available: true, base, targets: badgeTargets(p.categories.map((c) => c.category), county, base) });
}
