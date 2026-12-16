export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { marketUrl } from '@/lib/markets';
import {
  ALL_COUNTIES, clearClosedCategories, closeCounties, setCategoryOpen, countiesCoveredBy, localCountiesOf, getInviteCode, getLaunchState, isKnownCounty, openCounties, regenerateInviteCode,
} from '@/lib/launch';
import { CATEGORY_MAP } from '@/lib/constants';
import { TARGETS_KEY, parseTargets, regionTargetStatus, totalFounderSlots, validateTargets } from '@/lib/launch-targets';
import { REGIONS, REGION_COUNTIES, REGION_LABEL, regionOf, type Region } from '@/lib/regions';
import { LAUNCH_CATS, catListText, closedByMinimum } from '@/lib/launch-cats';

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
  // Regionális nyitás (Gábor, 2026-12-16): a létszám, a küszöb és a nyitás régiónként; a régió minden megyéje együtt nyílik.
  const regions = REGIONS.map((region) => {
    const counties = REGION_COUNTIES[region];
    // Helyben: a székhely a régióban. Máshol: online, országos szolgáltatóként.
    const byCat: Record<string, number> = { ACCOUNTANT: 0, TAX_ADVISOR: 0, AUDITOR: 0, LAWYER: 0 };
    let local = 0;
    let nationalOnly = 0;
    let nationalAccountants = 0;
    for (const p of pros) {
      const home = localCountiesOf(p)[0];
      if (home && regionOf(home) === region) {
        local++;
        p.categories.forEach((c) => { if (c.category in byCat) byCat[c.category]++; });
      } else if (p.categories.length > 0 && countiesCoveredBy(p).some((c) => counties.includes(c))) {
        nationalOnly++;
        if (p.categories.some((c) => c.category === 'ACCOUNTANT')) nationalAccountants++;
      }
    }
    const waiting = waitlist.filter((w) => w.role !== 'szakember' && counties.includes(w.county) && !w.notifiedAt).length;
    const target = regionTargetStatus(region, byCat, nationalAccountants, targets, (c) => CAT_SINGULAR[c] ?? CATEGORY_MAP[c] ?? c);
    const openList = counties.filter((c) => state.openCounties.includes(c));
    const open = openList.length === counties.length;
    // Nyitott régióban: a még zárt szakterületek (bármelyik megyéjében zárva). Zárt régióban: ami megnyitáskor zárva maradna.
    const closedCats = open
      ? Array.from(new Set(counties.flatMap((c) => state.closedCats[c] ?? [])))
      : closedByMinimum(target.cats);
    const opened = openList.map((c) => openedAt.get(c)).filter(Boolean) as Date[];
    return {
      region, label: REGION_LABEL[region], counties, open, partlyOpen: !open && openList.length > 0,
      openedAt: opened.length ? opened.sort((a, b) => a.getTime() - b.getTime())[0] : null,
      local, nationalOnly, byCat, waiting, target, closedCats,
    };
  });
  return {
    allOpen: state.allOpen,
    regions,
    targets,
    founderSlots: totalFounderSlots(targets),
    inviteUrl: `${marketUrl('HU', '/igeny').replace(/\/$/, '')}?meghivo=${invite}`,
    waitlist: waitlist.map((w) => ({
      email: w.email, role: w.role, county: w.county, categories: w.categories, createdAt: w.createdAt, notifiedAt: w.notifiedAt,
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
    const region = (REGIONS as readonly string[]).includes(body.region) ? (body.region as Region) : null;
    const list: string[] = action === 'openAll' ? ALL_COUNTIES : region ? REGION_COUNTIES[region] : [];
    if (!list.length) return NextResponse.json({ error: 'Nincs megadva régió' }, { status: 400 });
    // Szakmánkénti nyitás: regionális megnyitáskor a minimum alatti szakterületek zárva maradnak (Gábor, 2026-12-15/16).
    // Az országos megnyitás mindent megnyit.
    const closedFor: Record<string, string[]> = {};
    if (action === 'open' && region) {
      const snap = await snapshot();
      const row = snap.regions.find((r) => r.region === region);
      for (const c of list) closedFor[c] = row?.closedCats ?? [];
    }
    const r = await openCounties(list, admin.id ?? null, closedFor);
    if (action === 'openAll') await clearClosedCategories();
    await logAudit({ action: 'LAUNCH_OPEN', entityType: 'Launch', userId: admin.id, details: JSON.stringify({ ...r, closedFor }) });
    const stillClosed = region ? (closedFor[list[0]] ?? []) : [];
    message = r.opened.length
      ? `Megnyitva: ${action === 'openAll' ? 'az egész ország' : REGION_LABEL[region!]}.`
        + (stillClosed.length ? ` Zárva maradt: ${catListText(stillClosed)}.` : '')
        + ` Értesítés: ${r.waitlistNotified} feliratkozó, ${r.providersNotified} szolgáltató.`
      : action === 'openAll' ? 'Minden régió és szakterület nyitva.' : 'Ez a régió már nyitva volt.';
  } else if (action === 'setCategory') {
    const region = (REGIONS as readonly string[]).includes(body.region) ? (body.region as Region) : null;
    const category = body.category;
    if (!region || !(LAUNCH_CATS as readonly string[]).includes(category)) {
      return NextResponse.json({ error: 'Hibás régió vagy szakterület' }, { status: 400 });
    }
    const open = body.open === true;
    let changed = false;
    let waitlistNotified = 0;
    let providersNotified = 0;
    for (const county of REGION_COUNTIES[region]) {
      const r = await setCategoryOpen(county, category, open);
      changed = changed || r.changed;
      waitlistNotified += r.waitlistNotified;
      providersNotified += r.providersNotified;
    }
    await logAudit({ action: open ? 'LAUNCH_CATEGORY_OPEN' : 'LAUNCH_CATEGORY_CLOSE', entityType: 'Launch', userId: admin.id, details: JSON.stringify({ region, category, changed, waitlistNotified, providersNotified }) });
    message = !changed
      ? 'Nem változott semmi (a régió zárva van, vagy a szakterület már ebben az állapotban volt).'
      : open
        ? `Megnyitva: ${REGION_LABEL[region]} – ${catListText([category])}. Értesítés: ${waitlistNotified} feliratkozó, ${providersNotified} szolgáltató.`
        : `Lezárva: ${REGION_LABEL[region]} – ${catListText([category])}. A már feladott kérések futnak tovább.`;
  } else if (action === 'close') {
    const region = (REGIONS as readonly string[]).includes(body.region) ? (body.region as Region) : null;
    const list: string[] = region ? REGION_COUNTIES[region] : [];
    const n = await closeCounties(list);
    await logAudit({ action: 'LAUNCH_CLOSE', entityType: 'Launch', userId: admin.id, details: region ?? '' });
    message = n ? `Visszazárva: ${REGION_LABEL[region!]}.` : 'Nem volt mit visszazárni.';
  } else if (action === 'setTargets') {
    const err = validateTargets(body.targets);
    if (err) return NextResponse.json({ error: err }, { status: 400 });
    const value = JSON.stringify(body.targets);
    await prisma.appSetting.upsert({ where: { key: TARGETS_KEY }, update: { value }, create: { key: TARGETS_KEY, value } });
    await logAudit({ action: 'LAUNCH_TARGETS_SET', entityType: 'Launch', userId: admin.id, details: value });
    message = 'A regionális nyitási minimumok és célok (alapítói helyek) elmentve.';
  } else if (action === 'regenerateInvite') {
    await regenerateInviteCode();
    await logAudit({ action: 'LAUNCH_INVITE_REGENERATED', entityType: 'Launch', userId: admin.id });
    message = 'Új meghívó link készült; a régi már nem működik.';
  } else {
    return NextResponse.json({ error: 'Ismeretlen művelet' }, { status: 400 });
  }
  return NextResponse.json({ message, ...(await snapshot()) });
}
