'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

type Row = {
  id: string;
  label: string;
  status: string;
  phase: string;
  offers: number;
  reminderStage: number;
  decisionDeadline: string | null;
  closeReason: string | null;
};

export function TestTools({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState('');
  const run = async (body: any) => {
    setBusy(true);
    try {
      const res = await fetch('/api/admin/test-tools', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      setOut(JSON.stringify(await res.json()));
      router.refresh();
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-4">
      <Button disabled={busy} onClick={() => run({ action: 'run-jobs' })}>Ütemezett feladatok futtatása most</Button>
      {out && <pre className="whitespace-pre-wrap break-all rounded border bg-muted p-2 text-xs">{out}</pre>}
      <ul className="divide-y rounded border">
        {rows.map((r) => (
          <li key={r.id} className="space-y-2 p-3 text-sm">
            <div className="font-medium break-words">{r.label}</div>
            <div className="text-xs text-muted-foreground break-all">
              {r.status} · szakasz: {r.phase} · ajánlat: {r.offers} · emlékeztető: {r.reminderStage}
              {r.decisionDeadline ? ` · döntési határidő: ${new Date(r.decisionDeadline).toLocaleString('hu-HU', { timeZone: 'Europe/Budapest' })}` : ''}
              {r.closeReason ? ` · lezárás: ${r.closeReason}` : ''}
            </div>
            {r.status !== 'CLOSED' && (
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" disabled={busy} onClick={() => run({ action: 'end-offers', requestId: r.id })}>Ajánlattétel vége</Button>
                <Button size="sm" variant="outline" disabled={busy} onClick={() => run({ action: 'advance-decision', requestId: r.id, days: 7 })}>+7 nap</Button>
                <Button size="sm" variant="outline" disabled={busy} onClick={() => run({ action: 'advance-decision', requestId: r.id, days: 1 })}>+1 nap</Button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
