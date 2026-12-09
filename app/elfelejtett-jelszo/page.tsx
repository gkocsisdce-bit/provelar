import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { ForgotForm } from './_components/forgot-form';
import { BRAND_NAME } from '@/lib/brand';

export const dynamic = 'force-dynamic';

export const metadata = {
  robots: { index: false, follow: false },
  title: 'Elfelejtett jelszó',
  description: 'Kérjen jelszó-visszaállító linket az e-mail címére.',
};

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-12">
        <div className="mx-auto flex max-w-md flex-col items-center px-4">
          <ForgotForm />
        </div>
      </main>
      <Footer />
    </div>
  );
}
