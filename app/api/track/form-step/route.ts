export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Névtelen lépésmérés az ajánlatkérő űrlaphoz (személyes adat nélkül): munkamenet-azonosító, lépés, mód, szakterületek.
const CATS = new Set(['ACCOUNTANT', 'TAX_ADVISOR', 'AUDITOR', 'LAWYER']);

export async function POST(request: Request) {
  try {
    const raw = await request.text();
    const b = JSON.parse(raw || '{}');
    const session = typeof b.session === 'string' ? b.session.slice(0, 64) : '';
    const step = typeof b.step === 'string' && /^[a-zA-Z]{2,30}$/.test(b.step) ? b.step : '';
    if (!session || !step) return NextResponse.json({ ok: false });
    // Ugyanabból a munkamenetből ugyanaz a lépés csak egyszer számít.
    const dup = await prisma.formStepEvent.findFirst({ where: { session, step }, select: { id: true } });
    if (!dup) {
      await prisma.formStepEvent.create({
        data: {
          session,
          step,
          idx: Number.isFinite(b.idx) ? Math.min(Math.max(0, b.idx), 50) : 0,
          total: Number.isFinite(b.total) ? Math.min(Math.max(0, b.total), 50) : 0,
          mode: b.mode === 'quick' || b.mode === 'full' ? b.mode : null,
          cats: Array.isArray(b.cats) ? b.cats.filter((c: unknown) => typeof c === 'string' && CATS.has(c)) : [],
        },
      });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
