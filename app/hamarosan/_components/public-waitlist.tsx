'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CATEGORIES } from '@/lib/constants';

type Role = 'ugyfel' | 'szakember';

export function PublicWaitlist({ counties, initialRole, initialCounty }: { counties: string[]; initialRole: Role; initialCounty: string }) {
  const [role, setRole] = useState<Role>(initialRole);
  const [email, setEmail] = useState('');
  const [county, setCounty] = useState(initialCounty);
  const [cats, setCats] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState(''); // rejtett mező (robotszűrő)
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const pro = role === 'szakember';
  const toggle = (id: string) => setCats((p) => (p.includes(id) ? p.filter((c) => c !== id) : [...p, id]));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!county) { setError(pro ? 'Kérjük, válassza ki, melyik megyében dolgozik.' : 'Kérjük, válassza ki a megyét.'); return; }
    if (pro && !cats.length) { setError('Kérjük, jelölje be a szakterületét.'); return; }
    if (!consent) { setError('Kérjük, jelölje be, hogy értesítést kér.'); return; }
    setBusy(true);
    try {
      const r = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, county, categories: cats, consent, website, role }),
      });
      const d = await r.json().catch(() => null);
      if (!r.ok) setError(d?.error || 'Nem sikerült. Kérjük, próbálja újra.');
      else setDone(true);
    } catch {
      setError('Nem sikerült. Kérjük, próbálja újra.');
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <Card>
        <CardContent className="space-y-2 p-6">
          <p className="font-display text-2xl font-semibold">Köszönjük, rögzítettük</p>
          <p className="text-muted-foreground">
            {pro
              ? 'Amint a szolgáltatói regisztráció megnyílik, egyetlen levélben értesítjük.'
              : 'Amint a megyéjében ajánlatot kérhet, egyetlen levélben értesítjük.'}{' '}
            Visszaigazoló levelet is küldtünk.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-6">
        <div role="tablist" aria-label="Kinek szól a feliratkozás" className="mb-6 grid grid-cols-2 gap-2">
          {([['ugyfel', 'Ajánlatot kérnék'], ['szakember', 'Szolgáltatóként csatlakoznék']] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={role === id}
              onClick={() => { setRole(id); setError(''); }}
              className={`min-h-[44px] rounded border px-3 text-sm font-medium ${role === id ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
            >
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <Label htmlFor="pw-email">E-mail-cím *</Label>
            <Input id="pw-email" type="email" required value={email} onChange={(e: any) => setEmail(e.target.value)} placeholder="pelda@email.hu" className="mt-1" autoComplete="email" />
          </div>
          <div>
            <Label htmlFor="pw-county">{pro ? 'Melyik megyében dolgozik? *' : 'Melyik megyében keres szakembert? *'}</Label>
            <Select value={county} onValueChange={setCounty}>
              <SelectTrigger id="pw-county" className="mt-1"><SelectValue placeholder="Válasszon megyét" /></SelectTrigger>
              <SelectContent>
                {counties.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <fieldset>
            <legend className="text-sm font-medium">
              {pro ? 'Szakterülete *' : <>Milyen szakértőre lesz szüksége? <span className="font-normal text-muted-foreground">(nem kötelező)</span></>}
            </legend>
            <div className="mt-2 grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
              {CATEGORIES.map((c) => (
                <label key={c.id} className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded border px-3 text-sm">
                  <Checkbox checked={cats.includes(c.id)} onCheckedChange={() => toggle(c.id)} />
                  {c.label}
                </label>
              ))}
            </div>
          </fieldset>
          <div aria-hidden className="absolute left-[-10000px] h-0 w-0 overflow-hidden">
            <label>Weboldal<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
          </div>
          <label className="flex cursor-pointer items-start gap-2 text-sm">
            <Checkbox checked={consent} onCheckedChange={(v) => setConsent(v === true)} className="mt-0.5" />
            <span>
              {pro
                ? 'Hozzájárulok, hogy a Provelar e-mailben értesítsen, amikor a szolgáltatói regisztráció megnyílik.'
                : 'Hozzájárulok, hogy a Provelar e-mailben értesítsen, amikor megyémben elindul az ajánlatkérés.'}{' '}
              Az értesítés után 30 napon belül a címet töröljük; bármikor leiratkozhatok. Részletek:{' '}
              <Link href="/adatvedelem" target="_blank" className="underline">adatvédelmi tájékoztató</Link>.
            </span>
          </label>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={busy}>Értesítést kérek</Button>
        </form>
      </CardContent>
    </Card>
  );
}
