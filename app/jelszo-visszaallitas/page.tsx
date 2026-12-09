import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { ResetForm } from './_components/reset-form';
import { BRAND_NAME } from '@/lib/brand';

export const dynamic = 'force-dynamic';

export const metadata = {
  robots: { index: false, follow: false },
  title: 'Új jelszó beállítása',
  description: 'Adjon meg új jelszót a fiókjához.',
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-12">
        <div className="mx-auto flex max-w-md flex-col items-center px-4">
          <ResetForm token={token || ''} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
