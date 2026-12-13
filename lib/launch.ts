// Megyénkénti indulás („roll-out”).
//
// Amíg nem minden megye nyitott, az ügyfél az ajánlatkérés elején megadja a megyéjét. Nyitott megyében
// kitöltheti az űrlapot; zárt megyében feliratkozhat az értesítésre (Waitlist). Meghívó linkkel bárhonnan
// kérhet ajánlatot (kontrollált tesztelés). Az admin egy kattintással nyit meg egy megyét vagy az egész
// országot; ekkor a rendszer értesíti az ottani feliratkozókat és az ott dolgozó szolgáltatókat.
import { countyLabel } from './county-label';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { HUNGARIAN_COUNTIES } from '@/lib/constants';
import { countyOf, normalizeCity } from '@/lib/geo';
import { BRAND_NAME } from '@/lib/brand';
import { marketUrl } from '@/lib/markets';

export const ALL_COUNTIES: string[] = [...HUNGARIAN_COUNTIES].sort((a, b) =>
  a === 'Budapest' ? -1 : b === 'Budapest' ? 1 : a.localeCompare(b, 'hu'),
);

export function isKnownCounty(c: unknown): c is string {
  return typeof c === 'string' && ALL_COUNTIES.includes(c);
}

export type LaunchState = {
  openCounties: string[];
  allOpen: boolean;
  /** Igaz, ha még van zárt megye: ilyenkor az ügyfélnek meg kell adnia a megyéjét. */
  gatingActive: boolean;
};

export async function getLaunchState(): Promise<LaunchState> {
  const rows = await prisma.launchCounty.findMany({ select: { county: true } });
  const open = rows.map((r) => r.county).filter(isKnownCounty);
  const allOpen = ALL_COUNTIES.every((c) => open.includes(c));
  return { openCounties: open, allOpen, gatingActive: !allOpen };
}

// ---- Meghívó link ---------------------------------------------------------------------------------

const INVITE_KEY = 'inviteCode';

export async function getInviteCode(): Promise<string> {
  const row = await prisma.appSetting.findUnique({ where: { key: INVITE_KEY } });
  if (row?.value) return row.value;
  return regenerateInviteCode();
}

export async function regenerateInviteCode(): Promise<string> {
  const value = crypto.randomBytes(9).toString('base64url');
  await prisma.appSetting.upsert({ where: { key: INVITE_KEY }, update: { value }, create: { key: INVITE_KEY, value } });
  return value;
}

