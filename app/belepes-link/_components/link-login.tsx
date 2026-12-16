'use client';

// E-mailes belépőlink (Gábor, 2026-12-16): egyszer használható, 24 óráig érvényes. Lejárt vagy már felhasznált linknél
// új linket kérhet az e-mail-címére.
import { useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { tokenSignIn } from '@/lib/client-signin';
import { getSession } from 'next-auth/react';

const safe = (p: string) => (p.startsWith('/') && !p.startsWith('//') ? p : '/ugyfel');

export function LinkLogin({ token, to }: { token: string; to: string }) {
  const [state, setState] = useState<'working' | 'failed'>(token ? 'working' : 'failed');
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const ran = useRef(false);

  useEffect(() => {
    if (!token || ran.current) return;
    ran.current = true;
    (async () => {
      // Aki ezen az eszközön már be van lépve, azt egyszerűen továbbengedjük (a link nem fogy el, nem kell új).
      if ((await getSession())?.user) {
        window.location.assign(safe(to));
        return;
      }
      if (await tokenSignIn(token)) {
        window.location.assign(safe(to));
        return;
      }
      setState('failed');
    })();
  }, [token, to]);

  const requestLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await fetch('/api/auth/login-link', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, to: safe(to) }) });
      setSent(true);
    } catch {
      toast.error('Hiba történt, próbálja újra.');
    } finally {
      setBusy(false);
    }
  };

  if (state === 'working') {
    return (
      <Card className="w-full max-w-md shadow-[var(--shadow-lg)]">
        <CardContent className="flex flex-col items-center gap-3 py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Belépés folyamatban…</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md shadow-[var(--shadow-lg)]">
      <CardHeader className="text-center">
        <CardTitle className="font-display text-2xl">A belépőlink lejárt</CardTitle>
        <CardDescription>
          Biztonsági okból minden belépőlink egyszer használható, és 24 óráig érvényes. Adja meg az e-mail-címét, és küldünk egy újat.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {sent ? (
          <p className="text-center text-sm text-muted-foreground">
            Ha ezzel a címmel van fiókja, néhány percen belül megérkezik az új belépőlink. Nézze meg a levélszemét mappát is.
          </p>
        ) : (
          <form onSubmit={requestLink} className="space-y-4">
            <div>
              <Label htmlFor="ll-email">E-mail-cím</Label>
              <Input id="ll-email" type="email" value={email} onChange={(e: any) => setEmail(e.target.value)} placeholder="pelda@email.hu" required />
            </div>
            <Button type="submit" className="w-full" loading={busy} disabled={busy}>Új belépőlink kérése</Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
