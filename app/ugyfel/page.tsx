import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { ClientDashboard } from './_components/client-dashboard';
import { SetPasswordCard } from './_components/set-password-card';
import { BRAND_NAME } from '@/lib/brand';

export const dynamic = 'force-dynamic';

export const metadata = {
  robots: { index: false, follow: false },
  title: 'Ügyfél vezérlőpult',
  description: 'Igényei és a beérkezett ajánlatok egy helyen.',
};

export default async function ClientPage({ searchParams }: { searchParams: Promise<{ jelszo?: string }> }) {
  const { jelszo } = await searchParams;
  const session = await auth();
  if (!session?.user) redirect('/bejelentkezes');
  if ((session.user as any).role === 'ADMIN') redirect('/admin');
  if ((session.user as any).role === 'PROFESSIONAL') redirect('/szolgaltato');
  const dbUser = await prisma.user.findUnique({ where: { id: (session.user as any).id }, select: { emailVerified: true, email: true, passwordSet: true } });
  if (dbUser && !dbUser.emailVerified) redirect(`/email-megerosites?email=${encodeURIComponent(dbUser.email)}`);
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-8">
        <div className="mx-auto max-w-[1200px] px-4">
          {dbUser?.passwordSet === false && <SetPasswordCard highlight={jelszo === '1'} />}
          <ClientDashboard />
        </div>
      </main>
      <Footer />
    </div>
  );
}
