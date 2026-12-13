import { prisma } from '@/lib/prisma';
import { sendNotificationEmail } from '@/lib/notifications';
import { CATEGORY_MAP } from '@/lib/constants';
import { isEligible, matchingCategories, type EligibilityRequest } from '@/lib/eligibility';
import { isSubscriptionActive } from '@/lib/subscription';
import { BRAND_NAME } from '@/lib/brand';
import { marketUrl } from '@/lib/markets';

/**
 * Értesíti a jóváhagyott szolgáltatókat az új megkeresésekről. A „ki kaphatja meg” szabály a
 * lib/eligibility.ts-ben van (célország, szakterület, nyelv, határon átnyúló kérés, terület).
 * Deduplikálva: egy szolgáltató egy e-mailt kap, akár több részkérésre is illik.
 */
export type MatchableRequest = EligibilityRequest;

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
      const matchedCats = new Set<string>();
      for (const req of createdReqs) {
        if (isEligible(req, prof)) matchingCategories(req, prof).forEach((c) => matchedCats.add(c));
      }
      const email = prof.user?.email;
      if (!email || matchedCats.size === 0) continue;
      const link = marketUrl(prof.user?.market ?? prof.country, '/szolgaltato');
      const catLabel = Array.from(matchedCats).map((c) => CATEGORY_MAP[c] ?? c).join(', ');
      // Az ingyenes időszak az első értesített ügyfélkéréssel indul („addig nem fizet, amíg nem kapott megkeresést”).
      let trialLine = '';
      const sub = prof.subscription;
      if (sub && sub.status === 'TRIAL' && !sub.trialStartedAt && !sub.trialEnd) {
        const now = new Date();
        const months = sub.trialMonths ?? 3;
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
  const drafts = await prisma.serviceRequest.findMany({
    where: { userId, status: 'DRAFT' },
    select: {
      id: true, targetCountry: true, originMarket: true, language: true, categories: true, remoteAccepted: true, geoScope: true, geoCounties: true,
      geoCities: true, maxDistanceKm: true, officeLocation: true,
    },
  });
  if (!drafts.length) return;
  await prisma.serviceRequest.updateMany({
    where: { userId, status: 'DRAFT' },
    data: { status: 'ACTIVE' },
  });
  const createdReqs: MatchableRequest[] = drafts.map((d: any) => ({ ...d, categories: d.categories ?? [] }));
  await notifyMatchingProfessionals(createdReqs, userId);
}
