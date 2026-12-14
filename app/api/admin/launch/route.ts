export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { marketUrl } from '@/lib/markets';
import {
  ALL_COUNTIES, closeCounties, countiesCoveredBy, localCountiesOf, getInviteCode, getLaunchState, isKnownCounty, openCounties, regenerateInviteCode,
} from '@/lib/launch';
import { CATEGORY_MAP } from '@/lib/constants';
import { countyTargetStatus, parseTargets, validateTargets } from '@/lib/launch-targets';

const TARGETS_KEY = 'launchTargets';
// Számnév után egyes szám: „2 könyvelő”.
const CAT_SINGULAR: Record<string, string> = { ACCOUNTANT: 'könyvelő', TAX_ADVISOR: 'adótanácsadó', AUDITOR: 'könyvvizsgáló', LAWYER: 'ügyvéd' };
async function getTargets() {
  const row = await prisma.appSetting.findUnique({ where: { key: TARGETS_KEY } });
  return parseTargets(row?.value);
}

async function requireAdmin() {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== 'ADMIN') return null;
  return session.user as any;
}

async function snapshot() {
  const [state, openRows, waitlist, pros, invite, targets] = await Promise.all([
    getLaunchState(),
    prisma.launchCounty.findMany(),
    prisma.waitlist.findMany({ orderBy: { createdAt: 'desc' } }),
    prisma.professional.findMany({
      where: { status: 'VALIDATED', country: 'HU' },
      // Csak a kérést váró szakterületek számítanak a létszámba (Gábor, 2026-12-14).
      select: { acceptsOnline: true, inPersonRadiusKm: true, city: true, categories: { where: { acceptingRequests: true }, select: { category: true } } },
    }),
    getInviteCode(),
    getTargets(),
  ]);
  const openedAt = new Map(openRows.map((r) => [r.county, r.openedAt]));
  const counties = ALL_COUNTIES.map((county) => {
    // Helyben: a székhely megyéje. Máshol: online, országos szolgáltatóként.
    const byCat: Record<string, number> = { ACCOUNTANT: 0, TAX_ADVISOR: 0, AUDITOR: 0, LAWYER: 0 };
    let local = 0;
    let nationalOnly = 0;
    let nationalAccountants = 0;
    for (const p of pros) {
      if (localCountiesOf(p).includes(county)) {
        local++;
        p.categories.forEach((c) => { if (c.category in byCat) byCat[c.category]++; });
      } else if (p.categories.length > 0 && countiesCoveredBy(p).includes(county)) {
        nationalOnly++;
        if (p.categories.some((c) => c.category === 'ACCOUNTANT')) nationalAccountants++;
      }
    }
    const waiting = waitlist.filter((w) => w.county === county && !w.notifiedAt).length;
    const target = countyTargetStatus(county, byCat, nationalAccountants, targets, (c) => CAT_SINGULAR[c] ?? CATEGORY_MAP[c] ?? c);
    return { county, open: state.openCounties.includes(county), openedAt: openedAt.get(county) ?? null, local, nationalOnly, byCat, waiting, target };
  });
  return {
    allOpen: state.allOpen,
    counties,
    targets,
    inviteUrl: `${marketUrl('HU', '/igeny').replace(/\/$/, '')}?meghivo=${invite}`,
    waitlist: waitlist.map((w) => ({
      email: w.email, county: w.county, categories: w.categories, createdAt: w.createdAt, notifiedAt: w.notifiedAt,
    })),
  };
}

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Nincs jogosultság' }, { status: 403 });
  return NextResponse.json(await snapshot());
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Nincs jogosultság' }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const action = body?.action;
  let message = '';

  if (action === 'open' || action === 'openAll') {
    const list: string[] = action === 'openAll' ? ALL_COUNTIES : (Array.isArray(body.counties) ? body.counties.filter(isKnownCounty) : []);
    if (!list.length) return NextResponse.json({ error: 'Nincs megadva megye' }, { status: 400 });
    const r = await openCounties(list, admin.id ?? null);
    await logAudit({ action: 'LAUNCH_OPEN', entityType: 'Launch', userId: admin.id, details: JSON.stringify(r) });
    message = r.opened.length
      ? `Megnyitva: ${r.opened.length === ALL_COUNTIES.length ? 'az egész ország' : r.opened.join(', ')}. Értesítés: ${r.waitlistNotified} feliratkozó, ${r.providersNotified} szolgáltató.`
      : 'Ezek a megyék már nyitva voltak.';
  } else if (action === 'close') {
    const list: string[] = Array.isArray(body.counties) ? body.counties.filter(isKnownCounty) : [];
    const n = await closeCounties(list);
    await logAudit({ action: 'LAUNCH_CLOSE', entityType: 'Launch', userId: admin.id, details: list.join(', ') });
    message = n ? `Visszazárva: ${list.join(', ')}.` : 'Nem volt mit visszazárni.';
  } else if (action === 'setTargets') {
    const err = validateTargets(body.targets);
    if (err) return NextResponse.json({ error: err }, { status: 400 });
    const value = JSON.stringify(body.targets);
    await prisma.appSetting.upsert({ where: { key: TARGETS_KEY }, update: { value }, create: { key: TARGETS_KEY, value } });
    await logAudit({ action: 'LAUNCH_TARGETS_SET', entityType: 'Launch', userId: admin.id, details: value });
    message = 'A nyitási minimumok és célok elmentve.';
  } else if (action === 'regenerateInvite') {
    await regenerateInviteCode();
    await logAudit({ action: 'LAUNCH_INVITE_REGENERATED', entityType: 'Launch', userId: admin.id });
    message = 'Új meghívó link készült; a régi már nem működik.';
  } else {
    return NextResponse.json({ error: 'Ismeretlen művelet' }, { status: 400 });
  }
  return NextResponse.json({ message, ...(await snapshot()) });
}
