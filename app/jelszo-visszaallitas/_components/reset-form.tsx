'use client';

import { useState } from 'react';
import { signOut } from 'next-auth/react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { toast } from 'sonner';
import { NewPasswordFields } from '@/components/password-fields';
import { passwordOk } from '@/lib/password-policy';

export function ResetForm({ token }: { token: string }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!passwordOk(password)) {
      setError('Az új jelszó még nem felel meg minden szabálynak (a pirossal jelölteknek).');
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
          <NewPasswordFields
            password={password}
            confirm={confirm}
            onPassword={setPassword}
            onConfirm={setConfirm}
            label="Új jelszó"
            idPrefix="reset"
          />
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
