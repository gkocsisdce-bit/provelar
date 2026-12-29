export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).role !== 'ADMIN') {
      return NextResponse.json({ error: 'Nincs jogosultság' }, { status: 403 });
    }

    const [professionals, clients, activeRequests, pendingValidation, emailsPending, emailsFailed] = await Promise.all([
      prisma.professional.count(),
      prisma.user.count({ where: { role: 'CLIENT' } }),
      prisma.serviceRequest.count({ where: { status: { in: ['ACTIVE', 'EXTENDED'] } } }),
      prisma.professional.count({ where: { status: 'PENDING_VALIDATION' } }),
      prisma.emailOutbox.count({ where: { status: 'PENDING' } }),
      prisma.emailOutbox.count({ where: { status: 'FAILED' } }),
    ]);

    const pendingProfessionals = await prisma.professional.findMany({
      where: { status: 'PENDING_VALIDATION' },
      include: {
        user: { select: { name: true, email: true, phone: true } },
        categories: true,
        licenses: true,
        validationMessages: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const allProfessionals = await prisma.professional.findMany({
      include: {
        user: { select: { name: true, email: true, phone: true } },
        categories: true,
        licenses: true,
        subscription: { select: { status: true } },
        validationMessages: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Professionals (any status) with at least one unread provider message.
    const unreadMessages = await prisma.validationMessage.count({
      where: { senderRole: 'PROVIDER', readByAdmin: false },
    });

    const riskFlags = await prisma.professional.findMany({
      where: { riskFlag: true },
      include: {
        user: { select: { name: true, email: true } },
        licenses: true,
      },
    });

    const requests = await prisma.serviceRequest.findMany({
      include: {
        user: { select: { name: true, email: true } },
        // Az ajánlatok tartalma és ára az adminban alapból rejtett (függetlenségi szabályzat): csak metaadat.
        offers: { select: { id: true, status: true, createdAt: true, professionalId: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    const auditLogs = await prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    // ---- Analytics ----
    const CATEGORY_KEYS = ['ACCOUNTANT', 'TAX_ADVISOR', 'AUDITOR', 'LAWYER'];

    // Launch date (admin-configurable). Default: earliest first use, else now.
    const launchSetting = await prisma.siteSetting.findUnique({ where: { key: 'launchDate' } });
    const launchDate = launchSetting?.value ? new Date(launchSetting.value) : null;

    const visitsTotal = await prisma.siteVisit.count();
    const visitsSinceLaunch = launchDate
      ? await prisma.siteVisit.count({ where: { createdAt: { gte: launchDate } } })
      : visitsTotal;

    // Requests grouped by category (a request may list multiple categories).
    const allRequests = await prisma.serviceRequest.findMany({ select: { categories: true } });
    const requestsByCategory: Record<string, number> = Object.fromEntries(CATEGORY_KEYS.map((k) => [k, 0]));
    for (const r of allRequests) {
      for (const c of r.categories ?? []) {
        if (c in requestsByCategory) requestsByCategory[c] += 1;
      }
    }
    const requestsTotal = allRequests.length;

    // Offers grouped by the parent request's categories.
    const allOffers = await prisma.offer.findMany({
      select: { serviceRequest: { select: { categories: true } } },
    });
    const offersByCategory: Record<string, number> = Object.fromEntries(CATEGORY_KEYS.map((k) => [k, 0]));
    for (const o of allOffers) {
      for (const c of o.serviceRequest?.categories ?? []) {
        if (c in offersByCategory) offersByCategory[c] += 1;
      }
    }
    const offersTotal = allOffers.length;

    return NextResponse.json({
      stats: { professionals, clients, activeRequests, pendingValidation, unreadMessages, emailsPending, emailsFailed },
      pendingProfessionals,
      allProfessionals,
      riskFlags,
      requests,
      auditLogs,
      analytics: {
        launchDate: launchSetting?.value ?? null,
        visitsTotal,
        visitsSinceLaunch,
        requestsByCategory,
        requestsTotal,
        offersByCategory,
        offersTotal,
      },
    });
  } catch (error: any) {
    console.error('Admin dashboard error:', error);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
