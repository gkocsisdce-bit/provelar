'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CATEGORY_MAP } from '@/lib/constants';
import { monthLabel } from '@/lib/pricing';

// Működési mutatók havonta, szakmánként (lásd app/api/admin/metrics).
const pct = (x: number | null) => (x === null ? '–' : `${Math.round(x * 100)}%`);

export function AdminMetrics() {
  const [data, setData] = useState<any>(null);
  const [cat, setCat] = useState('ALL');
  useEffect(() => {
    fetch('/api/admin/metrics').then((r) => r.json()).then(setData).catch(() => setData(null));
  }, []);
  const row = data?.rows?.find((r: any) => r.category === cat);
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-base">Működési mutatók havonta</CardTitle>
        <select className="rounded border bg-background px-2 py-1 text-sm" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="ALL">Minden szakma</option>
          {['ACCOUNTANT', 'TAX_ADVISOR', 'AUDITOR', 'LAWYER'].map((c) => <option key={c} value={c}>{CATEGORY_MAP[c] ?? c}</option>)}
        </select>
      </CardHeader>
      <CardContent className="text-sm">
        {!row ? (
          <p className="text-muted-foreground">Még nincs adat.</p>
        ) : (
          <>
            <p className="mb-3 text-muted-foreground">
              Jóváhagyott, kérést váró szolgáltató most: {row.providersNow}. Az aktív arány a hónapban legalább egy kérést kapott szolgáltatók aránya
              (a mostani létszámhoz). A megtartás: az előző hónapban aktívak közül hányan kaptak kérést ebben a hónapban is.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-right tabular-nums">
                <thead className="text-xs text-muted-foreground">
                  <tr>
                    <th className="py-1 text-left font-medium">Hónap</th>
                    <th className="font-medium">Kérés</th>
                    <th className="font-medium">Kiküldés</th>
                    <th className="font-medium">Aktív szolg.</th>
                    <th className="font-medium">Aktív arány</th>
                    <th className="font-medium">Ajánlat</th>
                    <th className="font-medium">Kérés → ajánlat</th>
                    <th className="font-medium">Kapcsolat</th>
                    <th className="font-medium">Ajánlat → kapcsolat</th>
                    <th className="font-medium">Megbízás*</th>
                    <th className="font-medium">Megtartás</th>
                  </tr>
                </thead>
                <tbody>
                  {row.months.map((m: any) => (
                    <tr key={m.month} className="border-t">
                      <td className="py-1 text-left">{monthLabel(m.month)}</td>
                      <td>{m.requests}</td>
                      <td>{m.deliveries}</td>
                      <td>{m.activeProviders}</td>
                      <td>{pct(m.activeRate)}</td>
                      <td>{m.offers}</td>
                      <td>{pct(m.offerRate)}</td>
                      <td>{m.contacts}</td>
                      <td>{pct(m.contactRate)}</td>
                      <td>{m.won}</td>
                      <td>{pct(m.retention)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              * A szolgáltató visszajelzése szerint („Kapott megbízást?”). A kérés → ajánlat arány a kiküldésekhez viszonyít. A kiküldési napló
              2026. december 14-én indult, a korábbi kéréseknél nincs kiküldési adat.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
