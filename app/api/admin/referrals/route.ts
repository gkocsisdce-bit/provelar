export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { creditReferral, suggestReferrers } from '@/lib/referrals';

async function admin() {
  const session = await auth();
  return session?.user && (session.user as any).role === 'ADMIN' ? (session.user as any) : null;
}

// Egy szolgáltató ajánlója: a rögzített ajánló, a megadott e-mail-cím, és pontatlan címnél javaslatok.
export async function GET(request: Request) {
  if (!(await admin())) return NextResponse.json({ error: 'Nincs jogosultság' }, { status: 403 });
  const id = new URL(request.url).searchParams.get('professionalId') ?? '';
  const p = await prisma.professional.findUnique({
    where: { id },
    select: { referredById: true, referralEmail: true, referralCreditedAt: true },
  });
  if (!p) return NextResponse.json({ error: 'Nem található' }, { status: 404 });
  const referrer = p.referredById
    ? await prisma.professional.findUnique({ where: { id: p.referredById }, select: { id: true, companyName: true, user: { select: { name: true, email: true } } } })
    : null;
  return NextResponse.json({
    referralEmail: p.referralEmail,
    creditedAt: p.referralCreditedAt,
    referrer: referrer ? { id: referrer.id, name: referrer.user?.name ?? '', companyName: referrer.companyName, email: referrer.user?.email ?? '' } : null,
    suggestions: referrer ? [] : await suggestReferrers(id),
  });
}

// Kézi párosítás: az admin kiválasztja az ajánlót. Csak korábban regisztrált szolgáltató lehet.
export async function POST(request: Request) {
  const a = await admin();
  if (!a) return NextResponse.json({ error: 'Nincs jogosultság' }, { status: 403 });
  const { professionalId, referrerId } = await request.json().catch(() => ({}));
  const [p, r] = await Promise.all([
    prisma.professional.findUnique({ where: { id: String(professionalId) }, select: { id: true, createdAt: true, referredById: true } }),
    prisma.professional.findUnique({ where: { id: String(referrerId) }, select: { id: true, createdAt: true } }),
  ]);
  if (!p || !r || p.id === r.id) return NextResponse.json({ error: 'Érvénytelen párosítás' }, { status: 400 });
  if (p.referredById) return NextResponse.json({ error: 'Ennek a szolgáltatónak már van ajánlója' }, { status: 400 });
  if (r.createdAt >= p.createdAt) return NextResponse.json({ error: 'Ajánló csak korábban regisztrált szolgáltató lehet' }, { status: 400 });
  await prisma.professional.update({ where: { id: p.id }, data: { referredById: r.id, inviteBonusEligible: true } });
  const credited = await creditReferral(p.id);
  await logAudit({ action: 'REFERRAL_MATCHED', entityType: 'Professional', entityId: p.id, userId: a.id, details: `referrer=${r.id} credited=${credited}` });
  return NextResponse.json({ ok: true, credited });
}
