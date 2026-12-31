// ── Elérhetőség-szűrő ────────────────────────────────────────────────────────
// A kapcsolatfelvétel előtt üzenetben és ajánlatszövegben nem lehet e-mail-címet, telefonszámot
// vagy webcímet küldeni (különben a névtelenség egy üzenettel kijátszható). Egyszerű, óvatos minták:
// inkább engedjen át egy ritka trükköt, mint hogy egy ártatlan összeget (pl. „450 000 Ft”) tiltson.
const EMAIL_RE = /[A-Z0-9._%+-]+\s*(@|\(at\)|\[at\])\s*[A-Z0-9.-]+\s*(\.|\(dot\)|\[dot\])\s*[A-Z]{2,}/i;
const URL_RE = /(https?:\/\/|www\.)\S+|\b[a-z0-9-]{2,}\.(hu|com|eu|net|org|at|de|io|info|biz|co\.uk|ch|it|fr|es|nl)\b/i;
// Telefonszám: +36 / 06 kezdet, vagy előtag nélkül a hazai „30 123 4567” / „1 234 5678” alak (2-3-4 / 1-3-4).
// A 3-3-3 csoportos számot nem nézzük telefonnak, mert az ezres tagolású összeg (pl. „150 000 000” Ft nélkül);
// pénzösszeget (Ft, HUF, EUR, €) sem (2026-12-31).
const PHONE_RE = /(\+\s?\d{2}|\b06)[\s\-/().]*\d{1,3}([\s\-/().]*\d){6,}|\b\d{1,2}[\s\-/]\d{3}[\s\-/]\d{4}\b(?!\s*(ft|huf|eur|€|forint))/i;

export function contactInfoKind(text: string): 'email' | 'phone' | 'url' | null {
  if (!text) return null;
  if (EMAIL_RE.test(text)) return 'email';
  if (URL_RE.test(text)) return 'url';
  if (PHONE_RE.test(text)) return 'phone';
  return null;
}

export function contactInfoError(text: string): string | null {
  const k = contactInfoKind(text);
  if (!k) return null;
  const what = k === 'email' ? 'e-mail-címet' : k === 'phone' ? 'telefonszámot' : 'webcímet';
  return `A szöveg ${what} tartalmaz. Elérhetőséget csak a kapcsolatfelvétel után cserélnek a felek – addig a portál mindkét felet névtelenül kezeli. Kérjük, törölje az elérhetőséget.`;
}


/** Az ügyfél leírásaiban (ajánlatkérés): ugyanaz a szűrő, az ügyfélnek szóló magyarázattal (Gábor, 2026-12-31). */
export function clientContactInfoError(text: string | null | undefined): string | null {
  const k = contactInfoKind(text ?? '');
  if (!k) return null;
  const what = k === 'email' ? 'e-mail-címet' : k === 'phone' ? 'telefonszámot' : 'webcímet';
  return `A leírás ${what} tartalmaz. Kérjük, törölje: elérhetőségét csak annak a szolgáltatónak adjuk ki, akivel Ön kapcsolatba lép.`;
}

/** Az ajánlatkérés szabad szöveges mezői, amelyeket a szolgáltatók a kapcsolatfelvétel előtt látnak. */
export const CLIENT_TEXT_FIELDS = ['description', 'descAccountingTax', 'descAuditor', 'lawyerDescription', 'lawyerFormationDescription', 'navProcedureDesc'] as const;

export function clientTextsContactError(body: Record<string, any>): string | null {
  for (const f of CLIENT_TEXT_FIELDS) {
    const err = clientContactInfoError(typeof body?.[f] === 'string' ? body[f] : '');
    if (err) return err;
  }
  return null;
}
