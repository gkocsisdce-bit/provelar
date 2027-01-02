import { createHash, randomBytes } from 'node:crypto';
import { clientLinkById } from '@/lib/login-tokens';
import { prisma } from '@/lib/prisma';
import { getOfferCutoff } from '@/lib/deadline';
import { findCredentialType } from '@/lib/credentials';
import { CATEGORY_MAP } from '@/lib/constants';
import { BRAND_NAME } from '@/lib/brand';
import { getMarketConfig, marketUrl } from '@/lib/markets';
import { contactInfoKind } from '@/lib/contact-filter';
import { segmentLabels, teamSizeLabel } from '@/lib/profile-options';
import { sendNotificationEmail } from '@/lib/notifications';

// ─────────────────────────────────────────────────────────────────────────────
// Az igény és az ajánlatok életútja
//
//  Ajánlattételi szakasz – az ajánlattételi határidő napján 16:00-ig (Budapest).
//  Döntési szakasz      – utána DECISION_DAYS napig (egyszer meghosszabbítható ugyanennyivel).
//                          Emlékeztetők: a szakasz REMINDER_DAYS napjain.
//  Lezárás              – megbízás (AWARDED), választás nélkül (NO_SELECTION), vagy a döntési
//                          szakasz végén automatikusan (AUTO_TIMEOUT).
//
//  Ajánlat: SENT → READ → CONTACTED (kapcsolatfelvétel) → ACCEPTED / RELEASED / DECLINED
//
//  Kölcsönös névtelenség: az ügyfél a szolgáltató nevét és elérhetőségét, a szolgáltató az
//  ügyfélét csak a kapcsolatfelvétel után látja. Igényenként összesen contactLimit (alapból 3)
//  ajánlattevővel lehet kapcsolatba lépni; az elengedés nem ad vissza helyet. Megbízni csak
//  olyat lehet, akivel volt kapcsolatfelvétel (az elengedettet is).
// ─────────────────────────────────────────────────────────────────────────────

export const DECISION_DAYS = 30;
export const REMINDER_DAYS = [7, 14, 21, 29];
/** Igényenként ennyi ajánlattevővel léphet kapcsolatba az ügyfél (piaconként állítható). */
export function contactLimitFor(market: string | null | undefined): number {
  const n = getMarketConfig(market).contactLimitPerRequest;
  return Number.isFinite(n) && n > 0 ? n : 3;
}
const DAY = 24 * 60 * 60 * 1000;

export type Phase = 'OFFERS' | 'DECISION' | 'CLOSED';

type ReqLike = {
  id: string;
  status: string;
  deadline: Date | null;
  extendedDeadline: Date | null;
  decisionDeadline?: Date | null;
  closedAt?: Date | null;
};

export function offerCutoff(r: ReqLike): Date | null {
  return getOfferCutoff(r.deadline, r.extendedDeadline);
}

/** A döntési szakasz vége (ha nincs eltárolva, az ajánlattételi zárástól számított 30 nap). */
export function decisionDeadlineOf(r: ReqLike): Date | null {
  if (r.decisionDeadline) return new Date(r.decisionDeadline);
  const cutoff = offerCutoff(r);
  return cutoff ? new Date(cutoff.getTime() + DECISION_DAYS * DAY) : null;
}

export function phaseOf(r: ReqLike, now = new Date()): Phase {
  if (r.status === 'CLOSED') return 'CLOSED';
  const cutoff = offerCutoff(r);
  if (cutoff && now.getTime() >= cutoff.getTime()) return 'DECISION';
  return 'OFFERS';
}

/** Az ajánlattevő elérhetősége és neve ki van-e már cserélve (kapcsolatfelvétel vagy megbízás). */
export function isRevealed(offer: { status: string; contactedAt?: Date | null }): boolean {
  return offer.status === 'ACCEPTED' || offer.status === 'CONTACTED' || !!offer.contactedAt;
}

