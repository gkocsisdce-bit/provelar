import { prisma } from '@/lib/prisma';
import { sendNotificationEmail } from '@/lib/notifications';
import { CATEGORY_MAP } from '@/lib/constants';
import { isEligible, matchingCategories, type EligibilityRequest } from '@/lib/eligibility';
import { reachOf } from '@/lib/geo';
import { capFor, parseCaps, rankRecipients, type ProviderStats } from '@/lib/distribution';
import { halfPrice, monthKey, priceNetFor } from '@/lib/pricing';
import { isInFreePeriod, isSubscriptionActive } from '@/lib/subscription';
import { BRAND_NAME } from '@/lib/brand';
import { marketUrl } from '@/lib/markets';

/**
 * Értesíti a jóváhagyott szolgáltatókat az új megkeresésekről. A „ki kaphatja meg” szabály a
 * lib/eligibility.ts-ben van (célország, szakterület, nyelv, határon átnyúló kérés, terület).
 * Deduplikálva: egy szolgáltató egy e-mailt kap, akár több részkérésre is illik.
 */
export type MatchableRequest = EligibilityRequest & { id?: string; title?: string | null };

/**
 * Rögzíti, hogy a kérés eljutott a szolgáltatóhoz, és miért (ez a „Miért kapta” és a havi díj alapja), majd
 * felveszi a havi díjtételt szakterületenként (havonta legfeljebb egyszer; díjmentes időszakban FREE).
 */
export async function recordDelivery(req: MatchableRequest, prof: any, categories: string[], inFreePeriod: boolean, now = new Date()) {
  if (!req.id || !categories.length) return;
  const r = reachOf(req, prof);
  await prisma.requestDelivery.createMany({
    data: [{
      requestId: req.id, professionalId: prof.id, categories, mode: r.mode,
      distanceKm: r.distanceKm === null ? null : Math.round(r.distanceKm * 10) / 10,
      clientMaxKm: r.clientMaxKm, providerRadiusKm: r.mode === 'in_person' ? r.providerRadiusKm : null,
      clientCity: r.clientCity, providerCity: r.providerCity, createdAt: now,
    }],
    skipDuplicates: true,
  });
  const month = monthKey(now);
  const freeReason: string | null = inFreePeriod ? 'TRIAL' : null;
  const half = !freeReason && (await useHalfMonthCredit(prof.id, month));
  for (const category of categories) {
    const full = priceNetFor(category, prof, now);
    await prisma.monthlyCharge.upsert({
      where: { professionalId_month_category: { professionalId: prof.id, month, category } },
      update: {},
      create: {
        professionalId: prof.id, month, category,
        priceNet: half ? halfPrice(full) : full,
        status: freeReason ? 'FREE' : 'DUE',
        freeReason: freeReason ?? (half ? 'HALF' : null),
        firstDeliveryAt: now,
      },
    });
  }
}

/**
 * Félárú hónap (Gábor, 2026-12-16): ha a hónap már félárú, vagy van fel nem használt jóváírása (ajánlás, cikk), a hónap
 * minden szakterületének díja 50%. A jóváírások a díjmentes időszak után, az első díjköteles hónapokban használódnak fel,
 * sorban. A hónap már rögzített, még ki nem fizetett díjtételei is félárúak lesznek.
 */
export async function useHalfMonthCredit(professionalId: string, month: string): Promise<boolean> {
  const p = await prisma.professional.findUnique({ where: { id: professionalId }, select: { halfMonths: true, referralMonths: true, articleMonths: true } });
  if (!p) return false;
  if (p.halfMonths.includes(month)) return true;
  if ((p.referralMonths ?? 0) + (p.articleMonths ?? 0) - p.halfMonths.length <= 0) return false;
  const claimed = await prisma.professional.updateMany({
    where: { id: professionalId, NOT: { halfMonths: { has: month } }, halfMonths: { equals: p.halfMonths } },
    data: { halfMonths: { push: month } },
  });
  if (!claimed.count) {
    const again = await prisma.professional.findUnique({ where: { id: professionalId }, select: { halfMonths: true } });
    return !!again?.halfMonths.includes(month);
  }
  const due = await prisma.monthlyCharge.findMany({ where: { professionalId, month, status: 'DUE', freeReason: null } });
  for (const c of due) {
    await prisma.monthlyCharge.update({ where: { id: c.id }, data: { priceNet: halfPrice(c.priceNet), freeReason: 'HALF' } });
  }
  return true;
}

