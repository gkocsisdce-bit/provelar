import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { ProfessionalRegistrationForm } from './_components/registration-form';
import { seoAlternates } from '@/lib/seo';
import { PortalStatus } from '@/components/portal-status';
import { ProviderLaunchNotice } from '@/components/provider-launch-notice';
import { ALL_COUNTIES, getLaunchState, activeCountyCount } from '@/lib/launch';

export const dynamic = 'force-dynamic';

export const metadata = {
  alternates: seoAlternates('/szolgaltato-regisztracio'),
  title: 'Szolgáltatói regisztráció',
  description: 'Regisztráljon szolgáltatóként, és kapjon releváns ajánlatkéréseket ügyfelektől a szakterületén.',
};

export default async function ProfessionalRegistrationPage() {
  const launch = await getLaunchState();
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-8 md:py-12">
        <div className="mx-auto max-w-[800px] px-4">
          <PortalStatus openCount={activeCountyCount(launch)} allCount={ALL_COUNTIES.length} className="mb-4" />
          <ProviderLaunchNotice openCounties={launch.openCounties} allCount={ALL_COUNTIES.length} />
          <ProfessionalRegistrationForm />
        </div>
      </main>
      <Footer />
    </div>
  );
}
