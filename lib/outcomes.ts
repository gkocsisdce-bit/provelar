// Megbízás-visszajelzések: ki kit bízott meg. Az ügyfél a portálra a kapcsolatfelvétel után gyakran
// nem tér vissza, ezért több úton gyűjtjük: egykattintásos link a kapcsolatfelvételi levélben, a
// szolgáltató jelzése (vezérlőpult vagy emlékeztető levél), és az ügyfél egykattintásos megerősítése.
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { marketUrl } from '@/lib/markets';
import { categoryLabel, createActionToken, mailClient } from '@/lib/workflow';

/** Egykattintásos megbízás-link az ügyfélnek egy adott ajánlatra (a megerősítő oldalra visz). */
export async function clientAwardLink(serviceRequestId: string, offerId: string, userId: string, market: string) {
  const t = await createActionToken({ kind: 'CLIENT_DECISION', serviceRequestId, offerId, userId });
  return marketUrl(market, `/d/${t}?v=${encodeURIComponent(`award:${offerId}`)}`);
}

/**
 * A szolgáltató jelzi, kapott-e megbízást. „Igen” esetén, ha az igény még nyitott, az ügyfél egy
 * kattintással megerősítheti (és ezzel le is zárul az igény) vagy cáfolhatja.
 */
export async function recordProviderOutcome(offerId: string, v: 'yes' | 'no', actorUserId: string | null) {
  const offer = await prisma.offer.findUnique({
    where: { id: offerId },
    include: {
      professional: { select: { companyName: true, user: { select: { name: true } } } },
      serviceRequest: { include: { user: { select: { id: true, name: true, email: true, market: true } } } },
    },
  });
  if (!offer || !offer.contactedAt) return { ok: false as const, error: 'Csak kapcsolatfelvétel után jelezhető' };
  const first = offer.providerOutcome !== (v === 'yes' ? 'YES' : 'NO');
  await prisma.offer.update({
    where: { id: offerId },
    data: { providerOutcome: v === 'yes' ? 'YES' : 'NO', providerOutcomeAt: new Date(), clientDisputedAt: v === 'yes' ? null : offer.clientDisputedAt },
  });
  await logAudit({ action: 'PROVIDER_OUTCOME', entityType: 'Offer', entityId: offerId, userId: actorUserId ?? undefined, details: v });

  const sr = offer.serviceRequest;
  if (v === 'yes' && first && sr.status !== 'CLOSED' && sr.user?.email) {
    const market = sr.originMarket;
    const name = offer.professional?.companyName || offer.professional?.user?.name || 'Az ajánlattevő';
    const yes = await clientAwardLink(sr.id, offer.id, sr.user.id, market);
    const t = await createActionToken({ kind: 'CLIENT_DECISION', serviceRequestId: sr.id, offerId: offer.id, userId: sr.user.id });
    const no = marketUrl(market, `/d/${t}?v=${encodeURIComponent(`deny:${offer.id}`)}`);
    try {
      await mailClient(sr.user, 'Megerősítené a megbízást?', [
        `<strong>${name}</strong> jelezte, hogy Ön megbízta a(z) <strong>${categoryLabel(sr.categories)}</strong> területen leadott igénye alapján.`,
        `Így van? <a href="${yes}">Igen, őt bíztam meg</a> · <a href="${no}">Nem</a>`,
        'Ha megerősíti, az igényt lezárjuk, a többi ajánlattevőt tájékoztatjuk, és több emlékeztetőt nem küldünk.',
      ]);
    } catch (e) {
      console.error('Megbízás-megerősítő levél sikertelen:', e);
    }
  }
  return { ok: true as const };
}
