export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { distanceKm } from '@/lib/geo';
import { ineligibilityReason } from '@/lib/eligibility';

// Lefedettségjelző (Gábor, 2026-12-14): az elmúlt 30 napban hány kérés érkezett a szolgáltató szakterületein a
// környékéről (online, vagy személyes a székhelyétől legfeljebb 50 km-re, illetve a saját körzetén belül), és ebből
// hány jutott el hozzá. Ami nem jutott el, annak okát is megmutatjuk, hogy lássa: a saját beállításai döntenek.
const DAYS = 30;
const NEAR_KM = 50;

const REASON_LABEL: Record<string, string> = {
  category: 'erre a szakterületére most nem vár ajánlatkérést',
  area: 'az online / személyes beállítása vagy a távolság miatt',
  segment: 'az ügyfélkör miatt (a profiljában nem jelölte meg)',
  legalArea: 'az ügytípus miatt (a profiljában nem jelölte meg)',
  language: 'a kérés nyelve miatt',
  foreign: 'határon átnyúló kérés miatt',
  rotation: 'a forgó elosztás szerint más illeszkedő szolgáltatókhoz jutott el (egy kérés csak korlátozott számú szolgáltatóhoz megy; legközelebb Ön kerül előbbre)',
  other: 'egyéb ok (pl. a kérés a csatlakozása vagy a díjmentes időszak előtt érkezett)',
};

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
  const userId = (session.user as any).id;
  const prof = await prisma.professional.findUnique({ where: { userId }, include: { categories: true } });
  if (!prof) return NextResponse.json({ error: 'Nem található szolgáltatói profil' }, { status: 404 });

  const since = new Date(Date.now() - DAYS * 24 * 60 * 60 * 1000);
  const qualified = prof.categories.map((c) => c.category);
  const near = Math.max(NEAR_KM, prof.inPersonRadiusKm >= 999 ? 100000 : prof.inPersonRadiusKm);
  const [requests, deliveries] = await Promise.all([
    prisma.serviceRequest.findMany({
      where: { createdAt: { gte: since }, status: { not: 'DRAFT' }, targetCountry: prof.country, categories: { hasSome: qualified }, userId: { not: userId } },
    }),
    prisma.requestDelivery.findMany({ where: { professionalId: prof.id, createdAt: { gte: since } }, select: { requestId: true } }),
  ]);
  const got = new Set(deliveries.map((d) => d.requestId));
  const nearby = requests.filter((r: any) => {
    if (r.remoteAccepted !== 'in_person') return true;
    const d = distanceKm(r.officeLocation, prof.city);
    return d !== null && d <= near;
  });
  const withLog = new Set(
    (await prisma.requestDelivery.groupBy({ by: ['requestId'], where: { requestId: { in: nearby.map((r) => r.id) } } })).map((g) => g.requestId),
  );
  const missed: Record<string, number> = {};
  for (const r of nearby) {
    if (got.has(r.id)) continue;
    const reason = ineligibilityReason(r as any, prof as any) ?? (withLog.has(r.id) ? 'rotation' : 'other');
    missed[reason] = (missed[reason] ?? 0) + 1;
  }
  return NextResponse.json({
    days: DAYS,
    nearKm: near >= 100000 ? null : near,
    nearby: nearby.length,
    received: nearby.filter((r) => got.has(r.id)).length,
    missed: Object.entries(missed).map(([reason, count]) => ({ reason, label: REASON_LABEL[reason] ?? REASON_LABEL.other, count })),
  });
}
