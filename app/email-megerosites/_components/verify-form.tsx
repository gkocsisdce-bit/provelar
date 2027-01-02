'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { MailCheck, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { tokenSignIn } from '@/lib/client-signin';

function destFor(role?: string) {
  if (role === 'ADMIN') return '/admin';
  if (role === 'PROFESSIONAL') return '/szolgaltato';
  return '/ugyfel';
}

export function VerifyForm({ token, email }: { token: string; email: string }) {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [verifyingLink, setVerifyingLink] = useState(!!token);
  const ranRef = useRef(false);

  const finish = async (role?: string, loginToken?: string) => {
    toast.success('E-mail-cím sikeresen megerősítve!');
    // Jelszó nélküli ügyfél: a megerősítés egyben belépés; a vezérlőpulton felajánljuk a jelszó beállítását.
    if (loginToken && (await tokenSignIn(loginToken))) {
      router.replace('/ugyfel?jelszo=1');
      return;
    }
    router.replace(destFor(role));
  };

  useEffect(() => {
    if (!token || ranRef.current) return;
    ranRef.current = true;
    (async () => {
      try {
        const res = await fetch('/api/auth/verify-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        });
        const data = await res.json();
        if (res.ok && data?.success) {
          finish(data.role, data.loginToken);
        } else {
          toast.error(data?.error || 'A megerősítő link érvénytelen');
          setVerifyingLink(false);
        }
      } catch {
        toast.error('Hiba történt a megerősítés során');
        setVerifyingLink(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast.error('Hiányzik az e-mail-cím. Használja az e-mailben kapott linket.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code }),
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        finish(data.role, data.loginToken);
      } else {
        toast.error(data?.error || 'Hibás megerősítő kód');
      }
    } catch {
      toast.error('Hiba történt');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email) {
      toast.error('Hiányzik az e-mail-cím.');
      return;
    }
    setResending(true);
    try {
      await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      toast.success('Új megerősítő kódot küldtünk az e-mail-címére.');
    } catch {
      toast.error('Hiba történt az újraküldéskor');
    } finally {
      setResending(false);
    }
  };

  if (verifyingLink) {
    return (
      <Card className="w-full max-w-md shadow-[var(--shadow-lg)]">
        <CardContent className="flex flex-col items-center gap-3 py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Megerősítés folyamatban…</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md shadow-[var(--shadow-lg)]">
      <CardHeader className="text-center">
        <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
          <MailCheck className="h-6 w-6 text-primary" />
        </div>
        <CardTitle className="font-display text-2xl">Erősítse meg az e-mail-címét</CardTitle>
        <CardDescription>
          Elküldtünk egy 6 jegyű kódot{email ? ` a(z) ${email} címre` : ''}. Írja be alább, vagy használja az e-mailben kapott megerősítő linket.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleVerifyCode} className="space-y-4">
          <div>
            <Label htmlFor="code">Megerősítő kód</Label>
            <Input
              id="code"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e: any) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="mt-1 text-center text-2xl tracking-[0.5em]"
              placeholder="------"
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading || code.length !== 6} loading={loading}>
            Megerősítés
          </Button>
        </form>
        <div className="mt-6 text-center text-sm text-muted-foreground">
          Nem kapta meg a kódot?{' '}
          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="text-primary font-medium hover:underline disabled:opacity-50"
          >
            {resending ? 'Küldés…' : 'Kód újraküldése'}
          </button>
        </div>
      </CardContent>
    </Card>
  );
}
