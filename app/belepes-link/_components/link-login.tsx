'use client';

// E-mailes belépőlink (Gábor, 2026-12-16): egyszer használható. Kért link 30 percig, értesítő levél linkje amíg a kérés
// nyitva van (legfeljebb 30 napig). Lejárt linknél: egy kattintással új link (a régi linkből tudjuk, kié), vagy jelszavas belépés.
import { useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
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
      await fetch('/api/auth/login-link', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(email ? { email, to: safe(to) } : { token, to: safe(to) }) });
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
        <CardTitle className="font-display text-2xl">Ez a belépőlink már nem érvényes</CardTitle>
        <CardDescription>Biztonsági okból a belépőlinkek egyszer használhatók, és idővel lejárnak.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {sent ? (
          <p className="text-center text-sm text-muted-foreground">
            Elküldtük az új belépőlinket. Néhány percen belül megérkezik; nézze meg a levélszemét mappát is. A link 30 percig érvényes.
          </p>
        ) : token ? (
          <>
            <form onSubmit={requestLink}>
              <Button type="submit" className="w-full" loading={busy} disabled={busy}>Küldjük az új belépőlinket</Button>
            </form>
            <Link href={`/bejelentkezes?callbackUrl=${encodeURIComponent(safe(to))}`} className="block">
              <Button variant="outline" className="w-full">Belépés jelszóval</Button>
            </Link>
          </>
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
