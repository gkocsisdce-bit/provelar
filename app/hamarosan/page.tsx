import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { ALL_COUNTIES } from '@/lib/launch';
import { PublicWaitlist } from './_components/public-waitlist';

export const metadata = {
  title: 'Hamarosan indul',
  description: 'A Provelar hamarosan indul. Iratkozzon fel, és értesítjük, amint ajánlatot kérhet, vagy szolgáltatóként csatlakozhat.',
  robots: { index: false, follow: true },
};

// Nyilvános feliratkozó oldal. Amíg a portál a jelszavas kapu mögött van, de a nyilvános oldalak
// (kezdőlap, helyi oldalak, cikkek) már elérhetők (PUBLIC_PAGES=on), ide jut a látogató, ha
// ajánlatot kérne, regisztrálna vagy belépne.
export default async function Page({ searchParams }: { searchParams: Promise<{ kinek?: string; megye?: string }> }) {
  const { kinek, megye } = await searchParams;
  const initialRole = kinek === 'szakember' ? 'szakember' : 'ugyfel';
  const initialCounty = megye && ALL_COUNTIES.includes(megye) ? megye : '';
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-8 md:py-12">
        <div className="mx-auto max-w-[640px] px-4">
          <h1 className="font-display text-3xl font-semibold leading-tight sm:text-4xl">A Provelar hamarosan indul</h1>
          <p className="mt-4 text-muted-foreground">
            Jelenleg a szolgáltatók ellenőrzése és a portál utolsó simításai zajlanak. Adja meg e-mail-címét,
            és egyetlen levélben értesítjük, amint ajánlatot kérhet, vagy szolgáltatóként regisztrálhat.
          </p>
          <div className="mt-8">
            <PublicWaitlist counties={ALL_COUNTIES} initialRole={initialRole} initialCounty={initialCounty} />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
