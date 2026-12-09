import Link from 'next/link';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { Button } from '@/components/ui/button';
import { Compass, Home, Search } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 flex items-center justify-center px-4 py-20">
        <div className="mx-auto max-w-md text-center">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Compass className="h-10 w-10" />
          </div>
          <p className="font-display text-5xl font-bold tracking-tight text-primary">404</p>
          <h1 className="mt-3 font-display text-2xl font-bold tracking-tight">Az oldal nem található</h1>
          <p className="mt-3 text-muted-foreground">
            A keresett oldal nem létezik, vagy időközben elérhetetlenné vált. Ellenőrizze a címet, vagy térjen vissza a főoldalra.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href="/" className="w-full sm:w-auto">
              <Button size="lg" className="w-full"><Home className="mr-2 h-4 w-4" /> Vissza a főoldalra</Button>
            </Link>
            <Link href="/igeny" className="w-full sm:w-auto">
              <Button size="lg" variant="outline" className="w-full"><Search className="mr-2 h-4 w-4" /> Szakértőt keresek</Button>
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
