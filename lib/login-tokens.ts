// Egyszer használható belépőlinkek (Gábor, 2026-12-16): jelszó nélküli ügyfeleknek a megerősítés után, az értesítő
// levelekben és a „Belépés e-mailes linkkel” kérésre. Csak a token lenyomata kerül az adatbázisba.
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { marketUrl } from '@/lib/markets';

export const LOGIN_LINK_HOURS = 24;

const hash = (raw: string) => crypto.createHash('sha256').update(raw).digest('hex');

export async function createLoginToken(userId: string, ttlMinutes = LOGIN_LINK_HOURS * 60): Promise<string> {
  const raw = crypto.randomBytes(32).toString('hex');
  await prisma.loginToken.create({ data: { userId, tokenHash: hash(raw), expiresAt: new Date(Date.now() + ttlMinutes * 60_000) } });
  return raw;
}

/** Felhasználja a tokent (egyszer); érvényes tokennél a felhasználót adja vissza. */
export async function consumeLoginToken(raw: string) {
  if (!raw || raw.length < 32) return null;
  const row = await prisma.loginToken.findUnique({ where: { tokenHash: hash(raw) }, include: { user: true } });
  if (!row || row.usedAt || row.expiresAt.getTime() < Date.now()) return null;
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
): Promise<string> {
  if (user && user.passwordSet === false) {
    try {
      return loginLinkUrl(market ?? user.market, await createLoginToken(user.id), path);
    } catch {
      /* ha nem sikerül, a sima link marad */
    }
  }
  return marketUrl(market ?? user?.market ?? 'HU', path);
}

/** Mint a clientDashboardLink, de a felhasználót azonosító alapján keresi meg. */
export async function clientLinkById(userId: string | null | undefined, market: string | null | undefined, path = '/ugyfel'): Promise<string> {
  if (!userId) return marketUrl(market ?? 'HU', path);
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, passwordSet: true, market: true } }).catch(() => null);
  return clientDashboardLink(user, market, path);
}
