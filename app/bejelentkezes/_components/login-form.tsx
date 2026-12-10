'use client';

import { useState } from 'react';
import { signIn, getSession } from 'next-auth/react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Mail, Lock, LogIn } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

export function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      });
      if (result?.error) {
        toast.error('Hibás email cím vagy jelszó');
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
        <CardTitle className="font-display text-2xl">Bejelentkezés</CardTitle>
        <CardDescription>Lépjen be fiókjába</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="email">Email cím</Label>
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
            <div className="relative mt-1">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e: any) => setPassword(e.target.value)}
                className="pl-10"
                placeholder="••••••••"
                required
              />
            </div>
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
