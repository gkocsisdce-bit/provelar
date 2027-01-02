import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { ProfessionalDashboard } from './_components/professional-dashboard';
import { PortalStatus } from '@/components/portal-status';
import { ProviderLaunchNotice } from '@/components/provider-launch-notice';
import { ReferralCard } from '@/components/referral-card';
import { ALL_COUNTIES, countiesCoveredBy, getLaunchState, activeCountyCount } from '@/lib/launch';

export const dynamic = 'force-dynamic';

export const metadata = {
  robots: { index: false, follow: false },
  title: 'Szolgáltatói vezérlőpult',
  description: 'Beérkezett ajánlatkérések, ajánlatai és profilja egy helyen.',
};

export default async function ProfessionalPage() {
  const session = await auth();
  if (!session?.user) redirect('/bejelentkezes');
  if ((session.user as any).role !== 'PROFESSIONAL') redirect('/');
  const dbUser = await prisma.user.findUnique({ where: { id: (session.user as any).id }, select: { emailVerified: true, email: true } });
  if (dbUser && !dbUser.emailVerified) redirect(`/email-megerosites?email=${encodeURIComponent(dbUser.email)}`);
  const [launch, prof] = await Promise.all([
    getLaunchState(),
    prisma.professional.findUnique({
      where: { userId: (session.user as any).id },
      select: { acceptsOnline: true, inPersonRadiusKm: true, city: true },
    }),
  ]);
  const covered = prof ? countiesCoveredBy(prof) : undefined;
  const regionOpen = !covered || covered.some((c) => launch.openCounties.includes(c));
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-8">
        <div className="mx-auto max-w-[1200px] px-4">
          <ProfessionalDashboard
            regionOpen={regionOpen}
            launchNotice={
              launch.openCounties.length >= ALL_COUNTIES.length ? undefined : <div>
                <PortalStatus openCount={activeCountyCount(launch)} allCount={ALL_COUNTIES.length} className="mb-3" />
                <ProviderLaunchNotice openCounties={launch.openCounties} covered={covered} allCount={ALL_COUNTIES.length} />
              </div>
            }
            referral={<ReferralCard />}
          />
          {/* A „Megtalál a Provelaron” jelvény kártyája (components/badge-card.tsx) Gábor kérésére rejtve, 2026-12-15. */}
        </div>
      </main>
      <Footer />
    </div>
  );
}
