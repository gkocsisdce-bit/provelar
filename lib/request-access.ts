import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

/** A bejelentkezett felhasználó azonosítója, vagy null. */
export async function currentUserId(): Promise<string | null> {
  const session = await auth();
  return ((session?.user as any)?.id as string) ?? null;
}

/** Az ajánlat, ha a bejelentkezett felhasználó az igény gazdája (ügyfél vagy kereső szolgáltató). */
export async function offerOwnedByRequester(offerId: string, userId: string) {
  const offer = await prisma.offer.findUnique({
    where: { id: offerId },
    include: {
      serviceRequest: { include: { user: { select: { id: true, name: true, email: true, phone: true, market: true } } } },
      professional: { include: { user: { select: { name: true, email: true, phone: true, market: true } } } },
    },
  });
  if (!offer || offer.serviceRequest.userId !== userId) return null;
  return offer;
}
