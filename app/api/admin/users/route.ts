export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

// Admin: az összes regisztrált felhasználó (ügyfelek, szolgáltatók, adminok) egy listában.
export async function GET() {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== 'ADMIN') {
    return NextResponse.json({ error: 'Nincs jogosultság' }, { status: 403 });
  }
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      status: true,
      emailVerified: true,
      createdAt: true,
      lastSeenAt: true,
      professional: {
        select: {
          id: true,
          referralLinkOpens: true,
          companyName: true,
          status: true,
          isFounder: true,
          referralMonths: true,
          referredById: true,
          founderCounty: true,
          createdAt: true,
          categories: { select: { category: true } },
          subscription: { select: { status: true, endDate: true, trialEnd: true, graceEndDate: true, trialMonths: true, trialStartedAt: true } },
        },
      },
      _count: { select: { serviceRequests: true } },
    },
  });
  // Meghívók tagonként: elküldött, megnyitott (a sima link megnyitásaival együtt), regisztrált, jóváhagyott.
  const [inv, invOpened, regs, appr] = await Promise.all([
    prisma.referralInvite.groupBy({ by: ['referrerId'], _count: { _all: true }, _sum: { opens: true } }),
    prisma.referralInvite.groupBy({ by: ['referrerId'], where: { opens: { gt: 0 } }, _count: { _all: true } }),
    prisma.professional.groupBy({ by: ['referredById'], where: { referredById: { not: null } }, _count: { _all: true } }),
    prisma.professional.groupBy({ by: ['referredById'], where: { referralCreditedAt: { not: null } }, _count: { _all: true } }),
  ]);
  const invBy = new Map(inv.map((r) => [r.referrerId, r]));
  const openedBy = new Map(invOpened.map((r) => [r.referrerId, r._count._all]));
  const regBy = new Map(regs.map((r) => [r.referredById, r._count._all]));
  const apprBy = new Map(appr.map((r) => [r.referredById, r._count._all]));
  const invites = (pid?: string, linkOpens = 0) => {
    if (!pid) return null;
    const i = invBy.get(pid);
    return { sent: i?._count._all ?? 0, opened: openedBy.get(pid) ?? 0, opens: (i?._sum.opens ?? 0) + linkOpens, registered: regBy.get(pid) ?? 0, approved: apprBy.get(pid) ?? 0 };
  };
  return NextResponse.json({
    users: users.map((u) => ({
      id: u.id,
      name: u.name,
      companyName: u.professional?.companyName ?? null,
      email: u.email,
      phone: u.phone,
      role: u.role,
      status: u.status,
      emailVerified: Boolean(u.emailVerified),
      professionalStatus: u.professional?.status ?? null,
      isFounder: u.professional?.isFounder ?? false,
      referralMonths: u.professional?.referralMonths ?? 0,
      referred: Boolean(u.professional?.referredById),
      invites: invites(u.professional?.id, u.professional?.referralLinkOpens ?? 0),
      founderCounty: u.professional?.founderCounty ?? null,
      categories: u.professional?.categories.map((c) => c.category) ?? [],
      subscription: u.professional?.subscription ?? null,
      requestCount: u._count.serviceRequests,
      createdAt: u.createdAt,
      lastSeenAt: u.lastSeenAt,
    })),
  });
}
