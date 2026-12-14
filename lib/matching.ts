import { prisma } from '@/lib/prisma';
import { sendNotificationEmail } from '@/lib/notifications';
import { CATEGORY_MAP } from '@/lib/constants';
import { isEligible, matchingCategories, type EligibilityRequest } from '@/lib/eligibility';
import { reachOf } from '@/lib/geo';
import { monthKey, priceNetFor } from '@/lib/pricing';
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
  let freeReason: string | null = inFreePeriod ? 'TRIAL' : null;
  if (!freeReason) freeReason = (await useFreeMonthCredit(prof.id, month)) ? 'CREDIT' : null;
  for (const category of categories) {
    await prisma.monthlyCharge.upsert({
      where: { professionalId_month_category: { professionalId: prof.id, month, category } },
      update: {},
      create: { professionalId: prof.id, month, category, priceNet: priceNetFor(category, prof, now), status: freeReason ? 'FREE' : 'DUE', freeReason, firstDeliveryAt: now },
    });
  }
}

/**
 * „+1 díjmentes hónap”: ha a hónap már jóváírt díjmentes hónap, vagy van fel nem használt jóváírása, a hónap minden
 * szakterületére díjmentes. A jóváírás a díjmentes időszak után, az első díjköteles hónapokban használódik fel, sorban.
 * A hónap már rögzített, még ki nem fizetett díjtételei is díjmentessé válnak.
 */
export async function useFreeMonthCredit(professionalId: string, month: string): Promise<boolean> {
  const p = await prisma.professional.findUnique({ where: { id: professionalId }, select: { freeMonths: true, referralMonths: true, articleMonths: true } });
  if (!p) return false;
  if (p.freeMonths.includes(month)) return true;
  if ((p.referralMonths ?? 0) + (p.articleMonths ?? 0) - p.freeMonths.length <= 0) return false;
  const claimed = await prisma.professional.updateMany({
    where: { id: professionalId, NOT: { freeMonths: { has: month } }, freeMonths: { equals: p.freeMonths } },
    data: { freeMonths: { push: month } },
  });
  if (!claimed.count) {
    const again = await prisma.professional.findUnique({ where: { id: professionalId }, select: { freeMonths: true } });
    return !!again?.freeMonths.includes(month);
  }
  await prisma.monthlyCharge.updateMany({ where: { professionalId, month, status: 'DUE' }, data: { status: 'FREE', freeReason: 'CREDIT' } });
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
      subject: `Figyelem: kérés, amely egyetlen szolgáltatóhoz sem jutott el – ${BRAND_NAME}`,
      body: `<p>Az alábbi új kérés(ek) a beállított feltételek alapján egyetlen szolgáltatóhoz sem jutott(ak) el:</p><ul>${rows}</ul>
        <p>Érdemes felvenni a kapcsolatot az ügyféllel (pl. a körzet bővítése, online együttműködés), vagy célzottan szolgáltatót toborozni.</p>
        <p><a href="${base}">Admin felület</a></p>`,
    });
  }
}

export async function notifyMatchingProfessionals(
  createdReqs: MatchableRequest[],
  excludeUserId: string,
) {
  if (!createdReqs.length) return;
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
    // Biztonsági háló: ha egy kérés egyetlen szolgáltatóhoz sem jut el, az admin azonnal tudjon róla.
    const reach = createdReqs.map(() => 0);
    for (const prof of professionals) {
      if (!isSubscriptionActive(prof.subscription)) continue;
      createdReqs.forEach((req, i) => { if (isEligible(req, prof)) reach[i]++; });
    }
    const unreached = createdReqs.filter((_, i) => reach[i] === 0);
    if (unreached.length) await alertAdminsUnreached(unreached).catch((e) => console.error('unreached alert failed:', e));

    for (const prof of professionals) {
      // Aki nem tud ajánlatot adni (lejárt próbaidő, nincs előfizetés), annak nem küldünk értesítést.
      if (!isSubscriptionActive(prof.subscription)) continue;
      const hits = createdReqs
        .filter((req) => isEligible(req, prof))
        .map((req) => ({ req, cats: matchingCategories(req, prof) }))
        .filter((h) => h.cats.length > 0);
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
          trialLine = `<p>Ez az első megkeresése a portálon: ezzel elindult ${months} hónapos ingyenes időszaka, amely ${endText}-ig tart.</p>`;
        }
      }
      // Díjmentes időszakban a havi díjtétel FREE; egyébként fizetendő (vagy jóváírt díjmentes hónap).
      const inFree = trialLine !== '' || isInFreePeriod(sub);
      for (const h of hits) {
        await recordDelivery(h.req, prof, h.cats, inFree).catch((e) => console.error('recordDelivery failed:', e));
      }
      await sendNotificationEmail({
        recipientEmail: email,
        market: prof.user?.market ?? prof.country,
        subject: `Új megkeresés a szakterületén – ${BRAND_NAME}`,
        body: `
          <p>Kedves ${prof.user?.name || 'Szolgáltató'}!</p>
          <p>Új ügyféligény érkezett a szakterületén: <strong>${catLabel}</strong>.</p>
          <p>A megkeresés részleteit megtekintheti és ajánlatot adhat a vezérlőpulton: <a href="${link}">${link}</a></p>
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
