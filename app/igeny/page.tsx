import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { SmartForm } from './_components/smart-form';
import { seoAlternates } from '@/lib/seo';
import { getCurrentMarket } from '@/lib/markets';
import { requestFormEngine } from '@/lib/forms/registry';
import { makeT } from '@/lib/i18n';
import { auth } from '@/auth';
import { ALL_COUNTIES, getLaunchState, isValidInvite, activeCountyCount } from '@/lib/launch';
import { PortalStatus } from '@/components/portal-status';
import { LaunchGate } from './_components/launch-gate';

export const dynamic = 'force-dynamic';

export const metadata = {
  alternates: seoAlternates('/igeny'),
  title: 'Szakértőt keresek',
  description: 'Írja le igényét, és ellenőrzött könyvelők, adótanácsadók, könyvvizsgálók és ügyvédek küldenek önnek személyre szabott ajánlatot.',
};

export default async function ServiceRequestPage({ searchParams }: { searchParams: Promise<{ meghivo?: string }> }) {
  // Az űrlapot a célország határozza meg (lib/forms/registry). Egyelőre a felület piaca a célország;
  // határon átnyúló kérésnél itt választható majd másik ország.
  const market = await getCurrentMarket();
  const engine = requestFormEngine(market.code);
  const t = makeT(market.language);
  // Megyénkénti indulás: amíg van zárt megye, előbb a megyét kérjük. Meghívóval és adminnak nincs kapu.
  const { meghivo } = await searchParams;
  const [launch, session, inviteOk] = await Promise.all([getLaunchState(), auth(), isValidInvite(meghivo)]);
  const isAdmin = (session?.user as any)?.role === 'ADMIN';
  const gated = launch.gatingActive && !isAdmin && !inviteOk;
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-8 md:py-12">
        <div className="mx-auto max-w-[800px] px-4">
          {engine === 'legacy-hu' ? (
            gated ? (
              <>
                <PortalStatus openCount={activeCountyCount(launch)} allCount={ALL_COUNTIES.length} className="mb-6" />
                <LaunchGate counties={ALL_COUNTIES} openCounties={launch.openCounties} closedCats={launch.closedCats} />
              </>
            ) : (
              <SmartForm invite={inviteOk ? meghivo : undefined} />
            )
          ) : (
            <p className="text-center text-muted-foreground">{t('request.comingSoon')}</p>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
