'use client';

import { useState } from 'react';
import { getSession } from 'next-auth/react';
import { credentialsSignIn } from '@/lib/client-signin';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Mail, LogIn } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { PasswordInput } from '@/components/password-fields';

export function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [linkSent, setLinkSent] = useState(false);

  // Belépés jelszó nélkül (Gábor, 2026-12-16): egyszer használható, 30 percig érvényes link e-mailben.
  const requestLink = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast.error('Előbb adja meg az e-mail-címét.');
      return;
    }
    setLoading(true);
    try {
      const callbackUrl = new URLSearchParams(window.location.search).get('callbackUrl') || '/ugyfel';
      await fetch('/api/auth/login-link', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, to: callbackUrl }) });
      setLinkSent(true);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const ok = await credentialsSignIn(email, password);
      if (!ok) {
        toast.error('Hibás e-mail-cím vagy jelszó');
      } else {
        toast.success('Sikeres bejelentkezés!');
        const callbackUrl = new URLSearchParams(window.location.search).get('callbackUrl');
        let target = callbackUrl && callbackUrl.startsWith('/') && !callbackUrl.startsWith('//') ? callbackUrl : '';
        if (!target) {
          const role = ((await getSession())?.user as any)?.role;
          target = role === 'ADMIN' ? '/admin' : role === 'PROFESSIONAL' ? '/szolgaltato' : '/ugyfel';
        }
        // Teljes oldalbetöltés: így a fejléc és minden oldal biztosan a belépett állapotot mutatja.
        window.location.assign(target);
        return;
      }
    } catch {
      toast.error('Hiba történt a bejelentkezés során');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md shadow-[var(--shadow-lg)]">
      <CardHeader className="text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-mark-bold.svg" alt="" aria-hidden="true" className="mx-auto mb-3 h-16 w-auto" />
        <CardTitle className="font-display text-2xl">Bejelentkezés</CardTitle>
        <CardDescription>Lépjen be fiókjába</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="email">E-mail-cím</Label>
            <div className="relative mt-1">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e: any) => setEmail(e.target.value)}
                className="pl-10"
                placeholder="pelda@email.hu"
                required
              />
            </div>
          </div>
          <div>
            <Label htmlFor="password">Jelszó</Label>
            <PasswordInput id="password" value={password} onChange={setPassword} placeholder="••••••••" autoComplete="current-password" />
          </div>
          <div className="text-right">
            <Link href="/elfelejtett-jelszo" className="inline-block py-2 text-sm text-primary hover:underline">
              Elfelejtett jelszó?
            </Link>
          </div>
          <Button type="submit" className="w-full" disabled={loading} loading={loading}>
            <LogIn className="mr-2 h-4 w-4" /> Bejelentkezés
          </Button>
        </form>
        <div className="mt-4 border-t border-border pt-4 text-center">
          {linkSent ? (
            <p className="text-sm text-muted-foreground">
              Ha ezzel a címmel van fiókja, néhány percen belül megérkezik a belépőlink (30 percig érvényes, egyszer használható).
            </p>
          ) : (
            <>
              <p className="mb-2 text-sm text-muted-foreground">Nincs jelszava, vagy nem emlékszik rá?</p>
              <Button type="button" variant="outline" className="w-full" onClick={requestLink} disabled={loading}>
                <Mail className="mr-2 h-4 w-4" /> Belépőlinket kérek e-mailben
              </Button>
            </>
          )}
        </div>
        <div className="mt-6 text-center text-sm text-muted-foreground">
          Még nincs fiókja?{' '}
          <Link href="/igeny" className="inline-block py-1.5 text-primary font-medium hover:underline">
            Szakértőt keresek
          </Link>{' '}
          vagy{' '}
          <Link href="/szolgaltato-regisztracio" className="inline-block py-1.5 text-primary font-medium hover:underline">
            Szolgáltatóként regisztrálok
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
