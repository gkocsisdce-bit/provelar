'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Lock } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

export function ResetForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      toast.error('A jelszó legalább 8 karakter legyen');
      return;
    }
    if (password !== confirm) {
      toast.error('A két jelszó nem egyezik');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        toast.success('A jelszó sikeresen megváltozott. Jelentkezzen be az új jelszóval.');
        router.replace('/bejelentkezes');
      } else {
        toast.error(data?.error || 'Hiba történt');
      }
    } catch {
      toast.error('Hiba történt');
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <Card className="w-full max-w-md shadow-[var(--shadow-lg)]">
        <CardHeader className="text-center">
          <CardTitle className="font-display text-2xl">Érvénytelen link</CardTitle>
          <CardDescription>A jelszó-visszaállító link hiányos vagy érvénytelen.</CardDescription>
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
          <Button type="submit" className="w-full" disabled={loading} loading={loading}>
            Jelszó mentése
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
