'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

type Info = {
  referralEmail: string | null;
  creditedAt: string | null;
  referrer: { id: string; name: string; companyName: string | null; email: string } | null;
  suggestions: { id: string; name: string; companyName: string | null; email: string; city: string | null; createdAt: string }[];
};

const fmt = (d: string) =>
  new Date(d).toLocaleString('hu-HU', { timeZone: 'Europe/Budapest', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });

// Admin: a szolgáltató ajánlója. Pontatlanul megadott e-mail-címnél javaslatok, egy kattintással párosítható.
// Csak korábban regisztrált szolgáltató jelenik meg és fogadható el (a szerver is ellenőrzi).
export function AdminReferral({ professionalId }: { professionalId: string }) {
  const [info, setInfo] = useState<Info | null>(null);
  const [busy, setBusy] = useState(false);
  const load = async () => {
    const r = await fetch(`/api/admin/referrals?professionalId=${encodeURIComponent(professionalId)}`, { cache: 'no-store' });
    setInfo(r.ok ? await r.json() : null);
  };
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [professionalId]);
  if (!info || (!info.referrer && !info.referralEmail)) return null;

  const match = async (referrerId: string) => {
    setBusy(true);
    try {
      const r = await fetch('/api/admin/referrals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ professionalId, referrerId }) });
      const d = await r.json();
      if (!r.ok) toast.error(d?.error || 'Hiba');
      else toast.success(d.credited ? 'Ajánló rögzítve, a félárú hónap jóváírva.' : 'Ajánló rögzítve; a félárú hónap a jóváhagyáskor íródik jóvá.');
      await load();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded border p-3 text-sm">
      <p className="font-semibold">Ajánló</p>
      {info.referrer ? (
        <p className="mt-1">
          {info.referrer.companyName || info.referrer.name} ({info.referrer.email})
          <span className="text-muted-foreground"> · {info.creditedAt ? `félárú hónap jóváírva: ${fmt(info.creditedAt)}` : 'a félárú hónap a jóváhagyáskor íródik jóvá (ha 14 napon belül regisztrált)'}</span>
        </p>
      ) : (
        <>
          <p className="mt-1">
            Megadott e-mail-cím: <strong>{info.referralEmail}</strong> – nincs pontos egyezés.
          </p>
          {info.suggestions.length ? (
            <ul className="mt-2 space-y-1">
              {info.suggestions.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {s.companyName || s.name} ({s.email}){s.city ? `, ${s.city}` : ''}
                    <span className="text-muted-foreground"> · regisztrált: {fmt(s.createdAt)}</span>
                  </span>
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => match(s.id)}>Ő az ajánló</Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-muted-foreground">Nincs hasonló, korábban regisztrált szolgáltató.</p>
          )}
        </>
      )}
    </div>
  );
}
