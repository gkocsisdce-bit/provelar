// A szolgáltatói szakmai profil választható értékei és ellenőrzése (felület és szerver közösen).
import { cleanLawyerSubs, LAWYER_TREE } from '@/lib/lawyer-tree';
import { contactInfoError } from '@/lib/contact-filter';

export const TEAM_SIZES = [
  { value: 'SOLO', label: 'Egyéni szakember' },
  { value: '2-5', label: '2–5 fős csapat' },
  { value: '6-20', label: '6–20 fős csapat' },
  { value: '21+', label: '20 főnél nagyobb csapat' },
];

export const CLIENT_SEGMENTS = [
  { value: 'INDIVIDUAL', label: 'Magánszemélyek' },
  { value: 'MICRO', label: 'Mikrovállalkozások' },
  { value: 'SME', label: 'Kis- és középvállalkozások' },
  { value: 'LARGE', label: 'Nagyvállalatok' },
  { value: 'NONPROFIT', label: 'Nonprofit és közszféra' },
];

export const INDUSTRIES = [
  'Ingatlan',
  'Építőipar',
  'Kereskedelem',
  'IT és szoftver',
  'Gyártás',
  'Mezőgazdaság',
  'Vendéglátás és turizmus',
  'Egészségügy',
  'Szállítás és logisztika',
  'Pénzügyi szolgáltatás',
  'Kreatív ipar',
  'Energia',
];

export const FOCUS_BY_CATEGORY: Record<string, string[]> = {
  AUDITOR: ['Éves beszámoló könyvvizsgálata', 'Pénzügyi átvilágítás', 'Átalakulás és apport', 'Pályázati audit', 'IFRS-könyvvizsgálat', 'Konszolidált beszámoló', 'Devizára vagy IFRS-re átállás', 'Tőkeváltozás, közbenső mérleg', 'ESG-jelentés hitelesítése'],
  TAX_ADVISOR: ['Tranzakciós adózás', 'NAV-ellenőrzés és képviselet', 'Nemzetközi adózás', 'Transzferár', 'ÁFA', 'Magánszemélyek adózása', 'Adótervezés', 'Illetékek'],
  ACCOUNTANT: ['Kettős könyvvitel', 'Bérszámfejtés', 'IFRS-könyvelés', 'Beszámolókészítés', 'Könyvelés rendbetétele', 'Konszolidáció'],
  LAWYER: ['Társasági jog', 'Vállalatfelvásárlás (M&A)', 'Ingatlanjog', 'Munkajog', 'Szerződések', 'Peres képviselet', 'Adójog', 'Adatvédelem'],
};

/** A szakterületekhez tartozó választható fókuszok (ismétlés nélkül). */
export function focusOptionsFor(categories: string[], lawyerSubAreas: string[] = []): string[] {
  return Array.from(new Set(categories.flatMap((c) => (c === 'LAWYER' ? lawyerFocusOptions(lawyerSubAreas) : FOCUS_BY_CATEGORY[c] ?? []))));
}

/**
 * Ügyvédnél a fókuszterületek a kérdésfa területei (Gábor, 2026-12-14: egy lista legyen, ne két hasonló).
 * Ha megjelölte a vállalt ügytípusokat, csak azok területei közül választhat.
 */
export function lawyerFocusOptions(lawyerSubAreas: string[] = []): string[] {
  const areas = LAWYER_TREE.filter((a) => a.subs.length > 0);
  const picked = areas.filter((a) => a.subs.some((s) => lawyerSubAreas.includes(s.key)));
  return [...(picked.length > 0 ? picked : areas).map((a) => a.label), 'Peres képviselet'];
}

/** Ezeknél a szakterületeknél jogszabály írja elő a szakmai felelősségbiztosítást. */
export const INSURANCE_REQUIRED_CATEGORIES = ['AUDITOR', 'LAWYER'];
export function insuranceRequired(categories: string[]): boolean {
  return categories.some((c) => INSURANCE_REQUIRED_CATEGORIES.includes(c));
}

export const MAX_FOCUS = 6;
export const MAX_INDUSTRIES = 6;

export type ProfileExtras = {
  yearsInPractice: string; // a felületen szövegként
  teamSize: string;
  focusAreas: string[];
  industries: string[];
  clientSegments: string[];
  lawyerSubAreas: string[];
  introText: string;
  hasInsurance: boolean;
  insurer: string;
  policyNumber: string;
  coveragePerClaim: string;
  coverageAnnual: string;
  insuranceExpiry: string; // ÉÉÉÉ-HH-NN
};

export const EMPTY_EXTRAS: ProfileExtras = {
  yearsInPractice: '',
  teamSize: '',
  focusAreas: [],
  industries: [],
  clientSegments: [],
  lawyerSubAreas: [],
  introText: '',
  hasInsurance: false,
  insurer: '',
  policyNumber: '',
  coveragePerClaim: '',
  coverageAnnual: '',
  insuranceExpiry: '',
};

const toInt = (v: unknown) => {
  const n = parseInt(String(v ?? '').replace(/\D/g, ''), 10);
  return Number.isFinite(n) ? n : NaN;
};

