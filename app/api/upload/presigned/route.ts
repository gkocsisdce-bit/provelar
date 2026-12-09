export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { createUploadTicket, newStorageKey } from '@/lib/storage';

// Csak a regisztrációhoz és a profilhoz szükséges fájltípusok tölthetők fel:
// logó (JPG/PNG, nyilvános) és bemutatkozó PDF (nem nyilvános).
// A nyilvánosságot a szerver dönti el a fájltípus alapján, nem a kliens.
const ALLOWED: Record<string, { ext: string; isPublic: boolean; maxBytes: number }> = {
  'image/jpeg': { ext: 'jpg', isPublic: true, maxBytes: 5 * 1024 * 1024 },
  'image/png': { ext: 'png', isPublic: true, maxBytes: 5 * 1024 * 1024 },
  'application/pdf': { ext: 'pdf', isPublic: false, maxBytes: 10 * 1024 * 1024 },
};

function safeFileName(name: string, ext: string): string {
  const base = name
    .replace(/\.[^.]*$/, '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'fajl';
  return `${base}.${ext}`;
}

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    }
    const role = (session.user as any).role;
    if (role !== 'PROFESSIONAL' && role !== 'ADMIN') {
      return NextResponse.json({ error: 'Nincs jogosultság' }, { status: 403 });
    }
    const { fileName, contentType, size } = await request.json();
    const rule = typeof contentType === 'string' ? ALLOWED[contentType] : undefined;
    if (!fileName || !rule) {
      return NextResponse.json({ error: 'Csak JPG, PNG vagy PDF fájl tölthető fel' }, { status: 400 });
    }
    if (typeof size === 'number' && size > rule.maxBytes) {
      return NextResponse.json({ error: 'A fájl túl nagy' }, { status: 400 });
    }
    const userId = String((session.user as any).id);
    const key = newStorageKey(userId, safeFileName(String(fileName), rule.ext), rule.isPublic);
    const ticket = createUploadTicket({ key, contentType, maxBytes: rule.maxBytes, userId });
    // A böngésző erre az aláírt címre küldi a fájlt (PUT), a szerver ott ellenőrzi és lemezre írja.
    return NextResponse.json({ uploadUrl: `/api/upload/put?t=${encodeURIComponent(ticket)}`, cloud_storage_path: key });
  } catch (error: any) {
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
