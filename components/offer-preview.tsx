'use client';

import { useEffect, useState } from 'react';
import { Eye, Lock } from 'lucide-react';
import { OfferContent, ProviderProfileSummary } from '@/components/offer-view';
import { feeUnit } from '@/lib/constants';

const money = (n: any) => (n == null || n === '' ? '–' : Number(n).toLocaleString('hu-HU'));

// Ajánlatadás előtt: így látja az ügyfél az ajánlatot (álnév, névtelen profil), és mi látszik csak a kapcsolatfelvétel után.
export function OfferPreview({ requestId, fields, priceNet, priceAcc, priceTax, joint, feeType, currency }: {
  requestId: string; fields: any; priceNet: string; priceAcc: string; priceTax: string; joint: boolean; feeType?: string; currency?: string;
}) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<{ anon: any; afterContact: string[] } | null>(null);
  useEffect(() => {
    if (!open || data) return;
    fetch(`/api/professional/preview-profile?requestId=${encodeURIComponent(requestId)}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then(setData)
      .catch(() => setData(null));
  }, [open, data, requestId]);
  const unit = feeUnit(feeType, currency);
  return (
    <div className="rounded-lg border">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center gap-2 p-3 text-left text-sm font-medium">
        <Eye className="h-4 w-4" aria-hidden /> {open ? 'Előnézet elrejtése' : 'Előnézet: így látja az ügyfél az ajánlatát'}
      </button>
      {open && (
        <div className="space-y-4 border-t p-3">
          {!data ? (
            <p className="text-sm text-muted-foreground">Betöltés…</p>
          ) : (
            <>
              <p className="font-display text-base font-semibold">{data.anon?.alias ?? 'Ajánlattevő'}</p>
              <div className="rounded border p-3"><ProviderProfileSummary p={data.anon} /></div>
              <div>
                <p className="mb-2 font-semibold">Az ajánlat</p>
                <OfferContent o={fields} />
              </div>
              <div className="text-sm">
                <p className="text-muted-foreground">Díj</p>
                {joint ? (
                  <>
                    <div>Könyvelés: <strong>{money(priceAcc)} {unit}</strong></div>
                    <div>Adótanácsadás: <strong>{money(priceTax)} {unit}</strong></div>
                  </>
                ) : (
                  <div><strong>{money(priceNet)} {unit}</strong> <span className="text-muted-foreground">nettó</span></div>
                )}
              </div>
              <div className="rounded border border-dashed p-3 text-sm">
                <p className="flex items-center gap-1.5 font-semibold"><Lock className="h-4 w-4" aria-hidden /> Csak a kapcsolatfelvétel után látja</p>
                <p className="mt-1 text-muted-foreground">{data.afterContact.length ? data.afterContact.join(' · ') : 'Az Ön neve és elérhetősége.'}</p>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
