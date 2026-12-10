import { prisma } from '@/lib/prisma';
import { fileUrl } from '@/lib/storage';
import { isRequestExpired } from '@/lib/deadline';
import {
  contactLimitFor,
  PROFESSIONAL_FOR_CLIENT,
  aliasFor,
  decisionDeadlineOf,
  isRevealed,
  neutralSortKey,
  offerCutoff,
  phaseOf,
  providerViewForClient,
} from '@/lib/workflow';

// Az igények nézetei: mit lát az ügyfél (vagy a kereső szolgáltató) a saját igényeiről,
// és mit lát az ajánlattevő szolgáltató a neki szóló igényekről. A névtelenítés itt történik.

function effectiveStatus(r: { status: string; deadline: Date | null; extendedDeadline: Date | null }): string {
  if ((r.status === 'ACTIVE' || r.status === 'EXTENDED') && isRequestExpired(r.deadline, r.extendedDeadline)) return 'EXPIRED';
  return r.status;
}

/** Az igénylő saját igényei, névtelen ajánlattevőkkel, semleges sorrendben. */
export async function requesterView(userId: string) {
  const requests = await prisma.serviceRequest.findMany({
    where: { userId },
    include: {
      offers: { include: { professional: PROFESSIONAL_FOR_CLIENT } },
      supplements: { orderBy: { createdAt: 'asc' } },
      messages: { select: { professionalId: true, senderRole: true, readAt: true, createdAt: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return requests.map((r) => {
    const { offers, messages, supplements, ...rest } = r as any;
    const threads = new Map<string, { unread: number; lastAt: Date; count: number }>();
    for (const m of messages) {
      const t = threads.get(m.professionalId) ?? { unread: 0, lastAt: m.createdAt, count: 0 };
      t.count++;
      if (m.senderRole === 'PROVIDER' && !m.readAt) t.unread++;
      if (m.createdAt > t.lastAt) t.lastAt = m.createdAt;
      threads.set(m.professionalId, t);
    }
    const offerViews = offers
      .map((o: any) => {
        const provider: any = providerViewForClient(r.id, o, o.professional, r.targetCountry);
        if (provider.logoPath) {
          try {
            provider.logoUrl = fileUrl(provider.logoPath);
          } catch {
            provider.logoUrl = null;
          }
        }
        delete provider.logoPath;
        const t = threads.get(o.professionalId);
        return {
          id: o.id,
          professionalId: o.professionalId,
          status: o.status,
          priceNet: o.priceNet,
          priceAccounting: o.priceAccounting,
          priceTaxAdvisor: o.priceTaxAdvisor,
          currency: o.currency,
          feeType: o.feeType,
          isVatPayer: o.isVatPayer,
          readAt: o.readAt,
          contactedAt: o.contactedAt,
          revisedAfterSupplementAt: o.revisedAfterSupplementAt,
          createdAt: o.createdAt,
          provider,
          unreadMessages: t?.unread ?? 0,
          messageCount: t?.count ?? 0,
          _sort: neutralSortKey(r.id, o.professionalId),
        };
      })
      .sort((a: any, b: any) => (a._sort < b._sort ? -1 : 1))
      .map(({ _sort, ...o }: any) => o);

    const offerProfIds = new Set(offers.map((o: any) => o.professionalId));
    const questionThreads = Array.from(threads.entries())
      .filter(([pid]) => !offerProfIds.has(pid))
      .map(([pid, t]) => ({ professionalId: pid, alias: aliasFor(r.id, pid), unread: t.unread, count: t.count, lastAt: t.lastAt }));

    return {
      ...rest,
      status: effectiveStatus(r),
      phase: phaseOf(r),
      offerCutoff: offerCutoff(r),
      decisionDeadline: r.status === 'CLOSED' ? null : decisionDeadlineOf(r),
      contactsUsed: offers.filter((o: any) => !!o.contactedAt).length,
      contactLimit: contactLimitFor(r.originMarket),
      supplements: supplements.map((s: any) => ({ id: s.id, body: s.body, createdAt: s.createdAt })),
      offers: offerViews,
      questionThreads,
    };
  });
}

/**
 * Az ajánlattevő nézete egy listányi igényről: az ügyfél csak a kapcsolatfelvétel vagy a megbízás
 * után látható névvel és elérhetőséggel. Hozzáfűzi a kiegészítéseket és a saját beszélgetést.
 */
export async function attachProviderExtras(requests: any[], professionalId: string) {
  const ids = requests.map((r) => r.id);
  const [supps, msgs, users] = await Promise.all([
    prisma.requestSupplement.findMany({ where: { serviceRequestId: { in: ids } }, orderBy: { createdAt: 'asc' } }),
    prisma.requestMessage.findMany({
      where: { serviceRequestId: { in: ids }, professionalId },
      select: { serviceRequestId: true, senderRole: true, readAt: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.user.findMany({
      where: { id: { in: requests.map((r) => r.userId) } },
      select: { id: true, name: true, email: true, phone: true },
    }),
  ]);
  const userById = new Map(users.map((u) => [u.id, u]));
  return requests.map((r) => {
    const myOffer = (r.offers ?? [])[0];
    const revealed = !!myOffer && isRevealed(myOffer);
    const thread = msgs.filter((m) => m.serviceRequestId === r.id);
    const last = thread[thread.length - 1];
    const u = userById.get(r.userId);
    const { user: _u, ipAddress: _ip, ...rest } = r;
    return {
      ...rest,
      status: effectiveStatus(r),
      phase: phaseOf(r),
      offerCutoff: offerCutoff(r),
      client: revealed && u ? { name: u.name, email: u.email, phone: u.phone } : null,
      supplements: supps.filter((s) => s.serviceRequestId === r.id).map((s) => ({ id: s.id, body: s.body, createdAt: s.createdAt })),
      thread: {
        count: thread.length,
        unread: thread.filter((m) => m.senderRole === 'CLIENT' && !m.readAt).length,
        waitingForClient: !revealed && last?.senderRole === 'PROVIDER',
      },
    };
  });
}
