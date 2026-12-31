'use client';

import { ShieldCheck, MapPin } from 'lucide-react';
import { shortHuf } from '@/lib/profile-options';

// Az ajánlat strukturált tartalma és a szolgáltató névtelen szakmai profilja – közös megjelenítés
// (ügyfél ajánlat-ablaka, összehasonlítás, szolgáltató saját ajánlata).

export function OfferContent({ o }: { o: any }) {
  const rows: [string, string | null | undefined][] = [
    ['Mit tartalmaz a díj', o?.scopeIncluded],
    ['Mit nem tartalmaz', o?.scopeExcluded],
    ['Végeredmény', o?.deliverable],
    ['Vállalt határidő', o?.deliveryTime],
    ['Az ár feltételezései', o?.priceAssumptions],
    [o?.scopeIncluded ? 'További megjegyzés' : 'Ajánlat', o?.description],
  ];
  return (
    <dl className="space-y-3 text-sm">
      {rows
        .filter(([, v]) => v && String(v).trim())
        .map(([k, v]) => (
          <div key={k}>
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="whitespace-pre-wrap break-words">{v}</dd>
          </div>
        ))}
    </dl>
  );
}

export function insuranceText(ins: { perClaim?: number | null; annual?: number | null } | null | undefined): string {
  if (!ins) return 'Nincs megadva';
  const parts = [ins.perClaim ? `${shortHuf(ins.perClaim)} / káresemény` : '', ins.annual ? `${shortHuf(ins.annual)} / év` : ''].filter(Boolean);
  return parts.length ? `Van (${parts.join(', ')})` : 'Van';
}

export function ProviderProfileSummary({ p }: { p: any }) {
  const rows: [string, string | null][] = [
    ['Engedélyek', (p?.credentials ?? []).join(', ') || null],
    ['Gyakorlat', p?.yearsInPractice != null ? `${p.yearsInPractice} év` : null],
    ['Csapat', p?.teamSize ?? null],
    ['Fókusz', (p?.focusAreas ?? []).join(', ') || null],
    ['Ügyfélkör', (p?.clientSegments ?? []).join(', ') || null],
    ['Iparágak', (p?.industries ?? []).join(', ') || null],
    ['Felelősségbiztosítás', insuranceText(p?.insurance)],
  ];
  return (
    <div className="text-sm">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-medium">
        <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-gold-text" /> {p?.verified ? 'Ellenőrzött szolgáltató' : 'Szolgáltató'}</span>
        {p?.city && <span className="flex items-center gap-1 font-normal text-muted-foreground"><MapPin className="h-3.5 w-3.5" /> {p.city}</span>}
      </p>
      <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-2 min-[420px]:grid-cols-[auto_1fr]">
        {rows
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="mb-1 break-words min-[420px]:mb-0">{v}</dd>
            </div>
          ))}
      </dl>
      {p?.introText && <p className="mt-3 whitespace-pre-wrap border-t pt-3 text-muted-foreground">{p.introText}</p>}
    </div>
  );
}
