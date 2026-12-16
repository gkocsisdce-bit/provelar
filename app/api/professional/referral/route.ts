export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { marketUrl } from '@/lib/markets';
import { ensureReferralCode, REFERRAL_MAX_MONTHS } from '@/lib/referrals';
import { trialMonthsFor } from '@/lib/founders';
import { defaultDisplayName, invitesOf, inviteStats } from '@/lib/referral-invites';
import { INVITE_BONUS_DAYS, INVITE_DAILY_LIMIT } from '@/lib/referral-invite-text';

// A szolgáltató saját ajánlási adatai a vezérlőpult kártyájához.
export async function GET() {
  const session = await auth();
  const userId = (session?.user as any)?.id;
  if (!userId) return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
  const p = await prisma.professional.findUnique({
    where: { userId },
    select: { id: true, status: true, country: true, isFounder: true, referralMonths: true, companyName: true, user: { select: { name: true } }, subscription: { select: { trialMonths: true } } },
  });
  if (!p || p.status !== 'VALIDATED') return NextResponse.json({ available: false });
  const code = await ensureReferralCode(p.id);
  const approved = await prisma.professional.count({ where: { referredById: p.id, referralCreditedAt: { not: null } } });
  // A saját díjmentes időszaka (a jóváhagyáskor rögzített hossz; régi tagoknál a korábbi feltételek maradnak).
  const baseMonths = p.subscription?.trialMonths ?? trialMonthsFor(p.isFounder, p.country);
  return NextResponse.json({
    available: true,
    link: marketUrl(p.country, `/szolgaltato-regisztracio?ajanlo=${code}`),
    approved,
    monthsEarned: p.referralMonths,
    maxMonths: REFERRAL_MAX_MONTHS,
    isFounder: p.isFounder,
    baseMonths,
    displayName: defaultDisplayName(p),
    invites: await invitesOf(p.id),
    stats: await inviteStats(p.id),
    bonusDays: INVITE_BONUS_DAYS,
    dailyLimit: INVITE_DAILY_LIMIT,
  });
}