async function alertAdminsUnreached(reqs: MatchableRequest[]) {
  const admins = await prisma.user.findMany({ where: { role: 'ADMIN' }, select: { email: true } });
  if (!admins.length) return;
  const base = marketUrl('HU', '/admin').replace(/\/$/, '');
  const rows = reqs
    .map((r: any) => {
      const cats = (r.categories ?? []).map((c: string) => CATEGORY_MAP[c] ?? c).join(' + ');
      const where =
        r.remoteAccepted === 'online' ? 'online' :
        r.geoScope === 'DISTANCE' ? `${r.maxDistanceKm ?? '?'} km, ${r.officeLocation ?? '?'}` :
        r.geoScope === 'COUNTY' ? (r.geoCounties ?? []).join(', ') :
        r.geoScope === 'CITY' ? (r.geoCities ?? []).join(', ') : 'országos';
      return `<li>${r.title ? `<strong>${r.title}</strong> – ` : ''}${cats} (${where})</li>`;
    })
    .join('');
  for (const a of admins) {
    await sendNotificationEmail({
      recipientEmail: a.email,
      market: 'HU',
      subject: `Figyelem: ajánlatkérés, amely egyetlen szolgáltatóhoz sem jutott el – ${BRAND_NAME}`,
      body: `<p>Az alábbi új ajánlatkérés(ek) a beállított feltételek alapján egyetlen szolgáltatóhoz sem jutott(ak) el:</p><ul>${rows}</ul>
        <p>Érdemes felvenni a kapcsolatot az ügyféllel (pl. a körzet bővítése, online együttműködés), vagy célzottan szolgáltatót toborozni.</p>
        <p><a href="${base}">Admin felület</a></p>`,
    });
  }
}

/** A címzettek rangsorához: utolsó kiküldés (szakterületenként) és ajánlatadási arány az utóbbi 90 napban. */
async function loadProviderStats(ids: string[]) {
  const DAY = 24 * 60 * 60 * 1000;
  const now = Date.now();
  const [dels, offers] = await Promise.all([
    prisma.requestDelivery.findMany({
      where: { professionalId: { in: ids }, createdAt: { gte: new Date(now - 365 * DAY) } },
      select: { professionalId: true, createdAt: true, categories: true },
    }),
    prisma.offer.groupBy({ by: ['professionalId'], where: { professionalId: { in: ids }, createdAt: { gte: new Date(now - 90 * DAY) } }, _count: { _all: true } }),
  ]);
  const byProf = new Map<string, { t: number; cats: string[] }[]>();
  const recent = new Map<string, number>();
  for (const d of dels) {
    const list = byProf.get(d.professionalId) ?? [];
    list.push({ t: d.createdAt.getTime(), cats: d.categories });
    byProf.set(d.professionalId, list);
    if (d.createdAt.getTime() >= now - 90 * DAY) recent.set(d.professionalId, (recent.get(d.professionalId) ?? 0) + 1);
  }
  const offerCount = new Map(offers.map((o) => [o.professionalId, o._count._all]));
  return (req: MatchableRequest) => {
    const cats = req.categories ?? [];
    const m = new Map<string, ProviderStats>();
    for (const id of ids) {
      const last = (byProf.get(id) ?? []).filter((x) => x.cats.some((c) => cats.includes(c))).reduce((mx, x) => Math.max(mx, x.t), -Infinity);
      const n = recent.get(id) ?? 0;
      m.set(id, { lastDeliveryAt: Number.isFinite(last) ? last : null, offerRate: n > 0 ? Math.min(1, (offerCount.get(id) ?? 0) / n) : null });
    }
    return m;
  };
}

/**
 * Kiküldés: kérésenként legfeljebb N illeszkedő szolgáltató (lib/distribution: sorrend, korlát), majd szolgáltatónként egy
 * értesítő levél. A második körben (round = 2) csak azok jöhetnek, akikhez a kérés még nem jutott el.
 */
