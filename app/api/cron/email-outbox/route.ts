export const dynamic = 'force-dynamic';

import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { processOutbox } from '@/lib/notifications';
import { processWorkflow } from '@/lib/workflow-jobs';

// Ütemezett feladat: a szerveren 5 percenként hívja egy systemd-időzítő. Az igények életútját
// (lib/workflow-jobs.ts) és a kimenő levelek sorát is ez viszi.
// (curl -X POST -H "Authorization: Bearer $CRON_SECRET" http://127.0.0.1:3000/api/cron/email-outbox).
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET || '';
  const given = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const ok = secret.length >= 16 && given.length === secret.length
    && crypto.timingSafeEqual(Buffer.from(given), Buffer.from(secret));
  if (!ok) return NextResponse.json({ error: 'Nincs jogosultság' }, { status: 401 });
  // Előbb az igények életútja (összesítők, emlékeztetők, lezárás), utána a levelek kiküldése.
  let workflow: any = null;
  try {
    workflow = await processWorkflow();
  } catch (e) {
    console.error('Workflow hiba:', e);
  }
  const result = await processOutbox();
  return NextResponse.json({ ...result, workflow });
}
