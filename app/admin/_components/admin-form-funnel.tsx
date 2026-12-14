'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type Row = { key: string; label: string; all: number; quick: number; full: number };

// Ajánlatkérő űrlap: lépésenként hány kitöltő jutott el oda (névtelen mérés).
export function AdminFormFunnel() {
  const [data, setData] = useState<{ days: number; sessions: number; steps: Row[] } | null>(null);
  const [days, setDays] = useState(30);
  useEffect(() => {
    fetch(`/api/admin/form-funnel?days=${days}`).then((r) => r.json()).then(setData).catch(() => setData(null));
  }, [days]);
  const first = data?.steps[0]?.all || 0;
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-base">Ajánlatkérő űrlap: meddig jutnak el a kitöltők?</CardTitle>
        <select className="rounded border bg-background px-2 py-1 text-sm" value={days} onChange={(e) => setDays(Number(e.target.value))}>
          {[7, 30, 90, 365].map((d) => <option key={d} value={d}>utolsó {d} nap</option>)}
        </select>
      </CardHeader>
      <CardContent className="text-sm">
        {!data || data.steps.length === 0 ? (
          <p className="text-muted-foreground">Még nincs adat.</p>
        ) : (
          <>
            <p className="mb-3 text-muted-foreground">{data.sessions} kitöltés indult. A sáv az első lépéshez viszonyított arányt mutatja; zárójelben a gyors / részletes űrlapot választók száma.</p>
            <div className="space-y-1.5">
              {data.steps.map((s) => {
                const pct = first ? Math.round((s.all / first) * 100) : 0;
                return (
                  <div key={s.key} className="grid grid-cols-[11rem_1fr_7rem] items-center gap-2">
                    <span className="truncate">{s.label}</span>
                    <div className="h-2.5 rounded bg-muted"><div className="h-2.5 rounded bg-primary" style={{ width: `${pct}%` }} /></div>
                    <span className="text-right tabular-nums">{s.all} <span className="text-muted-foreground">({s.quick} / {s.full})</span></span>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
