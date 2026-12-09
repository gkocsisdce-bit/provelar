export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { verifyUploadTicket, writeFile, sniffMatches } from '@/lib/storage';

// Aláírt feltöltés fogadása: a jegy rögzíti a kulcsot, a típust, a méretkorlátot és a feltöltőt.
export async function PUT(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
  const ticket = verifyUploadTicket(new URL(request.url).searchParams.get('t'));
  if (!ticket || ticket.userId !== String((session.user as any).id)) {
    return NextResponse.json({ error: 'Érvénytelen vagy lejárt feltöltési engedély' }, { status: 403 });
  }
  const declared = Number(request.headers.get('content-length') || 0);
  if (declared > ticket.maxBytes) return NextResponse.json({ error: 'A fájl túl nagy' }, { status: 413 });
  const data = Buffer.from(await request.arrayBuffer());
  if (data.length === 0 || data.length > ticket.maxBytes) {
    return NextResponse.json({ error: 'A fájl üres vagy túl nagy' }, { status: 413 });
  }
  if (!sniffMatches(ticket.contentType, data)) {
    return NextResponse.json({ error: 'A fájl tartalma nem egyezik a típusával' }, { status: 400 });
  }
  await writeFile(ticket.key, data);
  return NextResponse.json({ success: true, key: ticket.key });
}
