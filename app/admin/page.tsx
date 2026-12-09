import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { AdminDashboard } from './_components/admin-dashboard';
import { BRAND_NAME } from '@/lib/brand';

export const dynamic = 'force-dynamic';

export const metadata = {
  robots: { index: false, follow: false },
  title: 'Adminisztráció',
  description: 'Szolgáltatók elbírálása és a portál statisztikái.',
};

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user) redirect('/bejelentkezes');
  if ((session.user as any).role !== 'ADMIN') redirect('/');
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-8">
        <div className="mx-auto max-w-[1200px] px-4">
          <AdminDashboard />
        </div>
      </main>
      <Footer />
    </div>
  );
}
