import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { sendNotificationEmail } from '@/lib/notifications';
import { getAdminEmails } from '@/lib/admin-notify';
import { BRAND_NAME } from '@/lib/brand';
import { appBaseUrl } from '@/lib/auth-tokens';
import { categoryLabel, mailProvider } from '@/lib/workflow';

// Betekintés az ajánlatok tartalmába (függetlenségi szabályzat, Gábor 2026-12-29).
// Az admin alapból nem látja az ajánlatok tartalmát és árát. Megnyitni csak egy nyitott hozzáférésen keresztül lehet:
//   PROVIDER_REQUEST – a szakember ügyfélszolgálati kérése, amelyben kifejezetten engedélyezi az adott EGY ajánlat
//                      megtekintését (az ügy lezárásáig, visszavonható);
//   CLIENT_REPORT    – a címzett ügyfél bejelentése (panasz, visszaélés); a szakember értesítést kap;
//   LEGAL            – jogszabályi kötelezettség (értesítés, hacsak a hatóság nem tiltja).
// Minden megtekintés naplózva; az első megtekintésről a szakember értesítést kap.

export type OfferAccessKind = 'PROVIDER_REQUEST' | 'CLIENT_REPORT' | 'LEGAL';

export const ACCESS_KIND_LABEL: Record<OfferAccessKind, string> = {
  PROVIDER_REQUEST: 'Az Ön ügyfélszolgálati kérése',
  CLIENT_REPORT: 'Az ügyfél bejelentése',
  LEGAL: 'Jogszabályi kötelezettség',
};

export const ACCESS_KIND_ADMIN_LABEL: Record<OfferAccessKind, string> = {
  PROVIDER_REQUEST: 'Szolgáltató kérése',
  CLIENT_REPORT: 'Ügyfél bejelentése',
  LEGAL: 'Jogszabályi kötelezettség',
};

export const REASON_MIN = 10;
export const REASON_MAX = 2000;

