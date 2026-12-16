import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { LinkLogin } from './_components/link-login';

export const dynamic = 'force-dynamic';

export const metadata = {
  robots: { index: false, follow: false },
  title: 'Belépés',
};

export default async function LinkLoginPage({ searchParams }: { searchParams: Promise<{ t?: string; to?: string }> }) {
  const { t, to } = await searchParams;
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-12">
        <div className="mx-auto flex max-w-md flex-col items-center px-4">
          <LinkLogin token={t || ''} to={to || '/ugyfel'} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