export async function isValidInvite(code: unknown): Promise<boolean> {
  if (typeof code !== 'string' || code.length < 8) return false;
  const row = await prisma.appSetting.findUnique({ where: { key: INVITE_KEY } });
  if (!row?.value) return false;
  const a = Buffer.from(row.value);
  const b = Buffer.from(code);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Szerveroldali ellenőrzés az ajánlatkérés beküldésekor: null, ha mehet; különben hibaszöveg. */
export async function requestGateError(body: { launchCounty?: unknown; invite?: unknown }, isAdmin: boolean): Promise<string | null> {
  const state = await getLaunchState();
  if (!state.gatingActive || isAdmin) return null;
  if (await isValidInvite(body.invite)) return null;
  if (!isKnownCounty(body.launchCounty)) return 'Kérjük, adja meg, melyik megyében keres szakértőt.';
  if (!state.openCounties.includes(body.launchCounty)) {
    return 'Ebben a megyében az ajánlatkérés még nem indult el. Iratkozzon fel, és értesítjük, amint elindul.';
  }
  return null;
}

// ---- Szolgáltatók lefedettsége ----------------------------------------------------------------------

type ProfGeo = { operatingArea?: string | null; operatingCounties?: string[] | null; operatingCities?: string[] | null; city?: string | null };

/** Azok a megyék, ahol a szolgáltató vállal munkát. Országos működésnél mind. */
export function countiesCoveredBy(prof: ProfGeo): string[] {
  const area = prof.operatingArea || 'NATIONAL';
  if (area === 'NATIONAL') return [...ALL_COUNTIES];
  const set = new Set<string>();
  const add = (c: string | null | undefined) => {
    if (!c) return;
    const hit = ALL_COUNTIES.find((k) => normalizeCity(k) === normalizeCity(c));
    if (hit) set.add(hit);
  };
  if (area === 'COUNTY') (prof.operatingCounties ?? []).forEach(add);
  if (area === 'CITY') (prof.operatingCities ?? []).forEach((city) => add(countyOf(city)));
  add(countyOf(prof.city)); // a székhely megyéje mindig
  return Array.from(set);
}

/**
 * A megyében „helyben” elérhető szolgáltató megyéi: székhely, illetve megyei/települési működési terület.
 * Az országos működésű szolgáltató itt csak a székhelye megyéjében számít (a távolság alapú, személyes
 * kéréseket ugyanis a székhelytől mért távolság alapján kapja meg).
 */
export function localCountiesOf(prof: ProfGeo): string[] {
  if ((prof.operatingArea || 'NATIONAL') !== 'NATIONAL') return countiesCoveredBy(prof);
  const c = countyOf(prof.city);
  const hit = c ? ALL_COUNTIES.find((k) => normalizeCity(k) === normalizeCity(c)) : undefined;
  return hit ? [hit] : [];
}

// ---- Levelek ----------------------------------------------------------------------------------------

const PETROL = '#152324';

function mailShell(inner: string): string {
  return `
  <div style="background:#F4F5EF;padding:32px 0;font-family:Arial,Helvetica,sans-serif;">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:8px;overflow:hidden;">
      <div style="background:${PETROL};padding:18px 28px;"><span style="color:#ffffff;font-size:18px;font-weight:bold;">${BRAND_NAME}</span></div>
      <div style="padding:28px;color:#1f2937;font-size:14px;line-height:1.55;">${inner}</div>
    </div>
  </div>`;
}

const button = (href: string, text: string) =>
  `<p style="text-align:center;margin:24px 0;"><a href="${href}" style="display:inline-block;background:${PETROL};color:#fff;text-decoration:none;padding:12px 24px;border-radius:6px;font-weight:bold;">${text}</a></p>`;

export function waitlistConfirmEmail(county: string, unsubscribeUrl: string): string {
  return mailShell(`
    <h2 style="margin:0 0 12px;font-size:19px;">Feliratkozását rögzítettük</h2>
    <p>Köszönjük az érdeklődését. A ${BRAND_NAME} megyénként indul; jelenleg a szakértők csatlakoznak.</p>
    <p>Amint <strong>${countyLabel(county)}</strong> területén is kérhet ajánlatot, egyetlen levélben értesítjük. Más célra az e-mail-címét nem használjuk.</p>
    <p style="color:#6b7280;font-size:12px;margin-top:24px;">Ha mégsem kér értesítést: <a href="${unsubscribeUrl}" style="color:#6b7280;">leiratkozás</a>.</p>
  `);
}

function waitlistOpenedEmail(county: string, requestUrl: string, unsubscribeUrl: string): string {
  return mailShell(`
    <h2 style="margin:0 0 12px;font-size:19px;">Elindult: ${countyLabel(county)} területén már kérhet ajánlatot</h2>
    <p>Korábban feliratkozott, hogy értesítsük. Mostantól ${countyLabel(county)} területén is leírhatja, milyen szakértőre van szüksége
    (könyvelő, adótanácsadó, könyvvizsgáló, ügyvéd), és ellenőrzött szakemberek küldenek Önnek ajánlatot.</p>
    ${button(requestUrl, 'Ajánlatot kérek')}
    <p style="color:#6b7280;font-size:12px;">Ez az egyetlen értesítés, amelyet a feliratkozás alapján küldünk; e-mail-címét 30 napon belül töröljük a listáról.
    <a href="${unsubscribeUrl}" style="color:#6b7280;">Leiratkozás</a></p>
  `);
}

function providerOpenedEmail(name: string, counties: string[], allOpen: boolean, dashboardUrl: string): string {
  const where = allOpen ? 'az egész országban' : `a következő megyékben: <strong>${counties.join(', ')}</strong>`;
  return mailShell(`
    <h2 style="margin:0 0 12px;font-size:19px;">Elindult az ajánlatkérés a működési területén</h2>
    <p>Kedves ${name || 'Szolgáltató'}!</p>
    <p>Az ügyfelek mostantól ${where} kérhetnek ajánlatot a ${BRAND_NAME}-on. Ha az Ön szakterületén és működési területén
    új igény érkezik, e-mailben értesítjük.</p>
    <p>Érdemes ellenőriznie, hogy a profilja teljes-e (szakmai bemutatkozás, szakterületek, működési terület), mert az ügyfél ez alapján választ.</p>
    ${button(dashboardUrl, 'Vezérlőpult')}
  `);
}

// ---- Megnyitás --------------------------------------------------------------------------------------

export type OpenResult = { opened: string[]; waitlistNotified: number; providersNotified: number };

/**
 * Megyék megnyitása. A levelek a kimenő sorba kerülnek (a 5 percenkénti feladat küldi ki őket), így
 * sok címzett esetén sem akad el a kérés. Csak az újonnan megnyitott megyék számítanak.
 */
export async function openCounties(counties: string[], adminId: string | null): Promise<OpenResult> {
  const before = await getLaunchState();
  const toOpen = counties.filter((c) => isKnownCounty(c) && !before.openCounties.includes(c));
  if (!toOpen.length) return { opened: [], waitlistNotified: 0, providersNotified: 0 };

  await prisma.launchCounty.createMany({
    data: toOpen.map((county) => ({ county, openedBy: adminId })),
    skipDuplicates: true,
  });
  const allOpen = ALL_COUNTIES.every((c) => before.openCounties.includes(c) || toOpen.includes(c));
  const base = marketUrl('HU', '').replace(/\/$/, '');

  // Feliratkozók: egyszer kapnak levelet.
  const subs = await prisma.waitlist.findMany({
    where: { county: { in: toOpen }, notifiedAt: null, unsubscribedAt: null },
  });
  const now = new Date();
  if (subs.length) {
    await prisma.emailOutbox.createMany({
      data: subs.map((s) => ({
        to: s.email,
        market: 'HU',
        subject: `Elindult: ${countyLabel(s.county)} területén már kérhet ajánlatot – ${BRAND_NAME}`,
        html: waitlistOpenedEmail(s.county, `${base}/igeny`, `${base}/leiratkozas?t=${s.unsubscribeToken}`),
      })),
    });
    await prisma.waitlist.updateMany({ where: { id: { in: subs.map((s) => s.id) } }, data: { notifiedAt: now } });
  }

  // Szolgáltatók, akiknek a működési területét érinti a megnyitás.
  const pros = await prisma.professional.findMany({
    where: { status: 'VALIDATED', country: 'HU', user: { emailVerified: { not: null } } },
    select: {
      operatingArea: true, operatingCounties: true, operatingCities: true, city: true,
      user: { select: { email: true, name: true } },
    },
  });
  const proMails = pros
    .map((p) => ({ p, hit: countiesCoveredBy(p).filter((c) => toOpen.includes(c)) }))
    .filter(({ p, hit }) => hit.length > 0 && p.user?.email);
  if (proMails.length) {
    await prisma.emailOutbox.createMany({
      data: proMails.map(({ p, hit }) => ({
        to: p.user!.email,
        market: 'HU',
        subject: `Elindult az ajánlatkérés a működési területén – ${BRAND_NAME}`,
        html: providerOpenedEmail(p.user!.name, hit, allOpen && hit.length === toOpen.length && toOpen.length > 1, `${base}/szolgaltato`),
      })),
    });
  }

  return { opened: toOpen, waitlistNotified: subs.length, providersNotified: proMails.length };
}

/** Megye visszazárása (értesítés nélkül). A már feladott kérések élnek tovább. */
export async function closeCounties(counties: string[]): Promise<number> {
  const r = await prisma.launchCounty.deleteMany({ where: { county: { in: counties.filter(isKnownCounty) } } });
  return r.count;
}

export function newUnsubscribeToken(): string {
  return crypto.randomBytes(18).toString('base64url');
}
