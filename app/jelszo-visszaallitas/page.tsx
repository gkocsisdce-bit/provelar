import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { ResetForm } from './_components/reset-form';
import { prisma } from '@/lib/prisma';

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
  // A link érvényességét már a megnyitáskor ellenőrizzük, hogy ne csak mentéskor derüljön ki.
  let state: 'ok' | 'invalid' = 'invalid';
  if (token) {
    const u = await prisma.user.findFirst({ where: { resetToken: String(token).trim() }, select: { resetTokenExpires: true } });
    if (u?.resetTokenExpires && u.resetTokenExpires.getTime() > Date.now()) state = 'ok';
  }
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-12">
        <div className="mx-auto flex max-w-md flex-col items-center px-4">
          <ResetForm token={state === 'ok' ? token || '' : ''} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