/** Stabil, semleges álnév egy szolgáltatóhoz egy adott igényen belül (pl. „Ajánlattevő 7F3K”). */
export function aliasFor(serviceRequestId: string, professionalId: string): string {
  const h = createHash('sha256').update(`${serviceRequestId}:${professionalId}`).digest();
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 4; i++) s += chars[h[i] % chars.length];
  return `Ajánlattevő ${s}`;
}

/** Semleges sorrend: nem az érkezés szerint, hanem egy igényenként állandó keverés szerint. */
export function neutralSortKey(serviceRequestId: string, professionalId: string): string {
  return createHash('sha256').update(`order:${serviceRequestId}:${professionalId}`).digest('hex');
}

export { contactInfoKind, contactInfoError } from '@/lib/contact-filter';

// ── Egykattintásos linkek ────────────────────────────────────────────────────
export async function createActionToken(data: {
  kind: 'CLIENT_DECISION' | 'PROVIDER_OUTCOME';
  serviceRequestId: string;
  offerId?: string | null;
  userId: string;
  validDays?: number;
}): Promise<string> {
  const id = randomBytes(32).toString('hex');
  await prisma.actionToken.create({
    data: {
      id,
      kind: data.kind,
      serviceRequestId: data.serviceRequestId,
      offerId: data.offerId ?? null,
      userId: data.userId,
      expiresAt: new Date(Date.now() + (data.validDays ?? 60) * DAY),
    },
  });
  return id;
}

// ── Megjelenítés ─────────────────────────────────────────────────────────────
export function categoryLabel(categories: string[] | null | undefined): string {
  return (categories ?? []).map((c) => CATEGORY_MAP[c] ?? c).join(', ');
}

/** Az ügyfélnek mutatott szolgáltatói adatok: névtelen, amíg nincs kapcsolatfelvétel. */
export function providerViewForClient(
  serviceRequestId: string,
  offer: { status: string; contactedAt?: Date | null; professionalId: string },
  prof: any,
  country = 'HU',
) {
  const revealed = isRevealed(offer);
  const credentials = (prof?.licenses ?? [])
    .filter((l: any) => l.validationResult === 'SUCCESS')
    .map((l: any) => findCredentialType(country, l.licenseType)?.label ?? l.licenseType);
  const insuranceValid = !!prof?.hasInsurance && !!prof?.insuranceExpiry && new Date(prof.insuranceExpiry).getTime() > Date.now();
  // A bemutatkozás névtelenül is látszik – régi, szűrés előtti szövegnél elrejtjük, ha elérhetőséget tartalmaz.
  const intro = prof?.introText && (revealed || !contactInfoKind(prof.introText)) ? prof.introText : null;
  const base = {
    alias: aliasFor(serviceRequestId, offer.professionalId),
    revealed,
    city: prof?.city ?? null,
    verified: prof?.status === 'VALIDATED',
    credentials: Array.from(new Set(credentials)),
    isVatPayer: !!prof?.isVatPayer,
    yearsInPractice: prof?.yearsInPractice ?? null,
    teamSize: teamSizeLabel(prof?.teamSize),
    focusAreas: prof?.focusAreas ?? [],
    industries: prof?.industries ?? [],
    clientSegments: segmentLabels(prof?.clientSegments),
    insurance: insuranceValid ? { perClaim: prof.coveragePerClaim ?? null, annual: prof.coverageAnnual ?? null } : null,
    introText: intro,
  };
  if (!revealed) return base;
  return {
    ...base,
    companyName: prof?.companyName ?? null,
    name: prof?.user?.name ?? prof?.responsiblePerson ?? null,
    email: prof?.user?.email ?? null,
    phone: prof?.user?.phone ?? null,
    website: prof?.website ?? null,
    servicesDescription: prof?.servicesDescription ?? null,
    logoPath: prof?.logoIsPublic ? prof?.logoPath ?? null : null,
  };
}

