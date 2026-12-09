export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { readFile, contentTypeFor } from '@/lib/storage';

// Tárolt fájlok kiszolgálása. public/... bárkinek; private/... csak a tulajdonosnak és az adminnak.
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key: parts } = await params;
  const key = (parts ?? []).map(decodeURIComponent).join('/');
  const isPublic = key.startsWith('public/');
  if (!isPublic) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    const role = (session.user as any).role;
    const userId = String((session.user as any).id);
    const owner = key.split('/')[1];
    if (role !== 'ADMIN' && owner !== userId.replace(/[^a-zA-Z0-9_-]/g, '')) {
      return NextResponse.json({ error: 'Nincs jogosultság' }, { status: 403 });
    }
    // Csak profilhoz ténylegesen hozzárendelt fájl szolgálható ki (árva feltöltés nem).
    const linked = await prisma.professional.findFirst({ where: { OR: [{ pdfPath: key }, { logoPath: key }] }, select: { id: true } });
    if (!linked) return NextResponse.json({ error: 'Nem található' }, { status: 404 });
  }
  const data = await readFile(key);
  if (!data) return NextResponse.json({ error: 'Nem található' }, { status: 404 });
  const type = contentTypeFor(key);
  return new NextResponse(new Uint8Array(data), {
    headers: {
      'Content-Type': type,
      'Content-Disposition': type.startsWith('image/') ? 'inline' : `attachment; filename="${key.split('/').pop()}"`,
      'Cache-Control': isPublic ? 'public, max-age=86400' : 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
