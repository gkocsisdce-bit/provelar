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
      await sendNotificationEmail({
        recipientEmail: email,
        market: prof.user?.market ?? prof.country,
        subject: `Új megkeresés a szakterületén – ${BRAND_NAME}`,
        body: `
          <p>Kedves ${prof.user?.name || 'Szolgáltató'}!</p>
          <p>Új ügyféligény érkezett a szakterületén: <strong>${catLabel}</strong>.</p>
          <p>A megkeresés részleteit megtekintheti és ajánlatot adhat a vezérlőpulton: <a href="${link}">${link}</a></p>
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
