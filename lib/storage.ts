// Fájltárolás a szerver saját lemezén (UPLOAD_DIR, alapértelmezés: ./storage).
// A szerver napi mentése ezt a könyvtárat is tartalmazza, külön tárhelyszolgáltatás nem kell.
//
// Szerkezet:
//   public/<userId>/<időbélyeg>-<név>   – logók: bárki megnézheti (/api/files/public/...)
//   private/<userId>/<időbélyeg>-<név>  – PDF-ek: csak a tulajdonos és az admin
//
// Feltöltés két lépésben, a böngésző felől változatlan formában:
//   1. POST /api/upload/presigned → { uploadUrl, cloud_storage_path }  (aláírt, 10 percig érvényes)
//   2. PUT uploadUrl a fájllal → a szerver ellenőrzi az aláírást, a típust és a méretet, majd lemezre írja.

import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';

export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), 'storage'));

function secret(): string {
  const s = process.env.UPLOAD_SECRET || process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
  if (!s) throw new Error('UPLOAD_SECRET / NEXTAUTH_SECRET nincs beállítva');
  return s;
}

export type UploadTicket = { key: string; contentType: string; maxBytes: number; userId: string; exp: number };

function sign(payload: string): string {
  return crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
}

export function createUploadTicket(t: Omit<UploadTicket, 'exp'>, ttlSeconds = 600): string {
  const payload = Buffer.from(JSON.stringify({ ...t, exp: Date.now() + ttlSeconds * 1000 })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function verifyUploadTicket(token: string | null | undefined): UploadTicket | null {
  if (!token) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = sign(payload);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const t = JSON.parse(Buffer.from(payload, 'base64url').toString()) as UploadTicket;
    return t.exp > Date.now() ? t : null;
  } catch {
    return null;
  }
}

/** Új tárolási kulcs a felhasználó saját könyvtárában. */
export function newStorageKey(userId: string, fileName: string, isPublic: boolean): string {
  const safeUser = userId.replace(/[^a-zA-Z0-9_-]/g, '');
  return `${isPublic ? 'public' : 'private'}/${safeUser}/${Date.now()}-${fileName}`;
}

/** A kulcs a felhasználó saját feltöltése-e (profilmentéskor ellenőrizzük, hogy más fájljára ne hivatkozhasson). */
export function isOwnKey(key: string | null | undefined, userId: string): boolean {
  if (!key) return false;
  const safeUser = userId.replace(/[^a-zA-Z0-9_-]/g, '');
  return key.startsWith(`public/${safeUser}/`) || key.startsWith(`private/${safeUser}/`);
}

/** Abszolút útvonal a lemezen; null, ha a kulcs kilépne a tárhelyből. */
export function resolveKey(key: string): string | null {
  if (!/^(public|private)\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9._-]+$/.test(key)) return null;
  const full = path.resolve(UPLOAD_DIR, key);
  return full.startsWith(UPLOAD_DIR + path.sep) ? full : null;
}

export async function writeFile(key: string, data: Buffer): Promise<void> {
  const full = resolveKey(key);
  if (!full) throw new Error('Érvénytelen fájlkulcs');
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, data, { mode: 0o640 });
}

export async function readFile(key: string): Promise<Buffer | null> {
  const full = resolveKey(key);
  if (!full) return null;
  try {
    return await fs.readFile(full);
  } catch {
    return null;
  }
}

export async function deleteFile(key: string): Promise<void> {
  const full = resolveKey(key);
  if (full) await fs.rm(full, { force: true });
}

/** A böngészőben használható URL egy tárolt fájlhoz. */
export function fileUrl(key: string | null | undefined): string | null {
  return key ? `/api/files/${key}` : null;
}

export function contentTypeFor(key: string): string {
  const ext = key.split('.').pop()?.toLowerCase();
  if (ext === 'png') return 'image/png';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'pdf') return 'application/pdf';
  return 'application/octet-stream';
}

/** Fájl tartalmának ellenőrzése a valódi formátum alapján (nem a böngésző által küldött típus alapján). */
export function sniffMatches(contentType: string, data: Buffer): boolean {
  if (contentType === 'image/png') return data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (contentType === 'image/jpeg') return data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
  if (contentType === 'application/pdf') return data.subarray(0, 5).toString('latin1') === '%PDF-';
  return false;
}
