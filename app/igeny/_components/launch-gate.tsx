'use client';

import { countyLabel } from '@/lib/county-label';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CATEGORIES } from '@/lib/constants';
import { SmartForm } from './smart-form';
import { catListText, onlineCats as onlineCatsOf, openCatsIn } from '@/lib/launch-cats';

const KEY = 'pv_launch_county';

/**
 * Indulási kapu: amíg nem minden megye nyitott, az ügyfél előbb megadja a megyéjét.
 * Nyitott megyében jön az ajánlatkérő űrlap, zárt megyében a feliratkozás az értesítésre.
 */
export function LaunchGate({ counties, openCounties, closedCats = {} }: { counties: string[]; openCounties: string[]; closedCats?: Record<string, string[]> }) {
  const [county, setCounty] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [onlineMode, setOnlineMode] = useState(false);
  const [waitlistMode, setWaitlistMode] = useState(false);
  const gate = { openCounties, closedCats };
  const hereCats = county ? openCatsIn(gate, county) : [];
  const onlineCats = onlineCatsOf(gate);
  const closedHere = closedCats[county] ?? [];

  // Oldalfrissítés után ne kelljen újra kiválasztani.
  useEffect(() => {
    try {
      // Helyi aloldalról érkezve (?megye=Csongrád-Csanád) a megye már ki van választva.
      const fromUrl = new URLSearchParams(window.location.search).get('megye');
      if (fromUrl && counties.includes(fromUrl)) {
        setCounty(fromUrl);
        setConfirmed(true);
        sessionStorage.setItem(KEY, fromUrl);
        return;
      }
      const saved = sessionStorage.getItem(KEY);
      if (saved && counties.includes(saved)) {
        setCounty(saved);
        setConfirmed(true);
      }
    } catch {
      /* a böngésző tiltja a tárolást */
    }
  }, [counties]);

  const confirm = () => {
    if (!county) return;
    try { sessionStorage.setItem(KEY, county); } catch { /* ignore */ }
    setConfirmed(true);
  };
  const change = () => {
    try { sessionStorage.removeItem(KEY); } catch { /* ignore */ }
    setConfirmed(false);
    setWaitlistMode(false);
  };

  if (confirmed && waitlistMode) {
    return <WaitlistForm county={county} onChange={change} closedHere={closedHere} onBack={() => setWaitlistMode(false)} />;
  }

  if (confirmed && hereCats.length > 0) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Megye: <strong className="text-foreground">{county}</strong>{' '}
          <button type="button" onClick={change} className="underline underline-offset-4 hover:text-foreground">módosítás</button>
        </p>
        <SmartForm
          launchCounty={county}
          hereCats={closedHere.length ? hereCats : undefined}
          onlineCats={closedHere.length ? onlineCats : undefined}
          onWaitlist={closedHere.length ? () => setWaitlistMode(true) : undefined}
        />
      </div>
    );
  }

  if (confirmed && onlineMode) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Megye: <strong className="text-foreground">{county}</strong> · online együttműködés{' '}
          <button type="button" onClick={() => { setOnlineMode(false); change(); }} className="underline underline-offset-4 hover:text-foreground">módosítás</button>
        </p>
        <SmartForm launchCounty={county} onlineOnly onlineCats={onlineCats} />
      </div>
    );
  }

  // Online kérés zárt megyéből csak akkor, ha már legalább egy megye nyitva van.
  if (confirmed) return <WaitlistForm county={county} onChange={change} onOnline={openCounties.length > 0 ? () => setOnlineMode(true) : undefined} />;

  return (
    <Card className="mx-auto max-w-lg">
      <CardHeader>
        <CardTitle className="font-display text-2xl">Szakértőt keresek</CardTitle>
        <CardDescription>
          A Provelar szolgáltatói hálózata folyamatosan épül, az ajánlatkérés fokozatosan, régiónként indul, hogy kérésére valóban
          több ajánlat közül választhasson. Kérjük, adja meg,
          melyik megyében működik a vállalkozása, vagy ha magánszemélyként keres szakértőt, melyik megyében él.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label htmlFor="launch-county">Megye *</Label>
          <Select value={county} onValueChange={setCounty}>
            <SelectTrigger id="launch-county" className="mt-1"><SelectValue placeholder="Válasszon megyét" /></SelectTrigger>
            <SelectContent>
              {counties.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Button className="w-full" onClick={confirm} disabled={!county}>Tovább</Button>
      </CardContent>
    </Card>
  );
}

