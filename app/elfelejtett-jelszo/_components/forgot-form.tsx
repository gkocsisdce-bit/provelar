'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Mail, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

export function ForgotForm() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (res.ok) {
        setSent(true);
      } else {
        const data = await res.json();
        toast.error(data?.error || 'Hiba történt');
      }
    } catch {
      toast.error('Hiba történt');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md shadow-[var(--shadow-lg)]">
      <CardHeader className="text-center">
        <CardTitle className="font-display text-2xl">Elfelejtett jelszó</CardTitle>
        <CardDescription>
          {sent
            ? 'Ha a megadott cím regisztrálva van, elküldtük a jelszó-visszaállító linket.'
            : 'Adja meg az e-mail-címét, és küldünk egy linket a jelszó visszaállításához.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {sent ? (
          <div className="text-center text-sm text-muted-foreground">
            <p className="mb-6">Nézze meg a postafiókját (és a spam mappát is). A link 1 órán át érvényes.</p>
            <Link href="/bejelentkezes" className="inline-block py-2 text-primary font-medium hover:underline">
              Vissza a bejelentkezéshez
            </Link>
          </div>
        ) : (
          <>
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
              <Button type="submit" className="w-full" disabled={loading} loading={loading}>
                Visszaállító link küldése
              </Button>
            </form>
            <div className="mt-6 text-center text-sm">
              <Link href="/bejelentkezes" className="inline-flex items-center gap-1 py-2 text-muted-foreground hover:text-foreground">
                <ArrowLeft className="h-3 w-3" /> Vissza a bejelentkezéshez
              </Link>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
