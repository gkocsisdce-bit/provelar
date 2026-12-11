'use client';

import { useState } from 'react';
import { signOut } from 'next-auth/react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Lock } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

export function ResetForm({ token }: { token: string }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('A jelszó legalább 8 karakter legyen.');
      return;
    }
    if (password !== confirm) {
      setError('A két jelszó nem egyezik.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        // Ha valaki be volt jelentkezve ebben a böngészőben, kiléptetjük: az új jelszóval lépjen be újra.
        await signOut({ redirect: false }).catch(() => {});
        setDone(true);
        toast.success('A jelszó megváltozott.');
      } else {
        setError(data?.error ? data.error + '.' : 'A jelszót nem sikerült megváltoztatni. Kérjen új visszaállító linket.');
      }
    } catch {
      setError('A jelszót nem sikerült megváltoztatni. Kérjen új visszaállító linket.');
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <Card className="w-full max-w-md shadow-[var(--shadow-lg)]">
        <CardHeader className="text-center">
          <CardTitle className="font-display text-2xl">A jelszó megváltozott</CardTitle>
          <CardDescription>Mostantól az új jelszóval tud belépni. A régi jelszó már nem érvényes.</CardDescription>
        </CardHeader>
        <CardContent className="text-center">
          <a href="/bejelentkezes"><Button className="w-full">Bejelentkezés az új jelszóval</Button></a>
        </CardContent>
      </Card>
    );
  }

  if (!token) {
    return (
      <Card className="w-full max-w-md shadow-[var(--shadow-lg)]">
        <CardHeader className="text-center">
          <CardTitle className="font-display text-2xl">Ez a link már nem érvényes</CardTitle>
          <CardDescription>
            A visszaállító link 1 óráig érvényes, és csak egyszer használható. Ha több linket kért,
            mindig csak a legutolsó levélben kapott link működik.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center text-sm">
          <Link href="/elfelejtett-jelszo" className="text-primary font-medium hover:underline">
            Kérjen új visszaállító linket
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md shadow-[var(--shadow-lg)]">
      <CardHeader className="text-center">
        <CardTitle className="font-display text-2xl">Új jelszó beállítása</CardTitle>
        <CardDescription>Adja meg az új jelszavát.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="password">Új jelszó</Label>
            <div className="relative mt-1">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e: any) => setPassword(e.target.value)}
                className="pl-10"
                placeholder="Legalább 8 karakter"
                required
              />
            </div>
          </div>
          <div>
            <Label htmlFor="confirm">Új jelszó még egyszer</Label>
            <div className="relative mt-1">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="confirm"
                type="password"
                value={confirm}
                onChange={(e: any) => setConfirm(e.target.value)}
                className="pl-10"
                placeholder="Jelszó megerősítése"
                required
              />
            </div>
          </div>
          {error && (
            <p role="alert" className="rounded border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>
          )}
          <Button type="submit" className="w-full" disabled={loading} loading={loading}>
            Jelszó mentése
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
