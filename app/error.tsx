'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Oldal hiba:', error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 flex items-center justify-center px-4 py-20">
        <div className="mx-auto max-w-md text-center">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <AlertTriangle className="h-10 w-10" />
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Hiba történt</h1>
          <p className="mt-3 text-muted-foreground">
            Váratlan hiba lépett fel az oldal betöltése közben. Kérjük, próbálja újra néhány másodperc múlva – ha a probléma továbbra is fennáll, térjen vissza a főoldalra.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button size="lg" className="w-full sm:w-auto" onClick={() => reset()}><RotateCcw className="mr-2 h-4 w-4" /> Újrapróbálom</Button>
            <Link href="/" className="w-full sm:w-auto">
              <Button size="lg" variant="outline" className="w-full"><Home className="mr-2 h-4 w-4" /> Vissza a főoldalra</Button>
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