export async function notifyMatchingProfessionals(
  createdReqs: MatchableRequest[],
  excludeUserId: string,
  opts: { round?: number } = {},
) {
  if (!createdReqs.length) return;
  const round = opts.round ?? 1;
  const countries = Array.from(new Set(createdReqs.map((r) => r.targetCountry || 'HU')));
  try {
    const professionals = await prisma.professional.findMany({
      where: {
        status: 'VALIDATED',
        country: { in: countries },
        userId: { not: excludeUserId },
        user: { emailVerified: { not: null } },
      },
      include: {
        categories: true,
        subscription: true,
        user: { select: { email: true, name: true, market: true } },
      },
    });
    // Aki nem tud ajánlatot adni (nincs érvényes tagság), annak nem küldünk.
    const active = professionals.filter((p) => isSubscriptionActive(p.subscription));
    const capsRow = await prisma.appSetting.findUnique({ where: { key: 'deliveryCaps' } });
    const caps = parseCaps(capsRow?.value);
    const statsFor = await loadProviderStats(active.map((p) => p.id));

    // Kérésenként a kiválasztott címzettek.
    const selected = new Map<string, Set<string>>(); // professionalId -> kérés-indexek
    const reach = createdReqs.map(() => 0);
    for (let i = 0; i < createdReqs.length; i++) {
      const req = createdReqs[i];
      const already = req.id
        ? new Set((await prisma.requestDelivery.findMany({ where: { requestId: req.id }, select: { professionalId: true } })).map((d) => d.professionalId))
        : new Set<string>();
      const eligible = active.filter((p) => isEligible(req, p) && matchingCategories(req, p).length > 0);
      reach[i] = eligible.length;
      const candidates = eligible.filter((p) => !already.has(p.id));
      const chosen = rankRecipients(req, candidates, statsFor(req)).slice(0, capFor(req.categories ?? [], caps));
      for (const p of chosen) {
        const set = selected.get(p.id) ?? new Set<string>();
        set.add(String(i));
        selected.set(p.id, set);
      }
    }
    // Biztonsági háló: ha egy új kérés egyetlen szolgáltatóhoz sem jut el, az admin azonnal tudjon róla.
    if (round === 1) {
      const unreached = createdReqs.filter((_, i) => reach[i] === 0);
      if (unreached.length) await alertAdminsUnreached(unreached).catch((e) => console.error('unreached alert failed:', e));
    }

    for (const prof of active) {
      const idx = selected.get(prof.id);
      if (!idx) continue;
      const hits = [...idx].map((i) => createdReqs[Number(i)]).map((req) => ({ req, cats: matchingCategories(req, prof) })).filter((h) => h.cats.length > 0);
      const matchedCats = new Set<string>();
      hits.forEach((h) => h.cats.forEach((c) => matchedCats.add(c)));
      const email = prof.user?.email;
      if (!email || matchedCats.size === 0) continue;
      const link = marketUrl(prof.user?.market ?? prof.country, '/szolgaltato');
      const catLabel = Array.from(matchedCats).map((c) => CATEGORY_MAP[c] ?? c).join(', ');
      // Az ingyenes időszak az első értesített ügyfélkéréssel indul („addig nem fizet, amíg nem kapott megkeresést”).
      let trialLine = '';
      const sub = prof.subscription;
      if (sub && sub.status === 'TRIAL' && !sub.trialStartedAt && !sub.trialEnd) {
        const now = new Date();
        const months = sub.trialMonths ?? 1;
        const end = new Date(now);
        end.setMonth(end.getMonth() + months);
        const started = await prisma.subscription.updateMany({
          where: { id: sub.id, trialStartedAt: null, trialEnd: null },
          data: { trialStartedAt: now, trialEnd: end, endDate: end },
        });
        if (started.count > 0) {
          const endText = end.toLocaleDateString('hu-HU', { timeZone: 'Europe/Budapest', year: 'numeric', month: 'long', day: 'numeric' }).replace(/\.$/, '');
          trialLine = `<p>Ez az első ajánlatkérése a portálon: ezzel elindult ${months} hónapos ingyenes időszaka, amely ${endText}-ig tart.</p>`;
        }
      }
      // Díjmentes időszakban a havi díjtétel FREE; egyébként fizetendő (félárú hónapban 50%).
      const inFree = trialLine !== '' || isInFreePeriod(sub);
      for (const h of hits) {
        await recordDelivery(h.req, prof, h.cats, inFree).catch((e) => console.error('recordDelivery failed:', e));
      }
      await sendNotificationEmail({
        recipientEmail: email,
        market: prof.user?.market ?? prof.country,
        subject: `Új ajánlatkérés a szakterületén – ${BRAND_NAME}`,
        body: `
          <p>Kedves ${prof.user?.name || 'Szolgáltató'}!</p>
          <p>Új ajánlatkérés érkezett a szakterületén: <strong>${catLabel}</strong>.</p>
          <p>Az ajánlatkérés részleteit megtekintheti, és ajánlatot adhat a vezérlőpulton: <a href="${link}">${link}</a></p>
          ${trialLine}
          <p>Üdvözlettel,<br/>${BRAND_NAME}</p>
        `,
      });
    }
  } catch (e) {
    console.error('New request notification failed:', e);
  }
}

/**
 * Email-megerősítés után: a felhasználó DRAFT (megerősítésre váró) megkereséseit élesre állítja
 * és kiküldi a szóló szolgáltatói értesítéseket.
 */
export async function activatePendingRequests(userId: string) {
  const drafts = await prisma.serviceRequest.findMany({ where: { userId, status: 'DRAFT' } });
  if (!drafts.length) return;
  await prisma.serviceRequest.updateMany({
    where: { userId, status: 'DRAFT' },
    data: { status: 'ACTIVE' },
  });
  const createdReqs: MatchableRequest[] = drafts.map((d: any) => ({ ...d, categories: d.categories ?? [] }));
  await notifyMatchingProfessionals(createdReqs, userId);
}
