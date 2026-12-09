// Igénylő űrlapok nyilvántartása: országonként és űrlaptípusonként (szakterület-csoportonként)
// önálló, verziózott egységek.
//
// Elvek:
//  - Egy ország űrlapjának módosítása soha nem érinti a többi országét: minden bejegyzés saját
//    kulcsot kap (ORSZÁG/TÍPUS/VERZIÓ), és saját felületi komponenst vagy sémát.
//  - Minden igény eltárolja, melyik űrlap melyik verziójával készült (ServiceRequest.formKey),
//    így a régi igények akkor is helyesen jelennek meg, ha az űrlapot közben továbbfejlesztették.
//  - Új verzió: új bejegyzés új kulccsal, a régit 'retired' állapotba tenni (nem törölni).
//  - Új ország indulhat alap ('basic') űrlappal, amelyet később a helyi szakértőkkel kidolgozott
//    változat vált le – a régi igények érintése nélkül.
//
// Motorok:
//  - 'legacy-hu': a meglévő magyar űrlap (app/igeny/_components/smart-form.tsx), elszigetelve.
//  - 'schema':    adatvezérelt űrlap (kérdések adatként leírva) – új országokhoz.

export type FormType = 'ACCOUNTING' | 'LAWYER';
export type FormEngine = 'legacy-hu' | 'schema';

export type FormDefinition = {
  key: string;
  country: string;
  formType: FormType;
  version: string;
  status: 'active' | 'retired';
  engine: FormEngine;
  /** Rövid leírás az adminnak: mi változott ebben a verzióban. */
  note?: string;
};

export const FORMS: FormDefinition[] = [
  { key: 'HU/ACCOUNTING/v1', country: 'HU', formType: 'ACCOUNTING', version: 'v1', status: 'active', engine: 'legacy-hu', note: 'Könyvelés, adótanácsadás, könyvvizsgálat – induló magyar űrlap' },
  { key: 'HU/LAWYER/v1', country: 'HU', formType: 'LAWYER', version: 'v1', status: 'active', engine: 'legacy-hu', note: 'Ügyvédi megkeresés – induló magyar űrlap' },
];

export function getFormDefinition(key: string | null | undefined): FormDefinition | null {
  return FORMS.find((f) => f.key === key) ?? null;
}

/** Az adott ország adott típusú, jelenleg aktív űrlapja. */
export function activeForm(country: string, formType: string): FormDefinition | null {
  return FORMS.find((f) => f.country === country && f.formType === formType && f.status === 'active') ?? null;
}

/** A beküldéskor eltárolandó űrlapkulcs; ha nincs bejegyzés, a kulcs akkor is jelzi az országot. */
export function formKeyFor(country: string, formType: string): string {
  return activeForm(country, formType)?.key ?? `${country}/${formType}/unregistered`;
}

/** Melyik felületi motor szolgálja ki az ország igénylő oldalát. */
export function requestFormEngine(country: string): FormEngine | null {
  const forms = FORMS.filter((f) => f.country === country && f.status === 'active');
  return forms[0]?.engine ?? null;
}
