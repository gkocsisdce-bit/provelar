// Egyszer használható belépőlinkek (Gábor, 2026-12-16): jelszó nélküli ügyfeleknek a megerősítés után, az értesítő
// levelekben és a „Belépés e-mailes linkkel” kérésre. Csak a token lenyomata kerül az adatbázisba.
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { marketUrl } from '@/lib/markets';

/** A kért belépőlink érvényessége (Gábor, 2026-12-16: rövid, mert aki kéri, azonnal be akar lépni; 30 perc a levélkésések miatt). */
export const LOGIN_LINK_MINUTES = 30;
/** Értesítő levél linkje: amíg a kérés nyitva van, legfeljebb ennyi napig. */
export const NOTIFY_LINK_DAYS = 30;
/** Kéréshez nem köthető értesítő (pl. lezárás utáni levél). */
export const NOTIFY_LINK_HOURS_UNBOUND = 72;

const hash = (raw: string) => crypto.createHash('sha256').update(raw).digest('hex');

export async function createLoginToken(userId: string, ttlMinutes = LOGIN_LINK_MINUTES, requestId?: string | null): Promise<string> {
  const raw = crypto.randomBytes(32).toString('hex');
  await prisma.loginToken.create({ data: { userId, tokenHash: hash(raw), expiresAt: new Date(Date.now() + ttlMinutes * 60_000), requestId: requestId ?? null } });
  return raw;
}

/** A token gazdája akkor is, ha a token már lejárt vagy felhasznált (az új link egy kattintásos kéréséhez). */
export async function tokenOwner(raw: string) {
  if (!raw || raw.length < 32) return null;
  const row = await prisma.loginToken.findUnique({ where: { tokenHash: hash(raw) }, include: { user: true } });
  return row?.user ?? null;
}

/** Felhasználja a tokent (egyszer); érvényes tokennél a felhasználót adja vissza. */
export async function consumeLoginToken(raw: string) {
  if (!raw || raw.length < 32) return null;
  const row = await prisma.loginToken.findUnique({ where: { tokenHash: hash(raw) }, include: { user: true } });
  if (!row || row.usedAt || row.expiresAt.getTime() < Date.now()) return null;
  if (row.requestId) {
    const sr = await prisma.serviceRequest.findUnique({ where: { id: row.requestId }, select: { status: true } });
    if (!sr || sr.status === 'CLOSED' || sr.status === 'EXPIRED') return null;
  }
  const r = await prisma.loginToken.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: new Date() } });
  if (r.count !== 1) return null;
  return row.user;
}

/** Biztonságos belső útvonal (nyílt átirányítás ellen). */
export function safePath(p: unknown, fallback = '/ugyfel'): string {
  const s = typeof p === 'string' ? p : '';
  return s.startsWith('/') && !s.startsWith('//') ? s : fallback;
}

export function loginLinkUrl(market: string | null | undefined, raw: string, to: string): string {
  return `${marketUrl(market ?? 'HU', '/belepes-link').replace(/\/$/, '')}?t=${raw}&to=${encodeURIComponent(safePath(to))}`;
}

/**
 * Az ügyfélnek szóló levelek vezérlőpult-linkje: jelszó nélküli fióknál egyszer használható belépőlink, egyébként a
 * megszokott link (belépés jelszóval).
 */
export async function clientDashboardLink(
  user: { id: string; passwordSet?: boolean | null; market?: string | null } | null | undefined,
  market: string | null | undefined,
  path = '/ugyfel',
  requestId?: string | null,
): Promise<string> {
  if (user && user.passwordSet === false) {
    try {
      const ttl = requestId ? NOTIFY_LINK_DAYS * 24 * 60 : NOTIFY_LINK_HOURS_UNBOUND * 60;
      return loginLinkUrl(market ?? user.market, await createLoginToken(user.id, ttl, requestId), path);
    } catch {
      /* ha nem sikerül, a sima link marad */
    }
  }
  return marketUrl(market ?? user?.market ?? 'HU', path);
}

/** Mint a clientDashboardLink, de a felhasználót azonosító alapján keresi meg. */
export async function clientLinkById(
  userId: string | null | undefined,
  market: string | null | undefined,
  opts: { requestId?: string | null; path?: string } = {},
): Promise<string> {
  const path = opts.path ?? '/ugyfel';
  if (!userId) return marketUrl(market ?? 'HU', path);
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, passwordSet: true, market: true } }).catch(() => null);
  return clientDashboardLink(user, market, path, opts.requestId);
}
