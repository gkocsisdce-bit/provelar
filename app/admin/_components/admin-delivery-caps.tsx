'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CATEGORY_MAP } from '@/lib/constants';

const CATS = ['ACCOUNTANT', 'TAX_ADVISOR', 'AUDITOR', 'LAWYER'];

// Kérésenkénti címzettkorlát: egy kérés legfeljebb ennyi illeszkedő szolgáltatóhoz jut el (az első körben).
export function AdminDeliveryCaps() {
  const [caps, setCaps] = useState<Record<string, number> | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    fetch('/api/admin/delivery-caps').then((r) => r.json()).then(setCaps).catch(() => setCaps(null));
  }, []);
  const save = async () => {
    setBusy(true);
    try {
      const r = await fetch('/api/admin/delivery-caps', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(caps) });
      if (r.ok) { setCaps(await r.json()); toast.success('Mentve'); } else toast.error('Nem sikerült menteni');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Címzettkorlát kérésenként</CardTitle></CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p className="text-muted-foreground">
          Egy kérés legfeljebb ennyi illeszkedő szolgáltatóhoz jut el (legfeljebb 12, az ÁSZF szerint). Sorrend: közelség, pontos illeszkedés, forgó elosztás, aktivitás.
          Ha 48 órán belül 3-nál kevesebb ajánlat érkezik, a következő ugyanennyi szolgáltató is megkapja (egyszer).
        </p>
        {caps && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {CATS.map((c) => (
              <label key={c} className="space-y-1">
                <span className="block text-xs text-muted-foreground">{CATEGORY_MAP[c] ?? c}</span>
                <Input type="number" min={1} max={12} value={caps[c] ?? 12} onChange={(e) => setCaps({ ...caps, [c]: parseInt(e.target.value, 10) || 1 })} />
              </label>
            ))}
          </div>
        )}
        <Button size="sm" onClick={save} disabled={busy || !caps}>Mentés</Button>
      </CardContent>
    </Card>
  );
}
