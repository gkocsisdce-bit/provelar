import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { VerifyForm } from './_components/verify-form';
import { BRAND_NAME } from '@/lib/brand';

export const dynamic = 'force-dynamic';

export const metadata = {
  robots: { index: false, follow: false },
  title: 'E-mail megerősítés',
  description: 'Erősítse meg e-mail címét a fiókja aktiválásához.',
};

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; email?: string }>;
}) {
  const { token, email } = await searchParams;
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-12">
        <div className="mx-auto flex max-w-md flex-col items-center px-4">
          <VerifyForm token={token || ''} email={email || ''} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
