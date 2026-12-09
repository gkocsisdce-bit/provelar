import { seoAlternates } from '@/lib/seo';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { ShieldCheck } from 'lucide-react';
import { BRAND_NAME } from '@/lib/brand';

export const metadata = {
  alternates: seoAlternates('/adatvedelem'),
  title: 'Adatvédelmi tájékoztató',
  description: `Adatkezelési és adatvédelmi tájékoztató – ${BRAND_NAME}`,
};

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-10 md:py-16">
        <div className="mx-auto max-w-[800px] px-4">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10">
              <ShieldCheck className="h-6 w-6 text-primary" />
            </div>
            <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">
              Adatvédelmi tájékoztató
            </h1>
          </div>

          <div className="rounded-xl border border-border bg-muted/30 p-5 md:p-6">
            <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
              Ez az oldal hamarosan a teljes adatvédelmi és adatkezelési
              tájékoztatóval töltődik fel. Addig is: személyes adatait kizárólag
              a szakértői ajánlatkérés lebonyolításához használjuk, és harmadik
              félnek nem adjuk át marketing célból.
            </p>
            <p className="mt-4 text-sm md:text-base text-muted-foreground leading-relaxed">
              Kérdés esetén keresse ügyfélszolgálatunkat. A végleges
              tájékoztató tartalmazni fogja az adatkezelő adatait, a kezelt
              adatok körét, a kezelés célját és jogalapját, a megőrzési időt,
              valamint az Ön jogait (hozzáférés, helyesbítés, törlés,
              tiltakozás).
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
