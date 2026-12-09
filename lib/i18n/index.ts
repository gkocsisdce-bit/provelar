// Könnyű fordítási réteg: nyelvenkénti szótárak, hiányzó kulcsnál magyar (alap) szöveg.
// Szerveroldalon: const t = await getServerT();  Kliensoldalon: const t = useT();
// Új nyelv: lib/i18n/<nyelv>.ts (Partial<Messages>), és felvétel a DICTIONARIES-be.

import { hu, type MessageKey, type Messages } from './hu';

const DICTIONARIES: Record<string, Partial<Messages>> = { hu };

export type TFunction = (key: MessageKey, vars?: Record<string, string | number>) => string;

export function makeT(language: string): TFunction {
  const dict = DICTIONARIES[language] ?? {};
  return (key, vars) => {
    let text = dict[key] ?? hu[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) text = text.split(`{${k}}`).join(String(v));
    return text;
  };
}

export type { MessageKey };
