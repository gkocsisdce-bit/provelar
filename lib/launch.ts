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
import { BRAND_NAME } from '@/lib/brand';
import { marketUrl } from '@/lib/markets';
import { LAUNCH_CATS, catListText, checkCatGate } from '@/lib/launch-cats';
export { openCatsIn, onlineCats } from '@/lib/launch-cats';

export const ALL_COUNTIES: string[] = [...HUNGARIAN_COUNTIES].sort((a, b) =>
  a === 'Budapest' ? -1 : b === 'Budapest' ? 1 : a.localeCompare(b, 'hu'),
);

export function isKnownCounty(c: unknown): c is string {
  return typeof c === 'string' && ALL_COUNTIES.includes(c);
}

export type LaunchState = {
  openCounties: string[];
  allOpen: boolean;
  /** Nyitott megyén belül még zárt szakterületek, megyénként (szakmánkénti nyitás). */
  closedCats: Record<string, string[]>;
  /** Igaz, ha még van zárt megye vagy zárt szakterület: ilyenkor az ügyfélnek meg kell adnia a megyéjét. */
  gatingActive: boolean;
};

/** Megyék, ahol legalább egy szakterületen lehet ajánlatot kérni (a nyitási csíkhoz). */
export function activeCountyCount(s: LaunchState): number {
  return s.openCounties.filter((c) => (s.closedCats[c] ?? []).length < 4).length;
}

