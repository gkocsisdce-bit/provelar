'use client';

import { Calculator, TrendingUp, ShieldCheck, Scale, ChevronRight, Search, UserPlus, BadgeCheck, Lock, FileCheck2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FadeIn, SlideIn, Stagger, StaggerItem, HoverLift } from '@/components/ui/animate';
import Link from 'next/link';
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const TILES = [
  {
    id: 'ACCOUNTANT',
    icon: Calculator,
    title: 'Könyvelők',
    description: 'Egyszeres és kettős könyvvitel, bérszámfejtés, adóbevallások, mérlegkészítés.',
    color: 'from-blue-500/10 to-blue-600/5',
    iconColor: 'text-blue-600',
  },
  {
    id: 'TAX_ADVISOR',
    icon: TrendingUp,
    title: 'Adózási szakértők',
    description: 'Adótervezés, adóoptimalizálás, NAV előtti képviselet, szakértői állásfoglalások.',
    color: 'from-emerald-500/10 to-emerald-600/5',
    iconColor: 'text-emerald-600',
  },
  {
    id: 'AUDITOR',
    icon: ShieldCheck,
    title: 'Könyvvizsgálók',
    description: 'Kötelező és önkéntes könyvvizsgálat, pénzügyi átvilágítás, apportértékelés.',
    color: 'from-violet-500/10 to-violet-600/5',
    iconColor: 'text-violet-600',
  },
  {
    id: 'LAWYER',
    icon: Scale,
    title: 'Ügyvédek',
    description: 'Cégalapítás, szerződések, ingatlanjog, munkaügy, peres és nemperes képviselet.',
    color: 'from-amber-500/10 to-amber-600/5',
    iconColor: 'text-amber-600',
  },
];

const CATEGORY_LABELS: Record<string, string> = {
  ACCOUNTANT: 'könyvelő',
  TAX_ADVISOR: 'adózási szakértő',
  AUDITOR: 'könyvvizsgáló',
  LAWYER: 'ügyvéd',
};

