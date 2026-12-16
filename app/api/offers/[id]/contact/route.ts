export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { clientLinkById } from '@/lib/login-tokens';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { currentUserId, offerOwnedByRequester } from '@/lib/request-access';
import { categoryLabel, contactLimitFor, contactLines, link, mailClient, mailProvider } from '@/lib/workflow';
import { clientAwardLink } from '@/lib/outcomes';

// Kapcsolatfelvétel: az ügyfél és a szolgáltató elérhetősége kicserélődik.
// Igényenként összesen contactLimit (alapból 3) ajánlattevővel. Egy korábban elengedett
// ajánlattevőhöz visszatérni nem számít újnak (az elérhetőséget már kicserélték).
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await currentUserId();
    if (!userId) return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    const { id } = await params;
    const offer = await offerOwnedByRequester(id, userId);
    if (!offer) return NextResponse.json({ error: 'Ajánlat nem található' }, { status: 404 });
    const sr = offer.serviceRequest;
    if (sr.status === 'CLOSED') return NextResponse.json({ error: 'Az igény már lezárult' }, { status: 400 });
    if (offer.status === 'CONTACTED') return NextResponse.json({ success: true });
    if (!['SENT', 'READ', 'RELEASED'].includes(offer.status)) {
      return NextResponse.json({ error: 'Ezzel az ajánlattal már nem lehet kapcsolatot felvenni' }, { status: 400 });
    }
    const limit = contactLimitFor(sr.originMarket);
    if (!offer.contactedAt) {
      const used = await prisma.offer.count({ where: { serviceRequestId: sr.id, contactedAt: { not: null } } });
      if (used >= limit) {
        return NextResponse.json(
          { error: `Ennél az igénynél már felhasználta mind a ${limit} kapcsolatfelvételt.` },
          { status: 400 },
        );
      }
    }
    const now = new Date();
    await prisma.offer.update({
      where: { id },
      data: { status: 'CONTACTED', contactedAt: offer.contactedAt ?? now, readAt: offer.readAt ?? now, releasedAt: null },
    });
    await logAudit({ action: 'OFFER_CONTACTED', entityType: 'Offer', entityId: id, userId });

    try {
      await mailProvider(offer.professional, 'Az ügyfél kapcsolatba lépne Önnel', [
        `Az ügyfél a(z) <strong>${categoryLabel(sr.categories)}</strong> területen leadott igényére beküldött ajánlata alapján szeretne egyeztetni Önnel.`,
        `Az ügyfél igényenként legfeljebb ${limit} ajánlattevővel léphet kapcsolatba – <strong>Ön bekerült közéjük.</strong> A végső döntést még nem hozta meg.`,
        `Az ügyfél elérhetősége:<br/>${contactLines(sr.user ?? {})}`,
        `Kérjük, vegye fel vele a kapcsolatot. Az igény és az ajánlata: ${link(offer.professional.user?.market ?? sr.originMarket, '/szolgaltato')}`,
      ]);
    } catch (e) {
      console.error('Kapcsolatfelvételi értesítés sikertelen:', e);
    }
    // Az ügyfél is levelet kap az elérhetőséggel és egy egykattintásos megbízás-linkkel: a portálra
    // a kapcsolatfelvétel után gyakran nem tér vissza, a levelét viszont előkeresi.
    if (!offer.contactedAt && sr.user?.email) {
      try {
        const awardUrl = await clientAwardLink(sr.id, offer.id, sr.user.id, sr.originMarket);
        await mailClient(sr.user, 'Az ajánlattevő elérhetősége', [
          `Kapcsolatba lépett egy ajánlattevővel a(z) <strong>${categoryLabel(sr.categories)}</strong> területen leadott igényénél. Az elérhetősége:`,
          contactLines(offer.professional.user ?? {}, offer.professional.companyName),
          `Ha megbízta, kérjük, jelezze egy kattintással: <a href="${awardUrl}">Őt bíztam meg</a>. Ezzel az igényt lezárjuk, és nem küldünk több emlékeztetőt.`,
          `Ha még dönt, nincs teendő. Az igénye és az ajánlatok: ${await clientLinkById(sr.userId, sr.originMarket, { requestId: sr.id })}`,
        ]);
      } catch (e) {
        console.error('Ügyfél kapcsolatfelvételi levele sikertelen:', e);
      }
    }
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('Offer contact error:', e);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
