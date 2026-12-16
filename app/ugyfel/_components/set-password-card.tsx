'use client';

// Jelszó nélküli ügyfél (Gábor, 2026-12-16): a vezérlőpulton felajánljuk a jelszó beállítását; nem kötelező.
import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { NewPasswordFields } from '@/components/password-fields';
import { passwordOk } from '@/lib/password-policy';
import { toast } from 'sonner';

export function SetPasswordCard({ highlight }: { highlight?: boolean }) {
  const [open, setOpen] = useState(!!highlight);
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  if (done) return null;
  const save = async () => {
    setBusy(true);
    try {
      const r = await fetch('/api/auth/set-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) toast.error(d?.error || 'Nem sikerült menteni');
      else {
        toast.success('Jelszó beállítva. Ezután jelszóval is beléphet.');
        setDone(true);
      }
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card className="mb-6 border-[#C79F57]/50">
      <CardContent className="space-y-3 p-4 text-sm">
        <p>
          <strong>Belépés jelszó nélkül.</strong> Az értesítő leveleinkben lévő gombbal egy kattintással belép. Ha szeretné, beállíthat
          jelszót is, így bármikor közvetlenül is beléphet.
        </p>
        {open ? (
          <div className="max-w-sm space-y-3">
            <NewPasswordFields password={pw} confirm={pw2} onPassword={setPw} onConfirm={setPw2} idPrefix="setpw" />
            <div className="flex gap-2">
              <Button size="sm" onClick={save} disabled={busy || !passwordOk(pw) || pw !== pw2} loading={busy}>Jelszó mentése</Button>
              <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Most nem</Button>
            </div>
          </div>
        ) : (
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}>Jelszót állítok be</Button>
        )}
      </CardContent>
    </Card>
  );
}