export function HomeContent({ counts }: { counts: Record<string, number> }) {
  const [openDialog, setOpenDialog] = useState<string | null>(null);
  const [proDialog, setProDialog] = useState(false);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary/5 via-background to-accent/5 py-20 md:py-28">
        <div className="mx-auto max-w-[1200px] px-4 text-center">
          <FadeIn>
            <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight text-foreground">
              Találja meg a <span className="text-primary">legjobb szakértőt</span>
            </h1>
            <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
              Könyvelők, adózási szakértők, könyvvizsgálók és ügyvédek – egy helyen, ellenőrzött minőségben.
            </p>
          </FadeIn>

          {/* Két fő belépési pont */}
          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
            <HoverLift>
              <Card
                className="h-full cursor-pointer border-0 bg-gradient-to-br from-primary/10 to-primary/5 shadow-[var(--shadow-md)] transition-all"
                onClick={() => (window.location.href = '/igeny')}
              >
                <CardContent className="p-8 text-center flex flex-col items-center">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-background shadow-sm text-primary">
                    <Search className="h-8 w-8" />
                  </div>
                  <h3 className="font-display text-xl font-bold mb-2">Szakértőt keresek</h3>
                  <p className="text-sm text-muted-foreground mb-5">
                    Írja le, milyen szakértőt keres, és kérjen személyre szabott ajánlatokat.
                  </p>
                  <div className="mt-auto w-full flex flex-col items-center gap-2">
                    <Link href="/igeny" className="w-full">
                      <Button size="lg" className="w-full text-base">
                        Kezdjük el <ChevronRight className="ml-1 h-4 w-4" />
                      </Button>
                    </Link>
                    <Link
                      href="/bejelentkezes?callbackUrl=/igeny"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-block py-2 text-sm text-muted-foreground hover:text-primary underline underline-offset-4"
                    >
                      Már van fiókom? Belépek
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </HoverLift>

            <HoverLift>
              <Card
                className="h-full cursor-pointer border-0 bg-gradient-to-br from-accent/10 to-accent/5 shadow-[var(--shadow-md)] transition-all"
                onClick={() => setProDialog(true)}
              >
                <CardContent className="p-8 text-center flex flex-col items-center">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-background shadow-sm text-accent">
                    <UserPlus className="h-8 w-8" />
                  </div>
                  <h3 className="font-display text-xl font-bold mb-2">Szakértő vagyok</h3>
                  <p className="text-sm text-muted-foreground mb-5">
                    Csatlakozzon a platformhoz, és fogadjon új ügyfeleket szakterületén.
                  </p>
                  <div className="mt-auto w-full flex flex-col items-center gap-2">
                    <Button size="lg" variant="outline" className="w-full text-base" onClick={(e) => { e.stopPropagation(); setProDialog(true); }}>
                      Tudjon meg többet <ChevronRight className="ml-1 h-4 w-4" />
                    </Button>
                    <Link
                      href="/bejelentkezes"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-block py-2 text-sm text-muted-foreground hover:text-primary underline underline-offset-4"
                    >
                      Már van fiókom? Belépek
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </HoverLift>
          </div>
        </div>
      </section>

      {/* Szakértő vagyok dialog */}
      <Dialog open={proDialog} onOpenChange={setProDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display">Szakértő vagyok</DialogTitle>
          </DialogHeader>
          <div className="py-2">
            <p className="text-sm text-muted-foreground text-center">
              Regisztráljon szolgáltatóként, töltse fel bemutatkozását, és küldjön ajánlatokat az Önhöz illő ügyféligényekre.
            </p>
            <div className="mt-6 flex flex-col items-center gap-3">
              <Link href="/szolgaltato-regisztracio" className="w-full">
                <Button size="lg" className="w-full text-base">
                  <UserPlus className="mr-1 h-4 w-4" /> Ingyenesen regisztrálok
                </Button>
              </Link>
              <Link href="/bejelentkezes" className="inline-block py-2 text-sm text-muted-foreground hover:text-primary underline underline-offset-4">
                Már van fiókod? Belépek
              </Link>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Category tiles */}
      <section className="py-16 md:py-20">
        <div className="mx-auto max-w-[1200px] px-4">
          <FadeIn>
            <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-center mb-10">
              Válasszon szakterületet
            </h2>
          </FadeIn>
          <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6" staggerDelay={0.1}>
            {TILES.map((tile) => {
              const Icon = tile.icon;
              const count = counts?.[tile.id] ?? 0;
              return (
                <StaggerItem key={tile.id}>
                  <HoverLift>
                    <Card
                      className={`cursor-pointer bg-gradient-to-br ${tile.color} border-0 shadow-[var(--shadow-md)] transition-all`}
                      onClick={() => setOpenDialog(tile.id)}
                    >
                      <CardContent className="p-6 text-center">
                        <div className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-background shadow-sm ${tile.iconColor}`}>
                          <Icon className="h-7 w-7" />
                        </div>
                        <h3 className="font-display text-lg font-bold mb-2">{tile.title}</h3>
                        <p className="text-sm text-muted-foreground">{tile.description}</p>
                      </CardContent>
                    </Card>
                  </HoverLift>
                </StaggerItem>
              );
            })}
          </Stagger>
        </div>
      </section>

      {/* Dialog for anonymous view */}
      <Dialog open={!!openDialog} onOpenChange={() => setOpenDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display">
              {openDialog ? TILES.find((t) => t.id === openDialog)?.title : ''}
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-base text-center">
              Jelenleg <span className="font-bold text-primary text-lg">{counts?.[openDialog ?? ''] ?? 0}</span>{' '}
              {CATEGORY_LABELS[openDialog ?? ''] ?? 'szakértő'} érhető el a platformon.
            </p>
            <p className="text-sm text-muted-foreground text-center mt-3">
              A részletes adatok és az ajánlatkérés regisztráció után elérhető.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link href="/igeny">
                <Button>Szakértőt keresek</Button>
              </Link>
              <Button variant="outline" onClick={() => setOpenDialog(null)}>Bezárás</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* How it works */}
      <section className="py-16 bg-muted/30">
        <div className="mx-auto max-w-[1200px] px-4">
          <FadeIn>
            <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-center mb-10">
              Hogyan működik?
            </h2>
          </FadeIn>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { step: '1', title: 'Írja le igényét', desc: 'Töltse ki az űrlapot és adja meg, milyen szakértőt keres.' },
              { step: '2', title: 'Kapjon ajánlatokat', desc: 'Ellenőrzött szakértők személyre szabott ajánlatokat küldenek.' },
              { step: '3', title: 'Válasszon', desc: 'Hasonlítsa össze az ajánlatokat és válassza a legjobbat.' },
            ].map((item) => (
              <SlideIn key={item.step} from="bottom">
                <Card className="text-center border-0 shadow-[var(--shadow-md)]">
                  <CardContent className="p-6">
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground font-display font-bold text-xl">
                      {item.step}
                    </div>
                    <h3 className="font-display text-lg font-bold mb-2">{item.title}</h3>
                    <p className="text-sm text-muted-foreground">{item.desc}</p>
                  </CardContent>
                </Card>
              </SlideIn>
            ))}
          </div>
        </div>
      </section>

      {/* Miért megbízható? */}
      <section className="py-16 md:py-20">
        <div className="mx-auto max-w-[1200px] px-4">
          <FadeIn>
            <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-center mb-3">
              Miért megbízható?
            </h2>
            <p className="mx-auto mb-10 max-w-2xl text-center text-muted-foreground">
              A háttérben mi gondoskodunk arról, hogy csak valódi, ellenőrzött szakemberek lássák az ön igényét – önnek nem kell keresgetnie.
            </p>
          </FadeIn>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: BadgeCheck, title: 'Ellenőrzött szakemberek', desc: 'Minden szolgáltatót kézzel ellenőrzünk: tevékenységi engedély, nyilvántartási szám és felelős személy alapján, mielőtt ajánlatot adhatnának.' },
              { icon: Lock, title: 'Az ön adatai védettek', desc: 'Nincs nyilvános adatlap és kereshető profil. Elérhetőségeit csak az a szakember látja, akinek ajánlatát ön elfogadja.' },
              { icon: FileCheck2, title: 'Átlátható ajánlatok', desc: 'Az ajánlatokat egy helyen, egyértelmű díjakkal hasonlíthatja össze, majd nyugodtan választhatja ki a legjobbat.' },
            ].map((item) => (
              <SlideIn key={item.title} from="bottom">
                <Card className="h-full border-0 shadow-[var(--shadow-md)]">
                  <CardContent className="p-6">
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <item.icon className="h-6 w-6" />
                    </div>
                    <h3 className="font-display text-lg font-bold mb-2">{item.title}</h3>
                    <p className="text-sm text-muted-foreground">{item.desc}</p>
                  </CardContent>
                </Card>
              </SlideIn>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
