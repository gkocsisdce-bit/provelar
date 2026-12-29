import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Külső figyelő (pl. UptimeRobot) számára: az alkalmazás fut-e, és eléri-e az adatbázist.
// Jelszó nélkül elérhető, adatot nem ad ki, csak „ok” vagy „hiba”.
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return new NextResponse('ok', { status: 200, headers: { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain' } });
  } catch {
    return new NextResponse('hiba', { status: 503, headers: { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain' } });
  }
}
