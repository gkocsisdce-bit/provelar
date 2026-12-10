// ── Elérhetőség-szűrő ────────────────────────────────────────────────────────
// A kapcsolatfelvétel előtt üzenetben és ajánlatszövegben nem lehet e-mail-címet, telefonszámot
// vagy webcímet küldeni (különben a névtelenség egy üzenettel kijátszható). Egyszerű, óvatos minták:
// inkább engedjen át egy ritka trükköt, mint hogy egy ártatlan összeget (pl. „450 000 Ft”) tiltson.
const EMAIL_RE = /[A-Z0-9._%+-]+\s*(@|\(at\)|\[at\])\s*[A-Z0-9.-]+\s*(\.|\(dot\)|\[dot\])\s*[A-Z]{2,}/i;
const URL_RE = /(https?:\/\/|www\.)\S+|\b[a-z0-9-]{2,}\.(hu|com|eu|net|org|at|de|io|info|biz|co\.uk|ch|it|fr|es|nl)\b/i;
// Telefonszám: +36 / 06 kezdet, vagy 9+ számjegy elválasztókkal; pénzösszeget (Ft, HUF, EUR, €) nem.
const PHONE_RE = /(\+\s?\d{2}|\b06)[\s\-/().]*\d{1,3}([\s\-/().]*\d){6,}|\b\d{2,3}[\s\-/]\d{3}[\s\-/]\d{3,4}\b(?!\s*(ft|huf|eur|€|forint))/i;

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