/** A szolgáltatói adatok lekérdezéséhez (névtelen nézethez is ez kell, a szűrés utána történik). */
export const PROFESSIONAL_FOR_CLIENT = {
  select: {
    id: true,
    status: true,
    city: true,
    isVatPayer: true,
    companyName: true,
    responsiblePerson: true,
    website: true,
    introText: true,
    servicesDescription: true,
    logoPath: true,
    logoIsPublic: true,
    licenses: { select: { licenseType: true, validationResult: true } },
    yearsInPractice: true,
    teamSize: true,
    focusAreas: true,
    industries: true,
    clientSegments: true,
    hasInsurance: true,
    coveragePerClaim: true,
    coverageAnnual: true,
    insuranceExpiry: true,
    user: { select: { name: true, email: true, phone: true } },
  },
} as const;

// ── Levelek ──────────────────────────────────────────────────────────────────
function wrap(greeting: string, paragraphs: string[]): string {
  return `<p>${greeting}</p>${paragraphs.map((p) => `<p>${p}</p>`).join('')}<p>Üdvözlettel,<br/>${BRAND_NAME}</p>`;
}

export function link(market: string | null | undefined, path: string): string {
  const url = marketUrl(market, path);
  return `<a href="${url}">${url}</a>`;
}

function contactLines(u: { name?: string | null; email?: string | null; phone?: string | null }, company?: string | null): string {
  return [
    company ? `Cég: ${company}` : '',
    u.name ? `Név: ${u.name}` : '',
    u.email ? `E-mail: ${u.email}` : '',
    u.phone ? `Telefon: ${u.phone}` : '',
  ]
    .filter(Boolean)
    .join('<br/>');
}

export async function mailProvider(
  prof: { user?: { email?: string | null; name?: string | null; market?: string | null } | null; country?: string | null },
  subject: string,
  paragraphs: string[],
) {
  const email = prof?.user?.email;
  if (!email) return;
  await sendNotificationEmail({
    recipientEmail: email,
    market: prof.user?.market ?? prof.country ?? 'HU',
    subject: `${subject} – ${BRAND_NAME}`,
    body: wrap(`Kedves ${prof.user?.name || 'Szolgáltató'}!`, paragraphs),
  });
}

export async function mailClient(
  user: { email?: string | null; name?: string | null; market?: string | null } | null,
  subject: string,
  paragraphs: string[],
) {
  if (!user?.email) return;
  await sendNotificationEmail({
    recipientEmail: user.email,
    market: user.market ?? 'HU',
    subject: `${subject} – ${BRAND_NAME}`,
    body: wrap(`Kedves ${user.name || 'Ügyfél'}!`, paragraphs),
  });
}

export { contactLines };

// ── Lezárás (közös: megbízás, választás nélkül, automatikus) ────────────────
/**
 * Lezárja az igényt. Megbízásnál az `awardedOfferId` ajánlat ACCEPTED lesz; minden más nyitott
 * ajánlat DECLINED. A nem nyertes szolgáltatók tényszerű, semleges levelet kapnak; akikkel az
 * ügyfél kapcsolatban volt, azok egy „Kapott megbízást?” kérdést is (egykattintásos link).
 */
