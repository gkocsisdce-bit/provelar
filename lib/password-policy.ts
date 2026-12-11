// A portál jelszószabályai. A böngészőben élőben, a szerveren mentéskor ugyanezeket ellenőrizzük.
export const PASSWORD_MIN_LENGTH = 12;

export type PasswordRule = { id: string; label: string; test: (pw: string) => boolean };

export const PASSWORD_RULES: PasswordRule[] = [
  { id: 'length', label: `Legalább ${PASSWORD_MIN_LENGTH} karakter`, test: (pw) => pw.length >= PASSWORD_MIN_LENGTH },
  { id: 'lower', label: 'Kisbetű (a–z)', test: (pw) => /\p{Ll}/u.test(pw) },
  { id: 'upper', label: 'Nagybetű (A–Z)', test: (pw) => /\p{Lu}/u.test(pw) },
  { id: 'digit', label: 'Szám (0–9)', test: (pw) => /\d/.test(pw) },
  { id: 'space', label: 'Nincs szóköz az elején/végén', test: (pw) => pw.length > 0 && pw === pw.trim() },
];

export function passwordOk(pw: string): boolean {
  return PASSWORD_RULES.every((r) => r.test(pw));
}

/** Szerveroldali ellenőrzés: hibaszöveg, vagy null, ha megfelel. */
export function passwordPolicyError(pw: unknown): string | null {
  if (typeof pw !== 'string') return 'Hiányzó jelszó';
  const failed = PASSWORD_RULES.filter((r) => !r.test(pw)).map((r) => r.label.charAt(0).toLowerCase() + r.label.slice(1));
  if (!failed.length) return null;
  return `A jelszó nem felel meg a szabályoknak: ${failed.join(', ')}`;
}
