// Ügyvédi kérdésfa – segédfüggvények a generált adatokhoz (lib/lawyer-tree-data.ts).
import { LAWYER_TREE, type LawyerArea, type LawyerQuestion, type LawyerSub } from '@/lib/lawyer-tree-data';

export { LAWYER_TREE };
export type { LawyerArea, LawyerQuestion, LawyerSub };

/** A régi (2026-12-14 előtti) kérések jogterület- és alterület-értékei, hogy azok is olvashatók maradjanak. */
const LEGACY_AREA_LABELS: Record<string, string> = {
  CONTRACTS: 'Szerződések',
  DAMAGES_DEBT: 'Kártérítés és követeléskezelés',
  OTHER: 'Egyéb',
  BUSINESS: 'Cégjog',
};
const LEGACY_SUB_KEYS: Record<string, string> = { COMPANY_LAW: 'cegalapitas' };

/** Cégalapítási ügyvédi kérés (az induló vállalkozás ágából) alterület-kulcsa. */
export const FORMATION_SUB = 'cegalapitas';

const AREA_BY_KEY = new Map(LAWYER_TREE.map((a) => [a.key, a]));
const SUB_BY_KEY = new Map<string, { area: LawyerArea; sub: LawyerSub }>();
for (const area of LAWYER_TREE) for (const sub of area.subs) SUB_BY_KEY.set(sub.key, { area, sub });
const QUESTION_BY_ID = new Map<string, LawyerQuestion>();
for (const area of LAWYER_TREE) for (const sub of area.subs) for (const q of sub.questions) QUESTION_BY_ID.set(q.id, q);

export const LAWYER_AREA_OPTIONS = LAWYER_TREE.map((a) => ({ value: a.key, label: a.label, desc: a.desc }));

export function lawyerArea(key: string | null | undefined): LawyerArea | undefined {
  return key ? AREA_BY_KEY.get(key) : undefined;
}

export function lawyerAreaLabel(key: string | null | undefined): string | null {
  if (!key) return null;
  return AREA_BY_KEY.get(key)?.label ?? LEGACY_AREA_LABELS[key] ?? key;
}

/** Alterület megjelenítendő neve; régi, szöveges értéknél maga az érték. */
export function lawyerSubLabel(key: string): string {
  const k = LEGACY_SUB_KEYS[key] ?? key;
  return SUB_BY_KEY.get(k)?.sub.label ?? key;
}

/** Régi alterület-értékek az új kulcsra. */
export function normalizeLawyerSub(key: string): string {
  return LEGACY_SUB_KEYS[key] ?? key;
}

export function isLawyerSubKey(key: string): boolean {
  return SUB_BY_KEY.has(LEGACY_SUB_KEYS[key] ?? key);
}

/** A kiválasztott alterületek kérdései, ismétlődés nélkül (a közös kérdéssorok egyszer jelennek meg). */
export function lawyerQuestionsFor(subKeys: string[]): LawyerQuestion[] {
  const out: LawyerQuestion[] = [];
  const seen = new Set<string>();
  for (const k of subKeys) {
    const hit = SUB_BY_KEY.get(LEGACY_SUB_KEYS[k] ?? k);
    if (!hit) continue;
    for (const q of hit.sub.questions) {
      if (seen.has(q.id)) continue;
      seen.add(q.id);
      out.push(q);
    }
  }
  return out;
}

const answered = (q: LawyerQuestion, v: unknown) =>
  q.type === 'multi' ? Array.isArray(v) && v.length > 0 : typeof v === 'string' && v.trim() !== '';

/** Hiányzik-e kötelező válasz a kiválasztott alterületek kérdéseire. */
export function lawyerAnswersMissing(details: Record<string, unknown> | null | undefined, subKeys: string[]): boolean {
  const d = details ?? {};
  return lawyerQuestionsFor(subKeys).some((q) => q.required && !answered(q, d[q.id]));
}

/** Csak a kiválasztott alterületekhez tartozó, érvényes válaszok (szerveroldali szűrés). */
export function pickLawyerDetails(raw: Record<string, unknown> | null | undefined, subKeys: string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!raw) return out;
  for (const q of lawyerQuestionsFor(subKeys)) {
    const v = raw[q.id];
    if (v == null) continue;
    const valid = new Set(q.opts.map((o) => o[0]));
    if (q.type === 'multi' && Array.isArray(v)) {
      const vals = v.filter((x) => typeof x === 'string' && valid.has(x));
      if (vals.length) out[q.id] = vals;
    } else if (q.type === 'one' && typeof v === 'string' && valid.has(v)) {
      out[q.id] = v;
    } else if ((q.type === 'date' || q.type === 'text') && typeof v === 'string' && v.trim()) {
      out[q.id] = v.trim().slice(0, 300);
    }
  }
  return out;
}

/** Megjeleníthető sorok az alterület-kérdések válaszaiból (címke + válasz). */
export function lawyerDetailRows(details: Record<string, unknown> | null | undefined): [string, string][] {
  const rows: [string, string][] = [];
  if (!details) return rows;
  for (const [k, v] of Object.entries(details)) {
    if (!k.startsWith('lq_')) continue;
    const q = QUESTION_BY_ID.get(k);
    if (!q) continue;
    const label = (val: string) => q.opts.find((o) => o[0] === val)?.[1] ?? val;
    const text = Array.isArray(v) ? v.map((x) => label(String(x))).join(', ') : q.type === 'one' ? label(String(v)) : String(v);
    if (text) rows.push([q.label, text]);
  }
  return rows;
}

/** A szolgáltató vállalt alterületei közül csak az érvényesek. */
export function cleanLawyerSubs(keys: unknown): string[] {
  return Array.isArray(keys) ? [...new Set(keys.filter((k): k is string => typeof k === 'string' && SUB_BY_KEY.has(k)))] : [];
}