export async function closeRequest(
  serviceRequestId: string,
  reason: 'AWARDED' | 'NO_SELECTION' | 'AUTO_TIMEOUT',
  awardedOfferId?: string,
): Promise<{ ok: boolean; error?: string }> {
  const sr = await prisma.serviceRequest.findUnique({
    where: { id: serviceRequestId },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true, market: true } },
      offers: { include: { professional: { include: { user: { select: { name: true, email: true, phone: true, market: true } } } } } },
    },
  });
  if (!sr) return { ok: false, error: 'Igény nem található' };
  if (sr.status === 'CLOSED') return { ok: false, error: 'Ez az igény már lezárult' };
  if (reason === 'AWARDED') {
    const aw = sr.offers.find((o) => o.id === awardedOfferId);
    if (!aw) return { ok: false, error: 'Ajánlat nem található' };
    if (!aw.contactedAt) return { ok: false, error: 'Megbízni csak olyan ajánlattevőt lehet, akivel előbb kapcsolatba lépett' };
  }

  const now = new Date();
  // Versenyhelyzet ellen: csak akkor zárunk, ha még nyitott (egyszerre két kattintás).
  const closed = await prisma.serviceRequest.updateMany({
    where: { id: sr.id, status: { not: 'CLOSED' } },
    data: { status: 'CLOSED', closedAt: now, closeReason: reason },
  });
  if (closed.count === 0) return { ok: false, error: 'Ez az igény már lezárult' };

  if (reason === 'AWARDED' && awardedOfferId) {
    await prisma.offer.update({ where: { id: awardedOfferId }, data: { status: 'ACCEPTED', acceptedAt: now } });
  }
  await prisma.offer.updateMany({
    where: { serviceRequestId: sr.id, id: awardedOfferId ? { not: awardedOfferId } : undefined, status: { in: ['SENT', 'READ', 'CONTACTED', 'RELEASED'] } },
    data: { status: 'DECLINED' },
  });

  const cat = categoryLabel(sr.categories);
  const market = sr.originMarket;
  for (const o of sr.offers) {
    try {
      if (o.id === awardedOfferId) {
        await mailProvider(o.professional, 'Megbízást kapott', [
          `Jó hírünk van: a(z) <strong>${cat}</strong> területen leadott ajánlatkérésre az ügyfél Önt választotta.`,
          `Az ügyfél elérhetősége:<br/>${contactLines(sr.user ?? {})}`,
          `Kérjük, vegye fel vele a kapcsolatot a megbízás részleteinek egyeztetéséhez. Vezérlőpult: ${link(o.professional?.user?.market ?? market, '/szolgaltato')}`,
        ]);
        continue;
      }
      const wasContacted = !!o.contactedAt && !o.providerOutcome; // aki már jelezte, azt nem kérdezzük újra
      const outcomeLinks = wasContacted
        ? await (async () => {
            const t = await createActionToken({ kind: 'PROVIDER_OUTCOME', serviceRequestId: sr.id, offerId: o.id, userId: o.professional.userId });
            const base = marketUrl(o.professional?.user?.market ?? market, `/d/${t}`);
            return `Egy kérdés, ha van egy perce: <strong>kapott megbízást ettől az ügyféltől?</strong> ` +
              `<a href="${base}?v=yes">Igen</a> · <a href="${base}?v=no">Nem</a>`;
          })()
        : '';
      const text =
        reason === 'AWARDED'
          ? `Tájékoztatjuk, hogy a(z) <strong>${cat}</strong> területen leadott ajánlatkérésre az ügyfél egy másik ajánlatot választott, így az ajánlatkérés lezárult.`
          : `Tájékoztatjuk, hogy a(z) <strong>${cat}</strong> területen leadott ajánlatkérést lezártuk. Az ügyfél a portálon nem jelölt meg választást.`;
      await mailProvider(o.professional, 'Az ajánlatkérés lezárult', [
        text,
        ...(outcomeLinks ? [outcomeLinks] : []),
        'Köszönjük, hogy ajánlatot adott.',
      ]);
    } catch (e) {
      console.error('Lezárási értesítés sikertelen:', e);
    }
  }

  if (reason === 'AUTO_TIMEOUT') {
    try {
      await mailClient(sr.user, 'Igényét lezártuk', [
        `A(z) <strong>${cat}</strong> területen leadott igényére a döntési idő lejárt, ezért lezártuk. Az ajánlattevőket tájékoztattuk.`,
        `Ha továbbra is szakembert keres, új igényt bármikor leadhat: ${link(market, '/igeny')}`,
        ...((sr as any).taxNumber ? [`Ha egy ajánlattevő a választása előtt a portálon kívül (telefonon, e-mailben) megkereste, kérjük, jelezze nekünk a vezérlőpulton, az igénynél: ${await clientLinkById(sr.userId, market)}`] : []),
      ]);
    } catch (e) {
      console.error('Ügyfél-értesítés (automatikus lezárás) sikertelen:', e);
    }
  }
  return { ok: true };
}