/** Hibaüzenet, ha a profil hiányos vagy hibás; null, ha rendben. */
export function profileExtrasError(v: Partial<ProfileExtras>, categories: string[]): string | null {
  const years = toInt(v.yearsInPractice);
  if (!Number.isFinite(years) || years < 0 || years > 70) return 'Kérjük, adja meg, hány éve dolgozik a szakmában.';
  if (!TEAM_SIZES.some((t) => t.value === v.teamSize)) return 'Kérjük, válassza ki a csapata méretét.';
  if ((v.focusAreas ?? []).length === 0) return 'Kérjük, jelöljön meg legalább egy fókuszterületet.';
  if ((v.focusAreas ?? []).length > MAX_FOCUS) return `Legfeljebb ${MAX_FOCUS} fókuszterületet jelölhet meg.`;
  if ((v.industries ?? []).length > MAX_INDUSTRIES) return `Legfeljebb ${MAX_INDUSTRIES} iparágat jelölhet meg.`;
  if ((v.clientSegments ?? []).length === 0) return 'Kérjük, jelölje meg a jellemző ügyfélkörét.';
  if (v.introText) {
    const err = contactInfoError(v.introText);
    if (err) return `Bemutatkozás: ${err}`;
  }
  const required = insuranceRequired(categories);
  if (required || v.hasInsurance) {
    const what = required ? 'A könyvvizsgálói és ügyvédi tevékenységhez kötelező a szakmai felelősségbiztosítás. ' : '';
    if (!String(v.insurer ?? '').trim()) return `${what}Kérjük, adja meg a biztosító nevét.`;
    if (!String(v.policyNumber ?? '').trim()) return `${what}Kérjük, adja meg a kötvényszámot.`;
    const per = toInt(v.coveragePerClaim);
    const ann = toInt(v.coverageAnnual);
    if (!(per > 0)) return `${what}Kérjük, adja meg a káreseményenkénti összeghatárt.`;
    if (!(ann > 0)) return `${what}Kérjük, adja meg az éves összeghatárt.`;
    if (ann < per) return 'Az éves összeghatár nem lehet kisebb a káreseményenkéntinél.';
    const exp = v.insuranceExpiry ? new Date(v.insuranceExpiry) : null;
    if (!exp || isNaN(exp.getTime())) return `${what}Kérjük, adja meg a kötvény lejáratát.`;
    if (exp.getTime() < Date.now()) return 'A megadott kötvény már lejárt. Kérjük, az érvényes kötvény adatait adja meg.';
  }
  return null;
}

/** Az adatbázisba írandó mezők a felületről érkező értékekből. */
export function extrasToDb(v: Partial<ProfileExtras>, categories: string[]) {
  const ins = insuranceRequired(categories) || !!v.hasInsurance;
  return {
    yearsInPractice: Number.isFinite(toInt(v.yearsInPractice)) ? toInt(v.yearsInPractice) : null,
    teamSize: v.teamSize || null,
    focusAreas: (v.focusAreas ?? []).slice(0, MAX_FOCUS),
    industries: (v.industries ?? []).slice(0, MAX_INDUSTRIES),
    clientSegments: (v.clientSegments ?? []).filter((s) => CLIENT_SEGMENTS.some((c) => c.value === s)),
    lawyerSubAreas: categories.includes('LAWYER') ? cleanLawyerSubs(v.lawyerSubAreas) : [],
    introText: v.introText?.trim() || null,
    hasInsurance: ins,
    insurer: ins ? String(v.insurer ?? '').trim() || null : null,
    policyNumber: ins ? String(v.policyNumber ?? '').trim() || null : null,
    coveragePerClaim: ins && toInt(v.coveragePerClaim) > 0 ? toInt(v.coveragePerClaim) : null,
    coverageAnnual: ins && toInt(v.coverageAnnual) > 0 ? toInt(v.coverageAnnual) : null,
    insuranceExpiry: ins && v.insuranceExpiry ? new Date(v.insuranceExpiry) : null,
  };
}

/** A profil adataiból a felület értékei (szerkesztéshez). */
export function extrasFromDb(p: any): ProfileExtras {
  return {
    yearsInPractice: p?.yearsInPractice != null ? String(p.yearsInPractice) : '',
    teamSize: p?.teamSize ?? '',
    focusAreas: p?.focusAreas ?? [],
    industries: p?.industries ?? [],
    clientSegments: p?.clientSegments ?? [],
    lawyerSubAreas: p?.lawyerSubAreas ?? [],
    introText: p?.introText ?? '',
    hasInsurance: !!p?.hasInsurance,
    insurer: p?.insurer ?? '',
    policyNumber: p?.policyNumber ?? '',
    coveragePerClaim: p?.coveragePerClaim != null ? String(p.coveragePerClaim) : '',
    coverageAnnual: p?.coverageAnnual != null ? String(p.coverageAnnual) : '',
    insuranceExpiry: p?.insuranceExpiry ? new Date(p.insuranceExpiry).toISOString().slice(0, 10) : '',
  };
}

export const teamSizeLabel = (v?: string | null) => TEAM_SIZES.find((t) => t.value === v)?.label ?? null;
export const segmentLabels = (vs?: string[] | null) =>
  (vs ?? []).map((v) => CLIENT_SEGMENTS.find((c) => c.value === v)?.label ?? v);

/** „50 millió Ft” jellegű rövid összeg. */
export function shortHuf(n?: number | null): string {
  if (!n) return '–';
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toLocaleString('hu-HU', { maximumFractionDigits: 1 })} milliárd Ft`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toLocaleString('hu-HU', { maximumFractionDigits: 1 })} millió Ft`;
  return `${n.toLocaleString('hu-HU')} Ft`;
}
