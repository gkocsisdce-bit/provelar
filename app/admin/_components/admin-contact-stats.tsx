'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

type Row = {
  area: string;
  requests: number;
  contacted: number;
  hitLimit: number;
  binding: number;
  bindingAwarded: number;
  bindingClosedNoAward: number;
  bindingOpen: number;
  awarded: number;
};

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '–');

/** Csendes mérés: szűk-e a kérésenkénti 3 kapcsolatfelvétel? (Az ügyfél ebből semmit nem lát.) */
export function AdminContactStats() {
  const [data, setData] = useState<{ rows: Row[]; total: Row } | null>(null);
  useEffect(() => {
    fetch('/api/admin/contact-stats', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then(setData)
      .catch(() => setData(null));
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Kapcsolatfelvételi korlát és megbízások</CardTitle>
        <p className="text-sm text-muted-foreground">
          Szakterületenként (kérésenként). „Korlátba ütközött”: elfogyott a 3 kapcsolatfelvétel, és maradt még ajánlat, amellyel az
          ügyfél nem léphetett kapcsolatba. „Megbízás”: az ügyfél jelölte, vagy a szolgáltató jelezte, és az ügyfél nem cáfolta.
        </p>
      </CardHeader>
      <CardContent className="p-0">
        {!data ? (
          <p className="p-6 text-center text-sm text-muted-foreground">Betöltés…</p>
        ) : data.total.requests === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">Még nincs ajánlatot kapott kérés.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Szakterület</TableHead>
                  <TableHead className="text-right whitespace-nowrap">Kérés (ajánlattal)</TableHead>
                  <TableHead className="text-right whitespace-nowrap">Megbízás lett</TableHead>
                  <TableHead className="text-right whitespace-nowrap">Elfogyott a 3</TableHead>
                  <TableHead className="text-right whitespace-nowrap">Korlátba ütközött</TableHead>
                  <TableHead className="whitespace-nowrap">…és ebből: megbízás / lezárult nélküle / nyitott</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...data.rows, data.total].map((r) => (
                  <TableRow key={r.area} className={r.area === 'Összesen' ? 'font-semibold' : ''}>
                    <TableCell className="whitespace-nowrap">{r.area}</TableCell>
                    <TableCell className="text-right">{r.requests}</TableCell>
                    <TableCell className="text-right whitespace-nowrap">{r.awarded} ({pct(r.awarded, r.requests)})</TableCell>
                    <TableCell className="text-right whitespace-nowrap">{r.hitLimit} ({pct(r.hitLimit, r.requests)})</TableCell>
                    <TableCell className="text-right whitespace-nowrap">{r.binding} ({pct(r.binding, r.requests)})</TableCell>
                    <TableCell className="whitespace-nowrap tabular-nums">
                      {r.bindingAwarded} / {r.bindingClosedNoAward} / {r.bindingOpen}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        <p className="px-4 py-3 text-xs text-muted-foreground">
          Értelmezés: ha a „Korlátba ütközött” arány alacsony (kb. 5% alatt), a 3 kapcsolat elég. A legbeszédesebb a középső szám az utolsó
          oszlopban: elfogyott a keret, maradt ajánlat, és mégsem lett megbízás.
        </p>
      </CardContent>
    </Card>
  );
}
