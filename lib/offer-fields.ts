// A strukturált ajánlat mezői és ellenőrzése (felület és szerver közösen).
import { contactInfoError } from '@/lib/contact-filter';

export type OfferFields = {
  scopeIncluded: string;
  scopeExcluded: string;
  deliverable: string;
  deliveryTime: string;
  priceAssumptions: string;
  description: string; // további megjegyzés (szabad szöveg)
};

export const EMPTY_OFFER_FIELDS: OfferFields = {
  scopeIncluded: '',
  scopeExcluded: '',
  deliverable: '',
  deliveryTime: '',
  priceAssumptions: '',
  description: '',
};

export const OFFER_FIELD_LABELS: Record<keyof OfferFields, string> = {
  scopeIncluded: 'Mit tartalmaz a díj',
  scopeExcluded: 'Mit nem tartalmaz',
  deliverable: 'Végeredmény',
  deliveryTime: 'Vállalt határidő',
  priceAssumptions: 'Az ár feltételezései',
  description: 'További megjegyzés',
};

/** Legalább ennyi szöveg az ajánlatban összesen – a sablonválaszok visszaszorítására. */
export const MIN_OFFER_TOTAL = 200;

export function offerTotalLength(f: Partial<OfferFields>): number {
  return (Object.keys(EMPTY_OFFER_FIELDS) as (keyof OfferFields)[]).reduce((n, k) => n + String(f[k] ?? '').trim().length, 0);
}

export function offerFieldsError(f: Partial<OfferFields>): string | null {
  const t = (k: keyof OfferFields) => String(f[k] ?? '').trim();
  if (t('scopeIncluded').length < 30) return 'Kérjük, írja le részletesen (legalább 30 karakter), mit tartalmaz a díj.';
  if (t('deliverable').length < 3) return 'Kérjük, adja meg a végeredményt (pl. írásos szakvélemény, bevallás, szerződés).';
  if (t('deliveryTime').length < 2) return 'Kérjük, adja meg a vállalt határidőt.';
  if (offerTotalLength(f) < MIN_OFFER_TOTAL) return `Az ajánlat összesen legalább ${MIN_OFFER_TOTAL} karakter legyen – kérjük, fejtse ki bővebben.`;
  for (const k of Object.keys(EMPTY_OFFER_FIELDS) as (keyof OfferFields)[]) {
    if (t(k).length > 3000) return `${OFFER_FIELD_LABELS[k]}: legfeljebb 3000 karakter lehet.`;
    const err = contactInfoError(t(k));
    if (err) return `${OFFER_FIELD_LABELS[k]}: ${err}`;
  }
  return null;
}

export function offerFieldsToDb(f: Partial<OfferFields>) {
  const t = (k: keyof OfferFields) => String(f[k] ?? '').trim();
  return {
    scopeIncluded: t('scopeIncluded'),
    scopeExcluded: t('scopeExcluded') || null,
    deliverable: t('deliverable'),
    deliveryTime: t('deliveryTime'),
    priceAssumptions: t('priceAssumptions') || null,
    description: t('description'),
  };
}
