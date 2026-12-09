import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { LoginForm } from './_components/login-form';
import { BRAND_NAME } from '@/lib/brand';

export const metadata = {
  robots: { index: false, follow: false },
  title: 'Bejelentkezés',
  description: 'Jelentkezzen be igényei és ajánlatai kezeléséhez.',
};

export default async function LoginPage() {
  const session = await auth();
  if (session) {
    const role = (session.user as any)?.role;
    if (role === 'ADMIN') redirect('/admin');
    if (role === 'PROFESSIONAL') redirect('/szolgaltato');
    redirect('/ugyfel');
  }
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 flex items-center justify-center py-12 px-4">
        <LoginForm />
      </main>
      <Footer />
    </div>
  );
}
