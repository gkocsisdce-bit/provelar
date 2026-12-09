import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { ProfessionalRegistrationForm } from './_components/registration-form';
import { seoAlternates } from '@/lib/seo';

export const metadata = {
  alternates: seoAlternates('/szolgaltato-regisztracio'),
  title: 'Szolgáltatói regisztráció',
  description: 'Regisztráljon szakértőként, és kapjon releváns megkereséseket ügyfelektől a szakterületén.',
};

export default function ProfessionalRegistrationPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-8 md:py-12">
        <div className="mx-auto max-w-[800px] px-4">
          <ProfessionalRegistrationForm />
        </div>
      </main>
      <Footer />
    </div>
  );
}
