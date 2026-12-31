'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

// Az ügyfél bejelenthet egy neki küldött ajánlatot (félrevezető, sértő, nem valódi szakembertől származik stb.).
// Ezzel az ügyfélszolgálat megtekintheti ezt az egy ajánlatot; az ajánlattevő értesítést kap.
export function OfferReport({ offerId }: { offerId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const send = async () => {
    setBusy(true);
    try {
      const r = await fetch(`/api/offers/${offerId}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      const d = await r.json();
      if (!r.ok) return toast.error(d.error || 'Nem sikerült elküldeni');
      toast.success('Köszönjük a bejelentést, kollégánk megvizsgálja.');
      setDone(true);
      setOpen(false);
    } finally {
      setBusy(false);
    }
  };

  if (done) return <p className="text-xs text-muted-foreground">Ezt az ajánlatot bejelentette. Kollégánk megvizsgálja.</p>;
  if (!open) {
    return (
      <button type="button" className="text-xs text-muted-foreground underline hover:text-foreground" onClick={() => setOpen(true)}>
        Probléma van ezzel az ajánlattal? Bejelentés
      </button>
    );
  }
  return (
    <div className="space-y-2 rounded border p-3">
      <p className="text-sm font-medium">Ajánlat bejelentése</p>
      <Textarea rows={3} placeholder="Mi a probléma? (például félrevezető, sértő, vagy nem valódi szolgáltatótól származik)" value={reason} onChange={(e) => setReason(e.target.value)} />
      <p className="text-xs text-muted-foreground">
        A bejelentéssel ügyfélszolgálatunk megtekintheti ezt az ajánlatot. Az ajánlattevő értesítést kap a bejelentésről, de az Ön
        nevét és elérhetőségét nem adjuk ki neki.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={busy || reason.trim().length < 10} onClick={send}>Bejelentés küldése</Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => setOpen(false)}>Mégsem</Button>
      </div>
    </div>
  );
}
