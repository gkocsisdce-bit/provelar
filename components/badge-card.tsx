'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Copy } from 'lucide-react';
import { toast } from 'sonner';
import { BADGE_ALT, badgeHtml, type BadgeTarget, type BadgeVariant } from '@/lib/badge';

type Data = { available: boolean; base?: string; targets?: BadgeTarget[] };

// Szolgáltatói vezérlőpult: „Megtalál a Provelaron” jelvény a saját honlapra, másolható HTML-kóddal.
export function BadgeCard() {
  const [d, setD] = useState<Data | null>(null);
  const [variant, setVariant] = useState<BadgeVariant>('vilagos');
  const [target, setTarget] = useState(0);
  useEffect(() => {
    fetch('/api/professional/badge', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then(setD)
      .catch(() => setD(null));
  }, []);
  if (!d?.available || !d.base || !d.targets?.length) return null;
  const t = d.targets[Math.min(target, d.targets.length - 1)];
  const code = badgeHtml(t.url, variant, d.base);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success('A jelvény kódja a vágólapra került.');
    } catch {
      toast.error('Nem sikerült másolni; jelölje ki és másolja kézzel.');
    }
  };

  const chip = (active: boolean) =>
    `min-h-[36px] rounded border px-3 text-sm ${active ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted'}`;

  return (
    <Card className="mb-6">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">„Megtalál a Provelaron” jelvény a honlapjára</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <p>
          Helyezze el a jelvényt a honlapján, például a lábléc vagy a kapcsolat oldal közelében. Az ügyfelei így látják, hogy a Provelaron
          ellenőrzött szakemberként szerepel, a link pedig a szakterülete helyi oldalára mutat.
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground">Szín:</span>
          <button type="button" className={chip(variant === 'vilagos')} onClick={() => setVariant('vilagos')}>Világos</button>
          <button type="button" className={chip(variant === 'sotet')} onClick={() => setVariant('sotet')}>Sötét</button>
        </div>

        {d.targets.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-muted-foreground">Céloldal:</span>
            {d.targets.map((x, i) => (
              <button key={x.url} type="button" className={chip(i === target)} onClick={() => setTarget(i)}>{x.label}</button>
            ))}
          </div>
        )}

        <div className={`inline-block rounded p-4 ${variant === 'sotet' ? 'bg-[#F4F5EF]' : 'bg-[#152324]/5'}`}>
          <a href={t.url} target="_blank" rel="noopener" title={BADGE_ALT}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/jelveny-${variant}.svg`} alt={BADGE_ALT} width={184} height={48} />
          </a>
        </div>

        <div>
          <Textarea readOnly value={code} rows={3} className="font-mono text-xs" onFocus={(e: any) => e.target.select()} aria-label="A jelvény HTML-kódja" />
          <Button size="sm" variant="outline" className="mt-2" onClick={copy}><Copy className="mr-1 h-4 w-4" />Kód másolása</Button>
        </div>
        <p className="text-muted-foreground">
          A kódot a honlapszerkesztő „HTML” vagy „egyéni kód” blokkjába illessze be. Ha a honlapját más készíti, küldje el neki ezt a kódot.
        </p>
      </CardContent>
    </Card>
  );
}
