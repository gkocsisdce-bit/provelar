'use client';

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { feeUnit } from '@/lib/constants';
import { insuranceText } from '@/components/offer-view';

// Ajánlatok összehasonlítása: asztali gépen táblázat (oszlop = ajánlat), telefonon egymás alatti kártyák.

const money = (n?: number | null) => (n ?? 0).toLocaleString('hu-HU');

type Row = { label: string; get: (o: any) => string | null | undefined; strong?: boolean };

const ROWS: Row[] = [
  { label: 'Nettó díj', strong: true, get: (o) => `${money(o.priceNet)} ${feeUnit(o.feeType, o.currency)}` },
  { label: 'Bruttó díj', get: (o) => `${money(o.isVatPayer ? Math.round((o.priceNet ?? 0) * 1.27) : o.priceNet)} ${feeUnit(o.feeType, o.currency)}` },
  { label: 'Vállalt határidő', get: (o) => o.deliveryTime },
  { label: 'Végeredmény', get: (o) => o.deliverable },
  { label: 'Mit tartalmaz', get: (o) => o.scopeIncluded || o.description },
  { label: 'Mit nem tartalmaz', get: (o) => o.scopeExcluded },
  { label: 'Az ár feltételezései', get: (o) => o.priceAssumptions },
  { label: 'Gyakorlat', get: (o) => (o.provider?.yearsInPractice != null ? `${o.provider.yearsInPractice} év` : null) },
  { label: 'Csapat', get: (o) => o.provider?.teamSize },
  { label: 'Engedélyek', get: (o) => (o.provider?.credentials ?? []).join(', ') },
  { label: 'Fókusz', get: (o) => (o.provider?.focusAreas ?? []).join(', ') },
  { label: 'Ügyfélkör', get: (o) => (o.provider?.clientSegments ?? []).join(', ') },
  { label: 'Iparágak', get: (o) => (o.provider?.industries ?? []).join(', ') },
  { label: 'Felelősségbiztosítás', get: (o) => insuranceText(o.provider?.insurance) },
  { label: 'Település', get: (o) => o.provider?.city },
];

const title = (o: any) => (o.provider?.revealed ? o.provider.companyName || o.provider.name || o.provider.alias : o.provider?.alias);

export function OfferCompare({
  open,
  onOpenChange,
  offers,
  onOpenOffer,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  offers: any[];
  onOpenOffer: (id: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl">
        <DialogHeader>
          <DialogTitle className="font-display">Ajánlatok összehasonlítása</DialogTitle>
          <DialogDescription>Semleges sorrendben. A kapcsolatfelvételt és a megbízást az egyes ajánlatoknál teheti meg.</DialogDescription>
        </DialogHeader>

        {/* Telefon: kártyák */}
        <div className="space-y-4 md:hidden">
          {offers.map((o) => (
            <div key={o.id} className="rounded border p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="font-display text-base font-semibold">{title(o)}</p>
                {o.status === 'CONTACTED' && <Badge variant="secondary">Kapcsolatban</Badge>}
              </div>
              <dl className="space-y-2 text-sm">
                {ROWS.map((r) => {
                  const v = r.get(o);
                  if (!v) return null;
                  return (
                    <div key={r.label}>
                      <dt className="text-muted-foreground">{r.label}</dt>
                      <dd className={`whitespace-pre-wrap break-words ${r.strong ? 'font-semibold' : ''}`}>{v}</dd>
                    </div>
                  );
                })}
              </dl>
              <button type="button" className="mt-3 w-full rounded border py-2 text-sm hover:bg-accent" onClick={() => onOpenOffer(o.id)}>
                Megnyitás
              </button>
            </div>
          ))}
        </div>

        {/* Asztali gép: táblázat */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="w-40 border-b p-2" />
                {offers.map((o) => (
                  <th key={o.id} className="min-w-[200px] border-b p-2 text-left align-bottom">
                    <span className="font-display text-base font-semibold">{title(o)}</span>
                    {o.status === 'CONTACTED' && <Badge variant="secondary" className="ml-2">Kapcsolatban</Badge>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r) => (
                <tr key={r.label} className="align-top">
                  <th className="border-b p-2 text-left font-normal text-muted-foreground">{r.label}</th>
                  {offers.map((o) => (
                    <td key={o.id} className={`border-b p-2 whitespace-pre-wrap break-words ${r.strong ? 'font-semibold' : ''}`}>
                      {r.get(o) || '–'}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <th className="p-2" />
                {offers.map((o) => (
                  <td key={o.id} className="p-2">
                    <button type="button" className="w-full rounded border py-2 hover:bg-accent" onClick={() => onOpenOffer(o.id)}>
                      Megnyitás
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </DialogContent>
    </Dialog>
  );
}