export async function getLaunchState(): Promise<LaunchState> {
  const rows = await prisma.launchCounty.findMany({ select: { county: true, closedCategories: true } });
  const known = rows.filter((r) => isKnownCounty(r.county));
  const open = known.map((r) => r.county);
  const closedCats: Record<string, string[]> = {};
  for (const r of known) {
    const c = (r.closedCategories ?? []).filter((x) => (LAUNCH_CATS as readonly string[]).includes(x));
    if (c.length) closedCats[r.county] = c;
  }
  const allOpen = ALL_COUNTIES.every((c) => open.includes(c));
  return { openCounties: open, allOpen, closedCats, gatingActive: !allOpen || Object.keys(closedCats).length > 0 };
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
export async function requestGateError(
  body: { launchCounty?: unknown; invite?: unknown; remoteAccepted?: unknown; categories?: unknown },
  isAdmin: boolean,
): Promise<string | null> {
  const state = await getLaunchState();
  if (!state.gatingActive || isAdmin) return null;
  if (await isValidInvite(body.invite)) return null;
  if (!isKnownCounty(body.launchCounty)) return 'Kérjük, adja meg, melyik megyében keres szakértőt.';
  // Zárt megyéből is mehet kérés, ha az ügyfél csak online együttműködést kér, és már legalább egy megye nyitva van
  // (Gábor, 2026-12-14). Szakmánként (2026-12-15): minden kért szakterületnek nyitva kell lennie a megyében,
  // online kérésnél legalább egy nyitott megyében.
  const cats = Array.isArray(body.categories) ? body.categories.filter((c): c is string => typeof c === 'string') : [];
  const r = checkCatGate(state, body.launchCounty, cats.length ? cats : [...LAUNCH_CATS], body.remoteAccepted === 'online');
  if (r.ok) return null;
  if (r.reason === 'county' || !cats.length) {
    return 'Ebben a megyében az ajánlatkérés még nem indult el. Iratkozzon fel, és értesítjük, amint elindul.';
  }
  return `Ebben a megyében ${r.onlineWouldHelp ? 'személyes együttműködéssel ' : ''}még nem kérhető ajánlat erre: ${catListText(r.cats)}.`
    + (r.onlineWouldHelp ? ' Online együttműködéssel már kérhet.' : ' Iratkozzon fel, és értesítjük, amint elindul.');
}

// ---- Szolgáltatók lefedettsége ----------------------------------------------------------------------

export { countiesCoveredBy, localCountiesOf } from '@/lib/launch-geo';
import { countiesCoveredBy } from '@/lib/launch-geo';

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
    <p>Köszönjük az érdeklődését. A ${BRAND_NAME} régiónként indul; jelenleg a szolgáltatók csatlakoznak.</p>
    <p>Amint <strong>${countyLabel(county)}</strong> területén is kérhet ajánlatot, egyetlen levélben értesítjük. Más célra az e-mail-címét nem használjuk.</p>
    <p style="color:#6b7280;font-size:12px;margin-top:24px;">Ha mégsem kér értesítést: <a href="${unsubscribeUrl}" style="color:#6b7280;">leiratkozás</a>.</p>
  `);
}

/** Visszaigazolás a nyilvános feliratkozó oldalon jelentkező szakembernek. */
export function providerWaitlistConfirmEmail(county: string, unsubscribeUrl: string): string {
  return mailShell(`
    <h2 style="margin:0 0 12px;font-size:19px;">Jelentkezését rögzítettük</h2>
    <p>Köszönjük, hogy szolgáltatóként csatlakozna a ${BRAND_NAME}-hoz (${countyLabel(county)}).</p>
    <p>Amint a szolgáltatói regisztráció nyilvánosan is megnyílik, egyetlen levélben értesítjük, és elküldjük a regisztráció linkjét.
    Más célra az e-mail-címét nem használjuk.</p>
    <p style="color:#6b7280;font-size:12px;margin-top:24px;">Ha mégsem kér értesítést: <a href="${unsubscribeUrl}" style="color:#6b7280;">leiratkozás</a>.</p>
  `);
}

function waitlistOpenedEmail(county: string, requestUrl: string, unsubscribeUrl: string, cats: string[] = [...LAUNCH_CATS]): string {
  return mailShell(`
    <h2 style="margin:0 0 12px;font-size:19px;">Elindult: ${countyLabel(county)} területén már kérhet ajánlatot</h2>
    <p>Korábban feliratkozott, hogy értesítsük. Mostantól ${countyLabel(county)} területén is leírhatja, milyen szakértőre van szüksége
    (${catListText(cats)}), és ellenőrzött szolgáltatók küldenek Önnek ajánlatot.</p>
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
    új ajánlatkérés érkezik, e-mailben értesítjük.</p>
    <p>Érdemes ellenőriznie, hogy a profilja teljes-e (szakmai bemutatkozás, szakterületek, működési terület), mert az ügyfél ez alapján választ.</p>
    ${button(dashboardUrl, 'Vezérlőpult')}
  `);
}

// ---- Megnyitás --------------------------------------------------------------------------------------

export type OpenResult = { opened: string[]; waitlistNotified: number; providersNotified: number };

/** Feliratkozók és szolgáltatók értesítése a megnyílt (megye, szakterületek) párokról. A levelek a kimenő sorba kerülnek. */
async function notifyOpened(openedCats: Record<string, string[]>, allOpen: boolean): Promise<{ waitlistNotified: number; providersNotified: number }> {
  const counties = Object.keys(openedCats).filter((c) => openedCats[c].length > 0);
  if (!counties.length) return { waitlistNotified: 0, providersNotified: 0 };
  const base = marketUrl('HU', '').replace(/\/$/, '');

  // Feliratkozók: egyszer kapnak levelet, akkor, amikor a választott szakterületük (vagy ha nem választott, bármelyik) megnyílik.
  const subs = (await prisma.waitlist.findMany({
    where: { role: 'ugyfel', county: { in: counties }, notifiedAt: null, unsubscribedAt: null },
  })).filter((s) => !s.categories.length || s.categories.some((c) => openedCats[s.county]?.includes(c)));
  const now = new Date();
  if (subs.length) {
    await prisma.emailOutbox.createMany({
      data: subs.map((s) => ({
        to: s.email,
        market: 'HU',
        subject: `Elindult: ${countyLabel(s.county)} területén már kérhet ajánlatot – ${BRAND_NAME}`,
        html: waitlistOpenedEmail(s.county, `${base}/igeny`, `${base}/leiratkozas?t=${s.unsubscribeToken}`, openedCats[s.county]),
      })),
    });
    await prisma.waitlist.updateMany({ where: { id: { in: subs.map((s) => s.id) } }, data: { notifiedAt: now } });
  }

  // Szolgáltatók, akiknek a működési területét és kérést váró szakterületét érinti a megnyitás.
  const pros = await prisma.professional.findMany({
    where: { status: 'VALIDATED', country: 'HU', user: { emailVerified: { not: null } } },
    select: {
      acceptsOnline: true, inPersonRadiusKm: true, city: true,
      categories: { where: { acceptingRequests: true }, select: { category: true } },
      user: { select: { email: true, name: true } },
    },
  });
  const proMails = pros
    .map((p) => {
      const mine = p.categories.map((c) => c.category as string);
      return { p, hit: countiesCoveredBy(p).filter((c) => (openedCats[c] ?? []).some((x) => mine.includes(x))) };
    })
    .filter(({ p, hit }) => hit.length > 0 && p.user?.email);
  if (proMails.length) {
    await prisma.emailOutbox.createMany({
      data: proMails.map(({ p, hit }) => ({
        to: p.user!.email,
        market: 'HU',
        subject: `Elindult az ajánlatkérés a működési területén – ${BRAND_NAME}`,
        html: providerOpenedEmail(p.user!.name, hit, allOpen && hit.length === counties.length && counties.length > 1, `${base}/szolgaltato`),
      })),
    });
  }
  return { waitlistNotified: subs.length, providersNotified: proMails.length };
}

/**
 * Megyék megnyitása. closedFor: megyénként a még zárva maradó szakterületek (szakmánkénti nyitás); hiányzó megye = mind nyitva.
 * Csak az újonnan megnyitott megyék számítanak.
 */
export async function openCounties(counties: string[], adminId: string | null, closedFor: Record<string, string[]> = {}): Promise<OpenResult> {
  const before = await getLaunchState();
  const toOpen = counties.filter((c) => isKnownCounty(c) && !before.openCounties.includes(c));
  if (!toOpen.length) return { opened: [], waitlistNotified: 0, providersNotified: 0 };

  const clean = (c: string) => (closedFor[c] ?? []).filter((x) => (LAUNCH_CATS as readonly string[]).includes(x));
  await prisma.launchCounty.createMany({
    data: toOpen.map((county) => ({ county, openedBy: adminId, closedCategories: clean(county) })),
    skipDuplicates: true,
  });
  const allOpen = ALL_COUNTIES.every((c) => before.openCounties.includes(c) || toOpen.includes(c));
  const openedCats: Record<string, string[]> = {};
  for (const c of toOpen) openedCats[c] = LAUNCH_CATS.filter((x) => !clean(c).includes(x));
  const n = await notifyOpened(openedCats, allOpen);
  return { opened: toOpen, ...n };
}

/** Országos megnyitás után minden zárt szakterület is megnyílik (értesítés nélkül: a megyék megnyitása már értesített). */
export async function clearClosedCategories(): Promise<void> {
  await prisma.launchCounty.updateMany({ data: { closedCategories: [] } });
}

/** Egy szakterület megnyitása vagy zárása egy már nyitott megyében. Megnyitáskor értesít. */
export async function setCategoryOpen(county: string, category: string, open: boolean): Promise<{ changed: boolean; waitlistNotified: number; providersNotified: number }> {
  const none = { changed: false, waitlistNotified: 0, providersNotified: 0 };
  if (!isKnownCounty(county) || !(LAUNCH_CATS as readonly string[]).includes(category)) return none;
  const row = await prisma.launchCounty.findUnique({ where: { county } });
  if (!row) return none;
  const closed = row.closedCategories ?? [];
  const isClosed = closed.includes(category);
  if (open !== isClosed) return none;
  await prisma.launchCounty.update({
    where: { county },
    data: { closedCategories: open ? closed.filter((c) => c !== category) : [...closed, category] },
  });
  if (!open) return { ...none, changed: true };
  const n = await notifyOpened({ [county]: [category] }, false);
  return { changed: true, ...n };
}

/** Megye visszazárása (értesítés nélkül). A már feladott kérések élnek tovább. */
export async function closeCounties(counties: string[]): Promise<number> {
  const r = await prisma.launchCounty.deleteMany({ where: { county: { in: counties.filter(isKnownCounty) } } });
  return r.count;
}

export function newUnsubscribeToken(): string {
  return crypto.randomBytes(18).toString('base64url');
}