function WaitlistForm({ county, onChange, onOnline, closedHere, onBack }: {
  county: string;
  onChange: () => void;
  onOnline?: () => void;
  /** Nyitott megyében: a még zárt szakterületek (ezekre iratkozik fel). */
  closedHere?: string[];
  onBack?: () => void;
}) {
  const [email, setEmail] = useState('');
  const [cats, setCats] = useState<string[]>(closedHere?.length === 1 ? closedHere : []);
  const partial = !!closedHere?.length;
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState(''); // rejtett mező (robotszűrő)
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const toggle = (id: string) => setCats((p) => (p.includes(id) ? p.filter((c) => c !== id) : [...p, id]));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!consent) { setError('Kérjük, jelölje be, hogy értesítést kér.'); return; }
    if (partial && !cats.length) { setError('Kérjük, jelölje be, melyik szakterületre kér értesítést.'); return; }
    setBusy(true);
    try {
      const r = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, county, categories: cats, consent, website }),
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
      <Card className="mx-auto max-w-lg">
        <CardHeader>
          <CardTitle className="font-display text-2xl">Köszönjük, feliratkozott</CardTitle>
          <CardDescription>
            Amint {countyLabel(county)} területén {partial ? 'a választott szakterületen ' : ''}is kérhet ajánlatot, egyetlen levélben értesítjük. A feliratkozásról visszaigazoló levelet küldtünk.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="mx-auto max-w-lg">
      <CardHeader>
        <CardTitle className="font-display text-2xl">Hamarosan indul: {countyLabel(county)}</CardTitle>
        <CardDescription className="space-y-2">
          <span className="block">
            {partial
              ? `${countyLabel(county)} területén ${closedHere!.length > 1 ? 'ezekre a szakterületekre' : 'erre a szakterületre'} most csatlakoznak az ellenőrzött szolgáltatók: ${catListText(closedHere!)}. `
              : `${countyLabel(county)} területén most csatlakoznak az ellenőrzött szolgáltatók. `}
            Azt szeretnénk, hogy kérésére valóban több ajánlat közül választhasson, ezért az ajánlatkérést {partial ? (closedHere!.length > 1 ? 'ezeken a területeken' : 'ezen a területen') : 'itt'} akkor
            indítjuk el, amikor elegendő szolgáltató csatlakozott.
          </span>
          <span className="block">Ha megadja e-mail-címét, értesítjük, amint ajánlatot kérhet.</span>
        </CardDescription>
        <p className="text-sm">
          {onBack && (
            <button type="button" onClick={onBack} className="mr-4 text-muted-foreground underline underline-offset-4 hover:text-foreground">Vissza az ajánlatkéréshez</button>
          )}
          <button type="button" onClick={onChange} className="text-muted-foreground underline underline-offset-4 hover:text-foreground">Másik megyét választok</button>
        </p>
      </CardHeader>
      <CardContent>
        {onOnline && (<>
        <div className="mb-6 rounded border border-primary/30 bg-primary/5 p-4 text-sm">
          <p className="font-semibold">Online együttműködéssel már most kérhet ajánlatot</p>
          <p className="mt-1 text-muted-foreground">
            Ha nem ragaszkodik a személyes találkozóhoz, kérését az ország bármely részéről, online dolgozó ellenőrzött szolgáltatók is megkaphatják.
          </p>
          <Button type="button" className="mt-3" onClick={onOnline}>Online ajánlatot kérek</Button>
        </div>
        <p className="mb-3 text-sm font-medium">Vagy kérjen értesítést, amikor a személyes együttműködés is elindul:</p>
        </>)}
        <form onSubmit={submit} className="space-y-4">
          <div>
            <Label htmlFor="wl-email">E-mail-cím *</Label>
            <Input id="wl-email" type="email" required value={email} onChange={(e: any) => setEmail(e.target.value)} placeholder="pelda@email.hu" className="mt-1" autoComplete="email" />
          </div>
          <fieldset>
            <legend className="text-sm font-medium">Milyen szakértőre lesz szüksége? {partial ? '*' : <span className="font-normal text-muted-foreground">(nem kötelező)</span>}</legend>
            <div className="mt-2 grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
              {CATEGORIES.filter((c) => !partial || closedHere!.includes(c.id)).map((c) => (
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
              Hozzájárulok, hogy a Provelar e-mailben értesítsen, amikor megyémben elindul az ajánlatkérés. Az értesítés után 30 napon belül a címet
              töröljük; bármikor leiratkozhatok. Részletek: <Link href="/adatvedelem" target="_blank" className="underline">adatvédelmi tájékoztató</Link>.
            </span>
          </label>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={busy}>Értesítést kérek</Button>
        </form>
        <p className="mt-6 border-t pt-4 text-sm text-muted-foreground">
          Szakértő? <Link href="/szolgaltato-regisztracio" className="text-foreground underline underline-offset-4">Csatlakozzon szolgáltatóként</Link> – a regisztráció már nyitva van.
        </p>
      </CardContent>
    </Card>
  );
}
