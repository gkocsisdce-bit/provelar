'use client';

// „Miért kapta?” (Gábor, 2026-12-14): az értesítéskor rögzített okok – szakterület, online vagy személyes, távolság –,
// hogy a szolgáltató lássa: a saját beállításai alapján kapta a kérést. Innen a beállításait is módosíthatja.
// Gomb előtti díjjelzés: ha az ajánlat elküldésével díj kerül terhelésre, előre, konkrét összeggel kiírjuk.

import { CATEGORY_MAP } from '@/lib/constants';
import { formatFt } from '@/lib/pricing';

type Delivery = {
  categories: string[];
  mode: string;
  distanceKm: number | null;
  clientMaxKm: number | null;
  providerRadiusKm: number | null;
  clientCity: string | null;
  providerCity: string | null;
};

const km = (n: number) => `${n.toLocaleString('hu-HU', { maximumFractionDigits: 1 })} km`;
const radiusText = (n: number | null) => (n === null ? '' : n >= 999 ? 'bárhol az országban' : `${n} km-ig`);

export function WhyReceived({ delivery, onEditSettings }: { delivery: Delivery | null | undefined; onEditSettings?: () => void }) {
  if (!delivery) return null;
  const cats = (delivery.categories ?? []).map((c) => CATEGORY_MAP[c] ?? c).join(', ');
  const lines: string[] = [`Szakterület: ${cats} – erre a szakterületére kér ajánlatkérést.`];
  if (delivery.mode === 'online') {
    lines.push('Az ügyfél online együttműködést kér, és Ön vállal online munkát országosan.');
  } else {
    const d = delivery.distanceKm;
    const where = delivery.clientCity && delivery.providerCity
      ? `${delivery.clientCity} – az Ön székhelye (${delivery.providerCity})${d !== null ? `: ${km(d)} légvonalban` : ''}.`
      : null;
    lines.push('Az ügyfél személyes együttműködést kér.');
    if (where) lines.push(where);
    lines.push(
      `Az ügyfél legfeljebb ${delivery.clientMaxKm ? `${delivery.clientMaxKm} km` : 'bármekkora'} távolságot fogad el; Ön személyes munkát ${radiusText(delivery.providerRadiusKm)} vállal.`,
    );
  }
  return (
    <div className="rounded border bg-muted/30 p-3 text-sm">
      <p className="font-medium">Miért kapta ezt a kérést?</p>
      <ul className="mt-1 list-disc space-y-0.5 pl-5 text-muted-foreground">
        {lines.map((l) => <li key={l}>{l}</li>)}
      </ul>
      {onEditSettings && (
        <button type="button" onClick={onEditSettings} className="mt-2 text-sm text-primary underline">
          Beállítások módosítása
        </button>
      )}
    </div>
  );
}

export type FeeNote = { month: string; currentMonth: boolean; items: { category: string; priceNet: number }[] } | null | undefined;

const AREA_ADJ: Record<string, string> = { ACCOUNTANT: 'könyvelési', TAX_ADVISOR: 'adótanácsadási', AUDITOR: 'könyvvizsgálati', LAWYER: 'jogi' };

const MONTHS = ['január', 'február', 'március', 'április', 'május', 'június', 'július', 'augusztus', 'szeptember', 'október', 'november', 'december'];

/** Gomb előtti szöveg: melyik szakterület díja, mennyi, most kerül terhelésre. */
export function FeeBeforeOffer({ fee }: { fee: FeeNote }) {
  if (!fee || !fee.items.length) return null;
  const [y, m] = fee.month.split('-');
  const monthName = `${y}. ${MONTHS[parseInt(m, 10) - 1] ?? m}`;
  return (
    <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
      {fee.items.map((it) => {
        const area = AREA_ADJ[it.category] ?? (CATEGORY_MAP[it.category] ?? it.category).toLowerCase();
        return (
          <p key={it.category}>
            {fee.currentMonth
              ? <>Ebben a hónapban ez az első <strong>{area}</strong> ajánlata: <strong>{formatFt(it.priceNet)} + ÁFA</strong> most kerül terhelésre.</>
              : <>A(z) {monthName} havi <strong>{area}</strong> díj (<strong>{formatFt(it.priceNet)} + ÁFA</strong>) most kerül terhelésre.</>}
          </p>
        );
      })}
      <p className="mt-1 text-xs text-muted-foreground">Ugyanezen a szakterületen ebben a hónapban több díj nem jár.</p>
    </div>
  );
}
