export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { parseCaps } from '@/lib/distribution';

// Kérésenkénti címzettkorlát szakmánként (lib/distribution). Alapból 12.
async function admin() {
  const session = await auth();
  return session?.user && (session.user as any).role === 'ADMIN' ? (session.user as any).id as string : null;
}

export async function GET() {
  if (!(await admin())) return NextResponse.json({ error: 'Nincs jogosultság' }, { status: 403 });
  const row = await prisma.appSetting.findUnique({ where: { key: 'deliveryCaps' } });
  return NextResponse.json(parseCaps(row?.value));
}

export async function POST(request: Request) {
  const adminId = await admin();
  if (!adminId) return NextResponse.json({ error: 'Nincs jogosultság' }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const caps = parseCaps(JSON.stringify(body));
  const value = JSON.stringify(caps);
  await prisma.appSetting.upsert({ where: { key: 'deliveryCaps' }, update: { value }, create: { key: 'deliveryCaps', value } });
  await logAudit({ action: 'DELIVERY_CAPS_UPDATED', entityType: 'AppSetting', entityId: 'deliveryCaps', userId: adminId, details: value });
  return NextResponse.json(caps);
}
