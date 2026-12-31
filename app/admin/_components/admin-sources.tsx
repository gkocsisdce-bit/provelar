'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type Row = { source: string; requests: number; signups: number; validated: number };

// Forráskövetés: honnan jöttek az ajánlatkérések és a szolgáltatói regisztrációk.
export function AdminSources() {
  const [data, setData] = useState<{ days: number; rows: Row[] } | null>(null);
  const [days, setDays] = useState(30);
  useEffect(() => {
    fetch(`/api/admin/sources?days=${days}`).then((r) => r.json()).then(setData).catch(() => setData(null));
  }, [days]);
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-base">Honnan jönnek? Ajánlatkérések és szolgáltatói regisztrációk forrása</CardTitle>
        <select className="rounded border bg-background px-2 py-1 text-sm" value={days} onChange={(e) => setDays(Number(e.target.value))}>
          {[7, 30, 90, 365].map((d) => <option key={d} value={d}>utolsó {d} nap</option>)}
        </select>
      </CardHeader>
      <CardContent className="text-sm">
        {!data || data.rows.length === 0 ? (
          <p className="text-muted-foreground">Még nincs adat.</p>
        ) : (
          <>
            <table className="w-full">
              <thead>
                <tr className="text-left text-muted-foreground">
                  <th className="py-1 font-medium">Forrás</th>
                  <th className="py-1 text-right font-medium">Ajánlatkérés</th>
                  <th className="py-1 text-right font-medium">Szolgáltatói regisztráció</th>
                  <th className="py-1 text-right font-medium">ebből jóváhagyott</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r.source} className="border-t">
                    <td className="py-1.5">{r.source}</td>
                    <td className="py-1.5 text-right tabular-nums">{r.requests}</td>
                    <td className="py-1.5 text-right tabular-nums">{r.signups}</td>
                    <td className="py-1.5 text-right tabular-nums">{r.validated}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-muted-foreground">
              A forrás az a hely, ahonnan a látogató az adott munkamenetben először érkezett: kereső (google, bing), közösségi oldal,
              más weboldal neve, kampányjelölés (utm_source / utm_medium / utm_campaign), kollégameghívó vagy ügyfélmeghívó link;
              „közvetlen”: beírt cím vagy könyvjelző; „ismeretlen”: a forráskövetés bevezetése előtti adat. Egy ajánlatkérés
              szakterületenként külön sor, ezért egy beküldés több kérésnek számíthat.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
