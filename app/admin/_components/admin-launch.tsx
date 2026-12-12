'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Copy, Download, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { CATEGORY_MAP } from '@/lib/constants';

type CountyRow = {
  county: string;
  open: boolean;
  openedAt: string | null;
  local: number;
  nationalOnly: number;
  byCat: Record<string, number>;
  waiting: number;
};
type Snapshot = {
  allOpen: boolean;
  counties: CountyRow[];
  inviteUrl: string;
  waitlist: { email: string; county: string; categories: string[]; createdAt: string; notifiedAt: string | null }[];
};

const fmt = (d: string | null) =>
  d ? new Date(d).toLocaleString('hu-HU', { timeZone: 'Europe/Budapest', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';

type Pending = { action: 'open' | 'openAll' | 'close'; counties: string[] } | null;

export function AdminLaunch() {
  const [data, setData] = useState<Snapshot | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const r = await fetch('/api/admin/launch', { cache: 'no-store' });
    if (r.ok) setData(await r.json());
    else toast.error('Az indulási adatok nem tölthetők be.');
  };
  useEffect(() => {
    load();
  }, []);

  const run = async (body: any) => {
    setBusy(true);
    try {
      const r = await fetch('/api/admin/launch', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const d = await r.json();
      if (!r.ok) toast.error(d?.error || 'Hiba');
      else {
        setData(d);
        toast.success(d.message);
      }
    } finally {
      setBusy(false);
      setPending(null);
    }
  };

  if (!data) return <p className="p-6 text-center text-sm text-muted-foreground">Betöltés…</p>;

  const openCount = data.counties.filter((c) => c.open).length;
  const waitingTotal = data.counties.reduce((s, c) => s + c.waiting, 0);
  const pendingRows = pending ? data.counties.filter((c) => pending.counties.includes(c.county)) : [];
  const pendingWaiting = pendingRows.filter((c) => !c.open).reduce((s, c) => s + c.waiting, 0);

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(data.inviteUrl);
      toast.success('A meghívó link a vágólapra került.');
    } catch {
      toast.error('Nem sikerült másolni; jelölje ki és másolja kézzel.');
    }
  };

  const downloadCsv = () => {
    const esc = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [
      ['E-mail', 'Megye', 'Szakterületek', 'Feliratkozott', 'Értesítve'],
      ...data.waitlist.map((w) => [w.email, w.county, w.categories.map((c) => CATEGORY_MAP[c] ?? c).join(', '), fmt(w.createdAt), fmt(w.notifiedAt)]),
    ];
    const csv = '﻿' + rows.map((r) => r.map(esc).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `provelar-feliratkozok-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="text-sm">
            <div className="font-semibold">
              {data.allOpen ? 'Az ajánlatkérés az egész országban nyitva van.' : `Nyitott megyék: ${openCount} / ${data.counties.length}`}
            </div>
            <div className="text-muted-foreground">Értesítésre váró feliratkozók: {waitingTotal}</div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={load} aria-label="Frissítés"><RefreshCw className="h-4 w-4" /></Button>
            {!data.allOpen && (
              <Button size="sm" onClick={() => setPending({ action: 'openAll', counties: data.counties.filter((c) => !c.open).map((c) => c.county) })}>
                Országos megnyitás
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Megye</TableHead>
                  <TableHead className="text-right whitespace-nowrap">Megyei</TableHead>
                  <TableHead className="whitespace-nowrap">ebből Könyvelő / Adó / Könyvvizsg. / Ügyvéd</TableHead>
                  <TableHead className="text-right whitespace-nowrap">Csak országos</TableHead>
                  <TableHead className="text-right whitespace-nowrap">Váró ügyfelek</TableHead>
                  <TableHead>Állapot</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.counties.map((c) => (
                  <TableRow key={c.county}>
                    <TableCell className="font-medium whitespace-nowrap">{c.county}</TableCell>
                    <TableCell className="text-right font-medium">{c.local}</TableCell>
                    <TableCell className="whitespace-nowrap tabular-nums">
                      {c.byCat.ACCOUNTANT} / {c.byCat.TAX_ADVISOR} / {c.byCat.AUDITOR} / {c.byCat.LAWYER}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">{c.nationalOnly}</TableCell>
                    <TableCell className="text-right">{c.waiting}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {c.open ? (
                        <div><Badge>Nyitva</Badge><div className="text-xs text-muted-foreground mt-0.5">{fmt(c.openedAt)}</div></div>
                      ) : (
                        <Badge variant="secondary">Zárva</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {c.open ? (
                        <Button size="sm" variant="ghost" onClick={() => setPending({ action: 'close', counties: [c.county] })}>Visszazárás</Button>
                      ) : (
                        <Button size="sm" variant="outline" onClick={() => setPending({ action: 'open', counties: [c.county] })}>Megnyitás</Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">
        Megyei: jóváhagyott szolgáltató, akinek a székhelye vagy megadott működési területe (megye, település) ebben a megyében van –
        ők kapják meg a személyes, távolság szerinti kéréseket is. Csak országos: országos működésű, de más megyei székhelyű
        szolgáltató; ő az online és a megyei szintű kéréseket kapja meg, a „20 km-en belül” típusúakat általában nem.
        A nyitásról érdemes a megyei szám alapján, szakterületenként dönteni.
      </p>

      <Card>
        <CardHeader><CardTitle className="text-base">Meghívó link</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="text-muted-foreground">
            Ezzel a linkkel zárt megyéből is lehet ajánlatot kérni (például saját ügyfelek, ismerősök kontrollált teszteléséhez). Ne tegye ki nyilvánosan;
            ha kikerült, készítsen újat – a régi ekkor megszűnik.
          </p>
          <div className="flex flex-wrap gap-2">
            <Input readOnly value={data.inviteUrl} className="min-w-[240px] flex-1 font-mono text-xs" onFocus={(e: any) => e.target.select()} aria-label="Meghívó link" />
            <Button size="sm" variant="outline" onClick={copyInvite}><Copy className="mr-1 h-4 w-4" />Másolás</Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => run({ action: 'regenerateInvite' })}>Új link</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
          <CardTitle className="text-base">Feliratkozók ({data.waitlist.length})</CardTitle>
          <Button size="sm" variant="outline" onClick={downloadCsv} disabled={!data.waitlist.length}><Download className="mr-1 h-4 w-4" />Excel (CSV)</Button>
        </CardHeader>
        <CardContent className="p-0">
          {data.waitlist.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">Még nincs feliratkozó.</p>
          ) : (
            <div className="max-h-[420px] overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>E-mail</TableHead>
                    <TableHead>Megye</TableHead>
                    <TableHead>Szakterületek</TableHead>
                    <TableHead className="whitespace-nowrap">Feliratkozott</TableHead>
                    <TableHead className="whitespace-nowrap">Értesítve</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.waitlist.map((w) => (
                    <TableRow key={w.email}>
                      <TableCell className="whitespace-nowrap">{w.email}</TableCell>
                      <TableCell className="whitespace-nowrap">{w.county}</TableCell>
                      <TableCell>{w.categories.map((c) => CATEGORY_MAP[c] ?? c).join(', ') || '–'}</TableCell>
                      <TableCell className="whitespace-nowrap">{fmt(w.createdAt)}</TableCell>
                      <TableCell className="whitespace-nowrap">{w.notifiedAt ? fmt(w.notifiedAt) : <span className="text-muted-foreground">még nem</span>}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!pending} onOpenChange={(o) => !o && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {pending?.action === 'close' ? `Visszazárás: ${pending.counties[0]}` : pending?.action === 'openAll' ? 'Országos megnyitás' : `Megnyitás: ${pending?.counties[0]}`}
            </DialogTitle>
            <DialogDescription asChild>
              <div className="space-y-2 text-sm">
                {pending?.action === 'close' ? (
                  <p>Az új ügyfelek itt ismét csak feliratkozhatnak. A már feladott kérések futnak tovább. Értesítést nem küldünk.</p>
                ) : (
                  <>
                    <p>
                      Az ügyfelek {pending?.action === 'openAll' ? 'az összes még zárt megyében' : 'ebben a megyében'} azonnal kérhetnek ajánlatot.
                    </p>
                    <p>
                      Értesítést kap: <strong>{pendingWaiting} feliratkozó</strong>, valamint minden jóváhagyott szolgáltató, akinek a működési
                      területét érinti a megnyitás. A levelek a következő percekben mennek ki.
                    </p>
                    <p>A levelek nem vonhatók vissza.</p>
                  </>
                )}
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setPending(null)}>Mégse</Button>
            <Button disabled={busy} onClick={() => pending && run({ action: pending.action, counties: pending.counties })}>
              {pending?.action === 'close' ? 'Visszazárás' : 'Megnyitás és értesítés'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
