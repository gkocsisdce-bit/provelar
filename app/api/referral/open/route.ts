export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { recordOpen } from '@/lib/referral-invites';

// A meghívó link megnyitása (a regisztrációs oldal jelzi, böngészőnként egyszer). A fogadóoldal adatait adja vissza.
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const info = await recordOpen(body?.code, body?.m, body?.count !== false).catch(() => null);
  return NextResponse.json(info ?? {});
}
