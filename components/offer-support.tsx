'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { SafeDate } from '@/components/safe-format';

// A szakember saját ajánlatánál: ügyfélszolgálati kérés, amelyben kifejezetten engedélyezi, hogy az ügyfélszolgálat
// ennek az EGY ajánlatnak a teljes tartalmát megtekintse; és a hozzáférések listája (ki, mikor, miért nézte meg).
export function OfferSupport({ offerId }: { offerId: string }) {
  const [accesses, setAccesses] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const r = await fetch(`/api/offers/${offerId}/support`);
    if (r.ok) setAccesses((await r.json()).accesses ?? []);
  };
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offerId]);

  const send = async () => {
    setBusy(true);
    try {
      const r = await fetch(`/api/offers/${offerId}/support`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, consent: true }),
      });
      const d = await r.json();
      if (!r.ok) return toast.error(d.error || 'Nem sikerült elküldeni');
      toast.success('Kérését elküldtük. Kollégánk hamarosan válaszol e-mailben.');
      setAccesses(d.accesses ?? []);
      setMessage('');
      setOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (id: string) => {
    setBusy(true);
    try {
      const r = await fetch(`/api/offers/${offerId}/support?accessId=${id}`, { method: 'DELETE' });
      const d = await r.json();
      if (r.ok) {
        toast.success('Az engedélyt visszavonta');
        setAccesses(d.accesses ?? []);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3 rounded-lg border p-3">
      <div>
        <p className="text-sm font-medium">Ki láthatja ezt az ajánlatot?</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Csak az az ügyfél, akinek szól. Az üzemeltető csak az Ön kérésére, az ügyfél bejelentése alapján vagy jogszabályi
          kötelezettség miatt nyithatja meg, és erről értesítést kap.
        </p>
      </div>

      {accesses.length > 0 && (
        <ul className="space-y-2 text-sm">
          {accesses.map((a) => (
            <li key={a.id} className="rounded border bg-muted/30 p-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">{a.label}</span>
                <span className="text-xs text-muted-foreground">
                  <SafeDate date={a.createdAt} options={{ dateStyle: 'medium' }} />
                  {a.closedAt ? (a.closedBy === 'PROVIDER' ? ' · visszavonva' : ' · lezárva') : ' · folyamatban'}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {a.views.length === 0 ? 'Még nem tekintették meg.' : <>Megtekintve: {a.views.map((v: string, i: number) => <span key={i}>{i > 0 && ', '}<SafeDate date={v} options={{ dateStyle: 'short', timeStyle: 'short' }} /></span>)}</>}
              </p>
              {a.canRevoke && (
                <Button size="sm" variant="ghost" className="mt-1 h-7 px-2" disabled={busy} onClick={() => revoke(a.id)}>Engedély visszavonása</Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {open ? (
        <div className="space-y-2">
          <Textarea rows={3} placeholder="Miben segíthetünk ezzel az ajánlattal kapcsolatban?" value={message} onChange={(e) => setMessage(e.target.value)} />
          <p className="text-xs text-muted-foreground">
            A gombbal engedélyezi, hogy ügyfélszolgálatunk <strong>ennek az egy ajánlatnak</strong> a teljes tartalmát (az árat is)
            megtekintse, az ügy lezárásáig. Az engedélyt bármikor visszavonhatja, és minden megtekintést itt lát.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" disabled={busy || message.trim().length < 10} onClick={send}>Kérés elküldése, betekintés engedélyezése</Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => setOpen(false)}>Mégsem</Button>
          </div>
        </div>
      ) : (
        <Button size="sm" variant="outline" onClick={() => setOpen(true)}>Segítséget kérek ehhez az ajánlathoz</Button>
      )}
    </div>
  );
}