export function cleanReason(v: unknown): string | null {
  const t = typeof v === 'string' ? v.trim() : '';
  if (t.length < REASON_MIN || t.length > REASON_MAX) return null;
  return t;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function mailAdmins(subject: string, html: string) {
  const to = await getAdminEmails();
  for (const email of to) {
    await sendNotificationEmail({ recipientEmail: email, subject: `${subject} – ${BRAND_NAME}`, body: html });
  }
}

type OfferWithParties = {
  id: string;
  professional: { country?: string | null; user?: { email?: string | null; name?: string | null; market?: string | null } | null };
  serviceRequest: { categories: string[] };
};

/** Új hozzáférés létrehozása, naplózással és a szükséges értesítésekkel. */
export async function openOfferAccess(opts: {
  offer: OfferWithParties;
  kind: OfferAccessKind;
  reason: string;
  createdById: string;
  notifyProvider?: boolean;
}) {
  const { offer, kind, reason, createdById } = opts;
  const notifyProvider = kind === 'LEGAL' ? opts.notifyProvider !== false : true;
  const access = await prisma.offerAccess.create({
    data: { offerId: offer.id, kind, reason, createdById, notifyProvider },
  });
  await logAudit({ action: `OFFER_ACCESS_OPENED_${kind}`, entityType: 'Offer', entityId: offer.id, userId: createdById, details: `access=${access.id}` });

  const area = categoryLabel(offer.serviceRequest.categories);
  const adminLink = `${appBaseUrl('HU')}/admin?tab=offer-access`;
  try {
    if (kind === 'PROVIDER_REQUEST') {
      await mailAdmins('Ügyfélszolgálati kérés egy ajánlathoz', `<p>Egy szolgáltató segítséget kért egy ajánlatával kapcsolatban (${esc(area)}), és engedélyezte az ajánlat megtekintését.</p><p><strong>Üzenete:</strong><br>${esc(reason).replace(/\n/g, '<br>')}</p><p><a href="${adminLink}">Megnyitás az adminban</a></p>`);
    } else if (kind === 'CLIENT_REPORT') {
      await mailAdmins('Bejelentés egy ajánlatról', `<p>Egy ügyfél bejelentett egy neki küldött ajánlatot (${esc(area)}).</p><p><strong>A bejelentés:</strong><br>${esc(reason).replace(/\n/g, '<br>')}</p><p><a href="${adminLink}">Megnyitás az adminban</a></p>`);
      await mailProvider(offer.professional, 'Bejelentés érkezett az egyik ajánlatáról', [
        `Az ügyfél, akinek a(z) <strong>${esc(area)}</strong> területen ajánlatot küldött, bejelentést tett az ajánlattal kapcsolatban.`,
        'A bejelentés kivizsgálásához az ügyfélszolgálatunk megtekintheti ezt az egy ajánlatot. Erről a vezérlőpultján, az ajánlatnál is tájékozódhat.',
        'Ha szeretné elmondani az álláspontját, válaszoljon erre a levélre.',
      ]);
    } else if (notifyProvider) {
      await mailProvider(offer.professional, 'Hatósági megkeresés egy ajánlatával kapcsolatban', [
        `Jogszabályi kötelezettség miatt az ügyfélszolgálatunk megtekintheti a(z) <strong>${esc(area)}</strong> területen küldött egyik ajánlatát.`,
        'Erről a vezérlőpultján, az ajánlatnál is tájékozódhat. Kérdés esetén válaszoljon erre a levélre.',
      ]);
    }
  } catch (e) {
    console.error('Betekintési értesítés sikertelen:', e);
  }
  return access;
}

/** Az admin megtekintése: naplóz, és az első megtekintésről értesíti a szakembert (ha engedélyezett). */
export async function recordAccessView(accessId: string, adminUserId: string) {
  const access = await prisma.offerAccess.findUnique({
    where: { id: accessId },
    include: { offer: { include: { serviceRequest: { select: { categories: true } }, professional: { include: { user: { select: { name: true, email: true, market: true } } } } } } },
  });
  if (!access || access.closedAt) return null;
  await prisma.offerAccessView.create({ data: { accessId, adminUserId } });
  await logAudit({ action: 'OFFER_ACCESS_VIEWED', entityType: 'Offer', entityId: access.offerId, userId: adminUserId, details: `access=${accessId}` });
  if (access.notifyProvider && !access.providerNotifiedAt) {
    await prisma.offerAccess.update({ where: { id: accessId }, data: { providerNotifiedAt: new Date() } });
    try {
      await mailProvider(access.offer.professional, 'Megtekintettük az egyik ajánlatát', [
        `Az ügyfélszolgálatunk megtekintette a(z) <strong>${esc(categoryLabel(access.offer.serviceRequest.categories))}</strong> területen küldött egyik ajánlatát.`,
        `Ok: ${esc(ACCESS_KIND_LABEL[access.kind as OfferAccessKind] ?? access.kind)}.`,
        'Minden megtekintést naplózunk; a részleteket a vezérlőpultján, az ajánlatnál látja.',
      ]);
    } catch (e) {
      console.error('Megtekintési értesítés sikertelen:', e);
    }
  }
  return access;
}

/** A szakember vagy az admin lezárja a hozzáférést. */
export async function closeOfferAccess(accessId: string, by: 'PROVIDER' | 'ADMIN', userId: string) {
  const access = await prisma.offerAccess.update({ where: { id: accessId }, data: { closedAt: new Date(), closedBy: by } });
  await logAudit({ action: `OFFER_ACCESS_CLOSED_${by}`, entityType: 'Offer', entityId: access.offerId, userId, details: `access=${accessId}` });
  return access;
}

/** A szakembernek mutatott lista: ki, mikor, miért fért hozzá az ajánlatához. LEGAL tiltott értesítéssel nem látszik. */
export async function accessesForProvider(offerId: string) {
  const rows = await prisma.offerAccess.findMany({
    where: { offerId, OR: [{ kind: { not: 'LEGAL' } }, { notifyProvider: true }] },
    orderBy: { createdAt: 'desc' },
    include: { views: { select: { createdAt: true }, orderBy: { createdAt: 'asc' } } },
  });
  return rows.map((a) => ({
    id: a.id,
    kind: a.kind,
    label: ACCESS_KIND_LABEL[a.kind as OfferAccessKind] ?? a.kind,
    createdAt: a.createdAt,
    closedAt: a.closedAt,
    closedBy: a.closedBy,
    canRevoke: a.kind === 'PROVIDER_REQUEST' && !a.closedAt,
    views: a.views.map((v) => v.createdAt),
  }));
}
