'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Copy } from 'lucide-react';
import { toast } from 'sonner';

type Data = {
  available: boolean;
  link?: string;
  approved?: number;
  monthsEarned?: number;
  maxMonths?: number;
  isFounder?: boolean;
  baseMonths?: number;
};

// Szolgáltatói vezérlőpult: saját meghívó link és az ajánlásokért kapott díjmentes hónapok.
export function ReferralCard() {
  const [d, setD] = useState<Data | null>(null);
  useEffect(() => {
    fetch('/api/professional/referral', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then(setD)
      .catch(() => setD(null));
  }, []);
  if (!d?.available || !d.link) return null;
  const max = d.maxMonths ?? 12;
  const earned = d.monthsEarned ?? 0;
  const total = (d.baseMonths ?? 3) + max;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(d.link!);
      toast.success('A meghívó link a vágólapra került.');
    } catch {
      toast.error('Nem sikerült másolni; jelölje ki és másolja kézzel.');
    }
  };

  return (
    <Card className="mb-6">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Ajánlja kollégáinak</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p>
          Minden jóváhagyott ajánlásáért <strong>+1 díjmentes hónapot</strong> írunk jóvá Önnek, összesen legfeljebb {max}-t. Díjmentes hónap: egy olyan
          hónap, amelyben egyébként fizetne, de egyik szakterületéért sem számítunk fel díjat.
        </p>
        <p>
          {d.isFounder ? 'Az alapítói díjmentes időszakkal' : 'A díjmentes időszakkal'} együtt így akár <strong>{total} olyan hónapban</strong> kaphat
          ajánlatkérést díj nélkül.
        </p>
        <div className="flex flex-wrap gap-2">
          <Input readOnly value={d.link} className="min-w-[240px] flex-1 font-mono text-xs" onFocus={(e: any) => e.target.select()} aria-label="Meghívó link" />
          <Button size="sm" variant="outline" onClick={copy}><Copy className="mr-1 h-4 w-4" />Másolás</Button>
        </div>
        <p className="text-muted-foreground">
          Eddig {d.approved ?? 0} jóváhagyott ajánlás, {earned} díjmentes hónap jóváírva
          {earned < max ? `, további ${max - earned} érhető el.` : ': elérte a 12-t. Köszönjük!'}
        </p>
      </CardContent>
    </Card>
  );
}
