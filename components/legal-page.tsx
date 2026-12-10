import type { ReactNode } from 'react';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { LEGAL_EFFECTIVE_DATE, LEGAL_VERSION, TODO } from '@/lib/legal';

// Közös keret a jogi oldalakhoz: cím, hatályosság, egységes tipográfia.
export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-10 md:py-16">
        <article className="mx-auto max-w-[820px] px-4 legal-content">
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground mb-2">{title}</h1>
          <p className="text-sm text-muted-foreground mb-8">
            Hatályos: {LEGAL_EFFECTIVE_DATE} · Változat: {LEGAL_VERSION}
          </p>
          <div className="space-y-6 text-[15px] leading-relaxed text-foreground [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:mt-10 [&_h2]:mb-3 [&_h3]:font-semibold [&_h3]:mt-6 [&_h3]:mb-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-1 [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto sm:[&_table]:table [&_table]:w-full [&_table]:text-sm [&_th]:min-w-[7rem] [&_td]:min-w-[7rem] [&_a]:break-all [&_th]:text-left [&_th]:font-semibold [&_th]:border-b [&_th]:py-2 [&_th]:pr-3 [&_td]:border-b [&_td]:py-2 [&_td]:pr-3 [&_td]:align-top [&_a]:text-primary [&_a]:underline">
            {children}
          </div>
        </article>
      </main>
      <Footer />
    </div>
  );
}

/** Kitöltendő adat kiemelve, hogy élesítés előtt ne maradjon észrevétlenül. */
export function V({ children }: { children: string }) {
  if (children === TODO) return <mark className="bg-amber-200 px-1 rounded">{TODO}</mark>;
  return <>{children}</>;
}
