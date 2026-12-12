import { prisma } from '@/lib/prisma';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { aliasFor, categoryLabel } from '@/lib/workflow';

export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false, follow: false }, title: 'Visszajelzés' };

// Egykattintásos levél-linkek megerősítő oldala. A linkre kattintva még nem történik semmi:
// a választást a gombbal kell megerősíteni (így a levelezők automatikus linkellenőrzése sem
// indít el döntést).

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 px-4 py-10">
        <div className="mx-auto max-w-md rounded border bg-background p-5 sm:p-6">
          <h1 className="font-display text-xl font-semibold mb-3">{title}</h1>
          <div className="space-y-4 text-[15px] leading-relaxed">{children}</div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function Confirm({ token, v, label }: { token: string; v: string; label: string }) {
  return (
    <form method="post" action={`/api/d/${token}`}>
      <input type="hidden" name="v" value={v} />
      <button type="submit" className="w-full rounded bg-primary px-4 py-3 text-base font-medium text-primary-foreground">
        {label}
      </button>
    </form>
  );
}

export default async function ActionPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ v?: string; done?: string; err?: string }>;
}) {
  const { token } = await params;
  const { v = '', done, err } = await searchParams;

  if (err) {
    const msg: Record<string, string> = {
      expired: 'Ez a link lejárt. Kérjük, lépjen be a portálra.',
      closed: 'Ez az igény már lezárult, ezért itt már nincs teendő.',
      bad: 'Ez a link nem érvényes.',
      server: 'Hiba történt. Kérjük, próbálja újra később, vagy lépjen be a portálra.',
    };
    return <Box title="Visszajelzés"><p>{msg[err] ?? msg.bad}</p></Box>;
  }
  if (done) {
    const msg: Record<string, string> = {
      yes: 'Köszönjük a visszajelzést, és gratulálunk a megbízáshoz!',
      no: 'Köszönjük a visszajelzést.',
      award: 'Köszönjük! Rögzítettük a választását, az igényt lezártuk, és az ajánlattevőket tájékoztattuk.',
      later: 'Rendben, az igénye nyitva marad a döntési idő végéig.',
      none: 'Rendben, az igényt lezártuk, és az ajánlattevőket tájékoztattuk.',
      deny: 'Köszönjük, rögzítettük. Az igénye nyitva marad a döntési idő végéig.',
    };
    return <Box title="Köszönjük"><p>{msg[done] ?? 'Köszönjük!'}</p></Box>;
  }

  const t = await prisma.actionToken.findUnique({ where: { id: token } });
  if (!t || t.expiresAt < new Date()) return <Box title="Visszajelzés"><p>Ez a link lejárt vagy nem érvényes.</p></Box>;
  const sr = await prisma.serviceRequest.findUnique({
    where: { id: t.serviceRequestId },
    include: { offers: { include: { professional: { select: { companyName: true, user: { select: { name: true } } } } } } },
  });
  if (!sr) return <Box title="Visszajelzés"><p>Ez a link nem érvényes.</p></Box>;
  const cat = categoryLabel(sr.categories);

  if (t.kind === 'PROVIDER_OUTCOME') {
    if (v !== 'yes' && v !== 'no') return <Box title="Visszajelzés"><p>Ez a link nem érvényes.</p></Box>;
    return (
      <Box title="Kapott megbízást?">
        <p>A(z) <strong>{cat}</strong> területen leadott igénnyel kapcsolatban:</p>
        <p className="font-medium">{v === 'yes' ? 'Igen, megbízást kaptam ettől az ügyféltől.' : 'Nem kaptam megbízást ettől az ügyféltől.'}</p>
        <Confirm token={token} v={v} label="Megerősítem" />
      </Box>
    );
  }

  if (sr.status === 'CLOSED') return <Box title="Visszajelzés"><p>Ez az igény már lezárult, ezért itt már nincs teendő.</p></Box>;

  let text = '';
  if (v === 'later') text = 'Még nem döntöttem. Az igény nyitva marad a döntési idő végéig.';
  else if (v === 'none') text = 'Egyik ajánlatot sem választom. Az igényt lezárjuk, és az ajánlattevőket tájékoztatjuk.';
  else if (v.startsWith('deny:')) {
    const o = sr.offers.find((x) => x.id === v.slice(5));
    if (!o) return <Box title="Visszajelzés"><p>Ez a link nem érvényes.</p></Box>;
    const name = o.professional?.companyName || o.professional?.user?.name || aliasFor(sr.id, o.professionalId);
    text = `Nem bíztam meg őt: ${name}${/[.!?]$/.test(name) ? '' : '.'} Az igény nyitva marad.`;
  } else if (v.startsWith('award:')) {
    const o = sr.offers.find((x) => x.id === v.slice(6));
    if (!o) return <Box title="Visszajelzés"><p>Ez a link nem érvényes.</p></Box>;
    const name = o.professional?.companyName || o.professional?.user?.name || aliasFor(sr.id, o.professionalId);
    text = `Őt bíztam meg: ${name}${/[.!?]$/.test(name) ? '' : '.'} Az igényt lezárjuk, a többi ajánlattevőt tájékoztatjuk.`;
  } else return <Box title="Visszajelzés"><p>Ez a link nem érvényes.</p></Box>;

  return (
    <Box title="Döntés az ajánlatokról">
      <p>A(z) <strong>{cat}</strong> területen leadott igényével kapcsolatban:</p>
      <p className="font-medium">{text}</p>
      <Confirm token={token} v={v} label="Megerősítem" />
      <p className="text-sm text-muted-foreground">Ha nem ezt szerette volna, egyszerűen zárja be ezt az oldalt.</p>
    </Box>
  );
}
