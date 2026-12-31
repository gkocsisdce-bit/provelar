'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { SafeDate } from '@/components/safe-format';
import { OfferContent } from '@/components/offer-view';
import { feeUnit } from '@/lib/constants';

// Betekintés az ajánlatokba (függetlenségi szabályzat). Az ajánlatok tartalma és ára az adminban alapból rejtett;
// itt csak a nyitott hozzáférések ajánlatai nyithatók meg, minden megnyitás naplózva, az elsőről a szakember értesítést kap.
export function AdminOfferAccess() {
  const [rows, setRows] = useState<any[]>([]);
  const [view, setView] = useState<{ access: any; offer: any } | null>(null);
  const [busy, setBusy] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [legal, setLegal] = useState({ offerId: '', reason: '', notifyProvider: true });

  const load = async () => {
    const r = await fetch('/api/admin/offer-access');
    if (r.ok) setRows(await r.json());
  };
  useEffect(() => {
    load();
  }, []);

  const open = async (a: any) => {
    setBusy(true);
    try {
      const r = await fetch(`/api/admin/offer-access/${a.id}`);
      const d = await r.json();
      if (!r.ok) return toast.error(d.error || 'Nem nyitható meg');
      setView({ access: a, offer: d.offer });
      load();
    } finally {
      setBusy(false);
    }
  };

  const close = async (a: any) => {
    setBusy(true);
    try {
      const r = await fetch(`/api/admin/offer-access/${a.id}`, { method: 'PATCH' });
      if (r.ok) {
        toast.success('A hozzáférés lezárva');
        setView(null);
        load();
      }
    } finally {
      setBusy(false);
    }
  };

  const createLegal = async () => {
    setBusy(true);
    try {
      const r = await fetch('/api/admin/offer-access', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(legal) });
      const d = await r.json();
      if (!r.ok) return toast.error(d.error || 'Nem sikerült');
      toast.success('A hozzáférés rögzítve');
      setLegalOpen(false);
      setLegal({ offerId: '', reason: '', notifyProvider: true });
      load();
    } finally {
      setBusy(false);
    }
  };

  const o = view?.offer;
  const unit = o ? feeUnit(o.feeType, o.currency) : '';

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div>
          <CardTitle>Betekintés ajánlatokba</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Az ajánlatok tartalma és ára alapból rejtett. Csak a szolgáltató kérésére, az ügyfél bejelentése alapján vagy jogszabályi
            kötelezettség miatt nyitható meg. Minden megnyitás naplózódik, és az elsőről a szolgáltató értesítést kap.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => setLegalOpen(true)}>Hatósági megkeresés rögzítése</Button>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Nincs betekintési kérés.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Dátum</TableHead>
                <TableHead>Ok</TableHead>
                <TableHead>Terület</TableHead>
                <TableHead>Üzenet / jogalap</TableHead>
                <TableHead>Megtekintve</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((a) => (
                <TableRow key={a.id} className={a.closedAt ? 'opacity-60' : ''}>
                  <TableCell className="whitespace-nowrap"><SafeDate date={a.createdAt} options={{ dateStyle: 'short' }} /></TableCell>
                  <TableCell>
                    <Badge variant={a.kind === 'CLIENT_REPORT' ? 'destructive' : 'secondary'}>{a.kindLabel}</Badge>
                    {a.kind === 'LEGAL' && !a.notifyProvider && <p className="mt-1 text-xs text-muted-foreground">értesítés tiltva</p>}
                  </TableCell>
                  <TableCell>{a.area}</TableCell>
                  <TableCell className="max-w-xs"><p className="line-clamp-3 whitespace-pre-wrap text-sm">{a.reason}</p></TableCell>
                  <TableCell>{a.views}×</TableCell>
                  <TableCell className="whitespace-nowrap text-right">
                    {a.closedAt ? (
                      <span className="text-xs text-muted-foreground">{a.closedBy === 'PROVIDER' ? 'A szolgáltató visszavonta' : 'Lezárva'}</span>
                    ) : (
                      <div className="flex justify-end gap-2">
                        <Button size="sm" disabled={busy} onClick={() => open(a)}>Megnyitás</Button>
                        <Button size="sm" variant="ghost" disabled={busy} onClick={() => close(a)}>Lezárás</Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <Dialog open={!!view} onOpenChange={(v) => !v && setView(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display">Ajánlat – {view?.access?.kindLabel}</DialogTitle>
            <DialogDescription>Ez a megtekintés naplózva van. Ha az ügy lezárult, zárja le a hozzáférést.</DialogDescription>
          </DialogHeader>
          {o && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">Ajánlattevő: {o.providerName} ({o.providerEmail})</p>
              <OfferContent o={o} />
              <div>
                <p className="text-sm text-muted-foreground">Nettó díj</p>
                {o.priceAccounting != null && o.priceTaxAdvisor != null ? (
                  <p className="text-sm">
                    Könyvelés: <strong>{o.priceAccounting.toLocaleString('hu-HU')} {unit}</strong> · Adótanácsadás:{' '}
                    <strong>{o.priceTaxAdvisor.toLocaleString('hu-HU')} {unit}</strong>
                  </p>
                ) : (
                  <p className="font-semibold">{(o.priceNet ?? 0).toLocaleString('hu-HU')} {unit}</p>
                )}
              </div>
              <Button variant="outline" className="w-full" disabled={busy} onClick={() => close(view!.access)}>Az ügy lezárult – hozzáférés lezárása</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={legalOpen} onOpenChange={setLegalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display">Hatósági megkeresés rögzítése</DialogTitle>
            <DialogDescription>Csak jogszabályi kötelezettség esetén. A jogalap és a megkeresés azonosítója kötelező.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label htmlFor="la-offer">Ajánlat azonosítója</Label>
              <Input id="la-offer" value={legal.offerId} onChange={(e) => setLegal({ ...legal, offerId: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="la-reason">Jogalap, megkereső szerv, ügyszám</Label>
              <Textarea id="la-reason" rows={4} value={legal.reason} onChange={(e) => setLegal({ ...legal, reason: e.target.value })} />
            </div>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-1" checked={!legal.notifyProvider} onChange={(e) => setLegal({ ...legal, notifyProvider: !e.target.checked })} />
              A hatóság megtiltotta a szolgáltató értesítését
            </label>
            <Button className="w-full" disabled={busy} onClick={createLegal}>Rögzítés</Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
