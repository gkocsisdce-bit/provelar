// Kliensoldalon is használható nyelvlista (nem függ szerveroldali modultól).

/** Választható nyelvek a szolgáltatói profilon (ISO 639-1 → magyar név). */
export const LANGUAGE_OPTIONS: { code: string; label: string }[] = [
  { code: 'hu', label: 'magyar' },
  { code: 'en', label: 'angol' },
  { code: 'de', label: 'német' },
  { code: 'fr', label: 'francia' },
  { code: 'it', label: 'olasz' },
  { code: 'es', label: 'spanyol' },
  { code: 'nl', label: 'holland' },
  { code: 'sk', label: 'szlovák' },
  { code: 'sl', label: 'szlovén' },
  { code: 'ro', label: 'román' },
  { code: 'hr', label: 'horvát' },
  { code: 'sr', label: 'szerb' },
  { code: 'cs', label: 'cseh' },
  { code: 'pl', label: 'lengyel' },
  { code: 'uk', label: 'ukrán' },
];

export function languageLabel(code: string): string {
  return LANGUAGE_OPTIONS.find((o) => o.code === code)?.label ?? code;
}
