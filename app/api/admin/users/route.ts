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
      founderCounty: u.professional?.founderCounty ?? null,
      categories: u.professional?.categories.map((c) => c.category) ?? [],
      subscription: u.professional?.subscription ?? null,
      requestCount: u._count.serviceRequests,
      createdAt: u.createdAt,
      lastSeenAt: u.lastSeenAt,
    })),
  });
}
