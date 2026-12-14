export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

// Ajánlatkérő űrlap lemorzsolódása: lépésenként hány munkamenet jutott el oda (utolsó N nap), módonként.
const STEP_LABELS: Record<string, string> = {
  entity: 'Ki keresi', category: 'Szakterület és részletesség', clientType: 'Ügyféltípus', cooperation: 'Együttműködés', geo: 'Helyszín',
  business: 'Alapadatok', financial: 'Pénzügyi adatok', acctWork: 'Könyvelési munka', taxTask: 'Adózási feladat', auditInfo: 'Könyvvizsgálat',
  international: 'Nemzetközi', indivBusiness: 'Magánszemély adatai', indivValue: 'Ügyérték', legalArea: 'Jogi ügy', lawyerCase: 'Jogi körülmények',
  crossborder: 'Határon átnyúló', lawyerDesc: 'Leírás (ügyvéd)', description: 'Leírás', deadline: 'Határidő', review: 'Ellenőrzés',
  registration: 'Regisztráció', submitted: 'Beküldve',
};
const ORDER = Object.keys(STEP_LABELS);

export async function GET(request: Request) {
  const session = await auth();
  if ((session?.user as any)?.role !== 'ADMIN') return NextResponse.json({ error: 'Nincs jogosultság' }, { status: 403 });
  const days = Math.min(365, Math.max(1, parseInt(new URL(request.url).searchParams.get('days') ?? '30') || 30));
  const since = new Date(Date.now() - days * 86400000);
  const events = await prisma.formStepEvent.findMany({ where: { createdAt: { gte: since } }, select: { session: true, step: true, mode: true } });

  // A munkamenet módja: a legutóbb rögzített mód (az első lépéseknél még nincs).
  const modeOf = new Map<string, string>();
  for (const e of events) if (e.mode) modeOf.set(e.session, e.mode);
  const counts: Record<string, { all: number; quick: number; full: number }> = {};
  for (const e of events) {
    const c = (counts[e.step] ??= { all: 0, quick: 0, full: 0 });
    c.all++;
    const m = modeOf.get(e.session);
    if (m === 'quick') c.quick++;
    if (m === 'full') c.full++;
  }
  const steps = ORDER.filter((k) => counts[k]).map((k) => ({ key: k, label: STEP_LABELS[k], ...counts[k] }));
  return NextResponse.json({ days, sessions: new Set(events.map((e) => e.session)).size, steps });
}
