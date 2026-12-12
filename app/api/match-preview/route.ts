export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { previewMatches } from '@/lib/match-preview';

// Beküldés előtti előnézet. Csak sávot ad vissza (nincs / kevés / rendben), pontos számot nem,
// hogy a szolgáltatói létszám ne legyen kiolvasható.
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 60;
}

export async function POST(request: Request) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'ismeretlen';
  if (limited(ip)) return NextResponse.json({ error: 'Túl sok kérés' }, { status: 429 });
  const body = await request.json().catch(() => ({}));
  const session = await auth();
  const r = await previewMatches(body, (session?.user as any)?.id ?? null);
  return NextResponse.json({ groups: r.groups.map((g) => ({ categories: g.categories, band: g.band })) });
}
