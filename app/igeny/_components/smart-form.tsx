'use client';

import { readStoredSource } from '@/lib/traffic-source';
import { clientContactInfoError, clientTextsContactError } from '@/lib/contact-filter';
import { useState, useEffect, useRef, createContext, useContext } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CityAutocomplete, isValidCity } from '@/components/city-autocomplete';
import { useSession, getSession } from 'next-auth/react';
import { credentialsSignIn, tokenSignIn } from '@/lib/client-signin';
import { LAWYER_AREA_OPTIONS, lawyerArea, lawyerQuestionsFor, lawyerAnswersMissing, FORMATION_SUB } from '@/lib/lawyer-tree';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ChevronLeft, ChevronRight, CalendarIcon, Send, ArrowLeft, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { NewPasswordFields, PasswordInput } from '@/components/password-fields';
import { passwordOk } from '@/lib/password-policy';
import { MatchPreviewBox } from './match-preview-box';
import { RequestDetails } from '@/components/request-details';
import { previewRequests } from '@/lib/request-preview';
import {
  type Opt,
  INVOICE_BANDS, BANK_BANDS, PAYROLL_NEED, VAT_FREQUENCY, REPORT_TYPES, INVENTORY_OPTS, CASH_DESK_OPTS, DOC_FORMAT_OPTS, SWITCH_REASONS,
  BOOKKEEPING_STATE, TAX_FORMS_SOLE, TAX_FORMS_COMPANY, TAX_TASKS, RELATED_PARTY, TP_PARTIES, TP_TYPES, TP_VALUE, TP_DOC_STATUS,
  YES_NO_UNKNOWN, DISPUTED_AMOUNT, RESIDENCY_OPTS, NAV_STAGE_EXTRA, AUDIT_ENGAGEMENT, FISCAL_YEAR_END, AUDIT_HISTORY, PRIOR_OPINION,
  GROUP_STATUS, BOOKKEEPING_BY, AUDIT_INVENTORY, AUDIT_REPORT_DUE, AUDIT_SITES, FX_TRANSACTIONS, REPORT_LANGUAGE, COUNTERPARTY, LEGAL_DEADLINE_TYPES, LEGAL_SIDE, LEGAL_VALUE, DOC_LANGUAGE,
  deadlineRange, todayBudapest,
  DOC_LANGUAGES, PROC_STAGES, HEADCOUNT_BANDS, RE_TYPES, CO_FORMS, CO_MEMBERS, FAMILY_AGREEMENT, ASSET_VALUE, EMPLOYEES_AFFECTED,
  EMPLOYMENT_LENGTH, CONTRACT_SIZE, CONTRACT_BASIS, DEBTORS_COUNT, LEGAL_TITLE, DEAL_TYPES, OFFENSE_SEVERITY,
} from '@/lib/request-details';
import { FadeIn } from '@/components/ui/animate';
import { format } from 'date-fns';
import { hu } from 'date-fns/locale';
import {
  CATEGORIES,
  CATEGORY_MAP,
  COOPERATION_TYPES,
  COOPERATION_BY_BRANCH,
  FEE_TYPES,
  FEE_BY_BRANCH,
  TAX_NAV_COOPERATION,
  COMPANY_FORMS,
  TAX_FORMS,
  ACCOUNTING_STANDARDS,
  TAX_TYPES,
  TAX_TYPES_INDIVIDUAL,
  AUDIT_SERVICES,
  AUDITOR_REVENUE_BANDS,
  AUDITOR_BALANCE_BANDS,
  LAWYER_CLIENT_TYPES,
  ONGOING_PROCEDURES,
} from '@/lib/constants';

const STORAGE_KEY = 'szakerto_igeny_form';
const CATEGORY_BY_SLUG: Record<string, string> = { konyvelo: 'ACCOUNTANT', adotanacsado: 'TAX_ADVISOR', konyvvizsgalo: 'AUDITOR', ugyved: 'LAWYER' };

interface FormData {
  entityType: string;
  hasTaxNumber: boolean;
  taxNumberStatus: string;
  crossBorder: string;
  crossBorderCountries: string;
  categories: string[];
  subCategories: string[];
  description: string;
  descAccountingTax: string;
  formMode: string; // quick | full
  descAuditor: string;
  wantsLawyerFormation: boolean;
  lawyerFormationDescription: string;
  cooperationType: string;
  cooperationOption: string;
  feeType: string;
  coopByBranch: Record<string, string>;
  feeByBranch: Record<string, string>;
  geoScope: string;
  geoCounties: string[];
  geoCities: string;
  maxDistanceKm: string;
  isExisting: string;
  taxNumber: string;
  mainActivity: string;
  companyForm: string;
  isMainJob: string;
  officeLocation: string;
  bookkeepingOrdered: string;
  retroactive: string;
  retroactiveFrom: string;
  neededFrom: string;
  navProcedure: string;
  navProcedureType: string;
  navProcedureDesc: string;
  balanceSheetTotal: string;
  accountingStandard: string;
  remoteAccepted: string;
  revenue: string;
  employeeCount: string;
  taxForm: string;
  isVatPayer: string;
  vatType: string;
  bankAccounts: string;
  hasCar: string;
  auditRequired: string;
  taxTypes: string[];
  auditServices: string[];
  reportDeadline: string;
  caseValue: string;
  caseValueUnit: string;
  euSales: string;
  euPurchases: string;
  nonEuSales: string;
  nonEuPurchases: string;
  deadline: string;
  name: string;
  email: string;
  password: string;
  phone: string;
  clientType: string;
  legalArea: string;
  legalSubArea: string;
  legalSubAreas: string[];
  ongoingProcedure: string;
  lawyerDescription: string;
  details: Record<string, any>;
  urgent: boolean;
  shareTaxNumber: boolean;
  shareTaxChoice: string;
  [key: string]: any;
}

const defaultForm: FormData = {
  entityType: '',
  hasTaxNumber: false,
  taxNumberStatus: '',
  crossBorder: '',
  crossBorderCountries: '',
  categories: [],
  subCategories: [],
  description: '',
  descAccountingTax: '',
  formMode: '',
  descAuditor: '',
  wantsLawyerFormation: false,
  lawyerFormationDescription: '',
  cooperationType: '',
  cooperationOption: '',
  feeType: '',
  coopByBranch: {},
  feeByBranch: {},
  geoScope: 'NATIONAL',
  geoCounties: [],
  geoCities: '',
  maxDistanceKm: '',
  isExisting: '',
  taxNumber: '',
  mainActivity: '',
  companyForm: '',
  isMainJob: '',
  officeLocation: '',
  bookkeepingOrdered: '',
  retroactive: '',
  retroactiveFrom: '',
  neededFrom: '',
  navProcedure: '',
  navProcedureType: '',
  navProcedureDesc: '',
  balanceSheetTotal: '',
  accountingStandard: '',
  remoteAccepted: '',
  revenue: '',
  employeeCount: '',
  taxForm: '',
  isVatPayer: '',
  vatType: '',
  bankAccounts: '',
  hasCar: '',
  auditRequired: '',
  taxTypes: [],
  auditServices: [],
  reportDeadline: '',
  caseValue: '',
  caseValueUnit: 'millió Ft',
  euSales: '',
  euPurchases: '',
  nonEuSales: '',
  nonEuPurchases: '',
  deadline: '',
  name: '',
  email: '',
  password: '',
  phone: '',
  clientType: '',
  legalArea: '',
  legalSubArea: '',
  legalSubAreas: [],
  ongoingProcedure: '',
  lawyerDescription: '',
  details: {},
  urgent: false,
  shareTaxNumber: false,
  shareTaxChoice: '',
};

function PrivacyNote() {
  return (
    <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
      Kérjük, az ügy lényegét írja le, szenzitív személyes adatokat (pl. személyi igazolványszám,
      pontos számlaszámok) az ajánlatadás előtt még ne adjon meg.{' '}
      Adatait az{' '}
      <a href="/adatvedelem" target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline underline-offset-2">
        adatvédelmi tájékoztató
      </a>{' '}
      szerint kezeljük.
    </div>
  );
}

export function SmartForm({ launchCounty, invite, onlineOnly, hereCats, onlineCats, onWaitlist }: {
  launchCounty?: string;
  invite?: string;
  onlineOnly?: boolean;
  /** Szakmánkénti nyitás: a megyében (személyesen is) kérhető szakterületek. Hiányzik = mind. */
  hereCats?: string[];
  /** Online kérhető szakterületek (máshol nyitva vannak). Hiányzik = mind. */
  onlineCats?: string[];
  /** Feliratkozás a még zárt szakterületekre. */
  onWaitlist?: () => void;
} = {}) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormData>(defaultForm);
  const catHere = (c: string) => !hereCats || hereCats.includes(c);
  const catOnline = (c: string) => !onlineCats || onlineCats.includes(c);
  const catAllowed = (c: string) => (onlineOnly ? catOnline(c) : catHere(c) || catOnline(c));
  // Ha valamelyik választott szakterület a megyében még csak online kérhető, az egész kérés online megy.
  const forceOnline = !!onlineOnly || form.categories.some((c: string) => !catHere(c));
  useEffect(() => {
    if (forceOnline && form.remoteAccepted === 'in_person') setForm((p: FormData) => ({ ...p, remoteAccepted: 'online' }));
  }, [forceOnline, form.remoteAccepted]);
  const [loading, setLoading] = useState(false);
  // Beküldés előtti kérdés (Gábor, 2026-12-16): ha a megyében egy kért szakterületen nincs személyes szakember,
  // az ügyfél választ: a régióból kér ajánlatot, vagy országosra (online) vált. A választás a beküldés törzsébe kerül.
  const scopeExtra = useRef<Record<string, string>>({});
  const [scopeAsk, setScopeAsk] = useState<{ missing: string[]; regionLabel: string | null; regionOk: boolean } | null>(null);
  const [mounted, setMounted] = useState(false);
  const { data: session } = useSession() || {};
  const isLoggedIn = !!session?.user;
  const [authMode, setAuthMode] = useState<'register' | 'login'>('register');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');

  const isLawyerOnly = form.categories.length === 1 && form.categories[0] === 'LAWYER';
  const hasLawyer = form.categories.includes('LAWYER');
  const hasAccountant = form.categories.includes('ACCOUNTANT');
  const hasTax = form.categories.includes('TAX_ADVISOR');
  const hasAuditor = form.categories.includes('AUDITOR');
  const hasAccounting = hasAccountant || hasTax || hasAuditor;

  // Egyetlen könyvelési ág van kiválasztva? (ág-specifikus opciókhoz)
  const accountingCats = form.categories.filter((c: string) => ['ACCOUNTANT', 'TAX_ADVISOR', 'AUDITOR'].includes(c));
  const singleAccountingBranch = accountingCats.length === 1 ? accountingCats[0] : null;
  const onlyAuditor = singleAccountingBranch === 'AUDITOR' && !hasLawyer;
  // Szakterületenkénti együttműködés + díjtípus: a kiválasztott kategóriák kanonikus sorrendben.
  const feeBranches = CATEGORIES.map((c) => c.id).filter((id) => form.categories.includes(id));
  const coopOptionsFor = (branch: string) =>
    COOPERATION_BY_BRANCH[branch]
      ? COOPERATION_BY_BRANCH[branch]
      : COOPERATION_TYPES.map((c) => ({ value: c.value, label: c.label, coop: c.value }));
  const feeOptionsFor = (branch: string) =>
    FEE_BY_BRANCH[branch] ? FEE_BY_BRANCH[branch] : FEE_TYPES;
  // A kiválasztott együttműködés eseti (ONE_TIME) jellegű-e az adott ágon.
  // Eseti megbízásnál a visszatérő díjtípusok (havi, éves) nem választhatók (minden ágon egységesen).
  const coopIsOneTime = (branch: string) => {
    const sel = form.coopByBranch?.[branch];
    if (!sel) return false;
    const list = COOPERATION_BY_BRANCH[branch];
    if (list) return list.find((o) => o.value === sel)?.coop === 'ONE_TIME';
    return sel === 'ONE_TIME';
  };

  // B5: ha "NAV ellenőrzés és képviselet" az adóügyi együttműködés, a NAV eljárás kötelezően "Igen".
  const navForced = form.coopByBranch?.['TAX_ADVISOR'] === TAX_NAV_COOPERATION;

  // Item 5: távolságalap – a kereső akkor ad meg távolságot, ha személyes + DISTANCE opciót választott.
  const wantsDistance = form.remoteAccepted === 'in_person';

  const MIN_DESC = 50;
  // Gábor, 2026-12-14: folyamatos könyvelésnél (adó nélkül) a leírás nem kötelező, a munkamennyiségből árazható.
  const descATRequired = hasTax || (hasAccountant && coopIsOneTime('ACCOUNTANT'));
  const descOk = () => {
    if (descATRequired && (form.descAccountingTax?.trim().length ?? 0) < MIN_DESC) return false;
    if (hasAuditor && (form.descAuditor?.trim().length ?? 0) < MIN_DESC) return false;
    if (hasLawyer && (form.lawyerDescription?.trim().length ?? 0) < MIN_DESC) return false;
    return true;
  };

  // A lépések dinamikus listája entitástípus + ág szerint.
  // Folyamatos (nem eseti) könyvelési megbízásnál kérdezzük a munka mennyiségét.
  const acctContinuous = hasAccountant && !coopIsOneTime('ACCOUNTANT');
  const buildStepKeys = (): string[] => {
    if (!form.entityType) return ['entity'];
    const keys: string[] = ['entity', 'category'];
    if (form.entityType === 'INDIVIDUAL') {
      if (isLawyerOnly) {
        keys.push('cooperation', 'geo', 'legalArea', 'lawyerCase', 'crossborder', 'lawyerDesc', 'deadline');
      } else {
        keys.push('cooperation', 'geo', 'indivBusiness', 'indivValue');
        if (acctContinuous && form.hasTaxNumber) keys.push('acctWork');
        if (hasTax) keys.push('taxTask');
        if (hasLawyer) keys.push('legalArea', 'lawyerCase');
        keys.push('crossborder', 'description', 'deadline');
      }
    } else {
      if (isLawyerOnly) {
        keys.push('clientType', 'cooperation', 'geo', 'legalArea', 'lawyerCase', 'lawyerDesc', 'deadline');
      } else {
        keys.push('cooperation', 'geo', 'business', 'financial');
        if (acctContinuous) keys.push('acctWork');
        if (hasTax) keys.push('taxTask');
        if (hasAuditor) keys.push('auditInfo');
        keys.push('international');
        if (hasLawyer) keys.push('legalArea', 'lawyerCase');
        keys.push('description', 'deadline');
      }
    }
    keys.push('review');
    if (!isLoggedIn) keys.push('registration');
    return keys;
  };

  const stepKeys = buildStepKeys();
  const totalSteps = stepKeys.length;
  const currentKey = stepKeys[step - 1] ?? 'entity';

  // Névtelen lépésmérés: melyik lépésig jutnak el a kitöltők (lemorzsolódás). Egy böngészőfül = egy munkamenet.
  useEffect(() => {
    if (!mounted) return;
    try {
      let sid = sessionStorage.getItem('pv_form_session');
      if (!sid) { sid = (globalThis.crypto?.randomUUID?.() ?? String(Math.random()).slice(2)); sessionStorage.setItem('pv_form_session', sid); }
      const payload = JSON.stringify({ session: sid, step: currentKey, idx: step, total: stepKeys.length, mode: form.formMode || null, cats: form.categories });
      navigator.sendBeacon?.('/api/track/form-step', new Blob([payload], { type: 'application/json' })) || fetch('/api/track/form-step', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true });
    } catch { /* a mérés soha ne zavarja a kitöltést */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentKey, mounted]);

  useEffect(() => {
    setMounted(true);
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Korábbi változat által elmentett jelszó eltávolítása.
        if (parsed && 'password' in parsed) delete parsed.password;
        setForm({ ...defaultForm, ...(parsed ?? {}), ...(onlineOnly ? { remoteAccepted: 'online' } : {}) });
      } else if (onlineOnly) {
        setForm({ ...defaultForm, remoteAccepted: 'online' });
      }
    } catch { /* ignore */ }
    // A kezdőlap szakterület-soráról érkezve (?szakterulet=konyvelo) az a szakterület előre be van jelölve.
    try {
      const pre = CATEGORY_BY_SLUG[new URLSearchParams(window.location.search).get('szakterulet') ?? ''];
      if (pre) setForm((p: FormData) => (p.categories.includes(pre) ? p : { ...p, categories: [...p.categories, pre] }));
    } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (mounted) {
      try {
        // A jelszó soha nem kerülhet a böngésző tárhelyébe (olvasható formában maradna ott).
        const { password: _pw, ...safeForm } = form as any;
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...safeForm, step }));
      } catch { /* ignore */ }
    }
  }, [form, step, mounted]);

  // B5 automatizmus: NAV képviselet esetén NAV eljárás = Igen.
  useEffect(() => {
    if (navForced && form.navProcedure !== 'yes') {
      setForm((prev: FormData) => ({ ...prev, navProcedure: 'yes' }));
    }
  }, [navForced]);

  // Ágváltáskor (kevesebb lépés) ne ragadjunk túlindexelt lépésen.
  useEffect(() => {
    if (step > stepKeys.length) setStep(stepKeys.length);
  }, [stepKeys.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const update = (field: string, value: any) => {
    setForm((prev: FormData) => ({ ...prev, [field]: value }));
  };

  const toggleArray = (field: string, value: string) => {
    setForm((prev: FormData) => {
      const arr: string[] = prev[field] ?? [];
      return { ...prev, [field]: arr.includes(value) ? arr.filter((x) => x !== value) : [...arr, value] };
    });
  };

  // Bővített kérdések (form.details): egy- és többválasztós segédfüggvények.
  const det = (k: string) => form.details?.[k];
  const setDet = (k: string, v: any) => setForm((prev: FormData) => ({ ...prev, details: { ...(prev.details ?? {}), [k]: v } }));
  const toggleDet = (k: string, v: string) =>
    setForm((prev: FormData) => {
      const cur: string[] = Array.isArray(prev.details?.[k]) ? prev.details[k] : [];
      return { ...prev, details: { ...(prev.details ?? {}), [k]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] } };
    });
  const has = (k: string) => { const v = det(k); return Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && v !== ''; };

  // ---- Ellenőrzés beküldés előtt: így látják a szakemberek ----
  function renderReviewStep() {
    const groups = previewRequests(form);
    const jumpTo = (key: string) => {
      const i = stepKeys.indexOf(key);
      if (i >= 0) setStep(i + 1);
    };
    const editKey = (k: string) =>
      k === 'law' || k === 'lawform' ? (stepKeys.includes('lawyerCase') ? 'lawyerCase' : 'description')
      : k === 'aud' ? (stepKeys.includes('auditInfo') ? 'auditInfo' : 'description')
      : stepKeys.includes('acctWork') ? 'acctWork' : stepKeys.includes('taxTask') ? 'taxTask' : 'description';
    const title = (cats: string[]) =>
      cats.length === 2 ? 'a könyvelők és adószakemberek' : cats[0] === 'ACCOUNTANT' ? 'a könyvelők' : cats[0] === 'TAX_ADVISOR' ? 'az adószakemberek' : cats[0] === 'AUDITOR' ? 'a könyvvizsgálók' : 'az ügyvédek';
    return (
      <div className="space-y-5">
        <Label className="text-base font-semibold">Ellenőrzés beküldés előtt</Label>
        {/* Gyors ajánlatkérésnél beküldés előtt felkínáljuk a részletes kérdéseket (Gábor, 2026-12-29). */}
        {form.formMode === 'quick' && (
          <div className="rounded-lg border border-gold/60 bg-gold/10 p-4 text-sm">
            <p>
              Ha válaszol még néhány kérdésre (kb. 3 perc), pontosabb ajánlatokat kap, kevesebb visszakérdezéssel, és hamarabb megtalálja a
              megfelelő szakembert. A már megadott válaszai megmaradnak.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  update('formMode', 'full');
                  const i = stepKeys.indexOf('category');
                  setStep(i >= 0 ? i + 2 : 1);
                }}
              >
                Kiegészítem
              </Button>
              <span className="self-center text-muted-foreground">vagy küldje be így, a lenti gombbal.</span>
            </div>
          </div>
        )}
        <p className="text-sm text-muted-foreground">
          Pontosan így látják kérését a szolgáltatók. {groups.length > 1 ? 'Minden szakterület csak a neki szóló adatokat kapja meg.' : ''} Ha valamit módosítana, a „Módosítás” gombbal visszaléphet.
        </p>
        {groups.map((g) => (
          <div key={g.key} className="rounded-lg border p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">Így látják {title(g.categories)}</p>
              <Button type="button" variant="outline" size="sm" onClick={() => jumpTo(editKey(g.key))}>Módosítás</Button>
            </div>
            {g.description && <p className="text-sm whitespace-pre-wrap">{g.description}</p>}
            <RequestDetails req={g.req} />
          </div>
        ))}
        <div className="rounded-lg border border-dashed p-4 text-sm">
          <p className="flex items-center gap-1.5 font-semibold"><Lock className="h-4 w-4" aria-hidden /> Csak a kapcsolatfelvétel után látják</p>
          <p className="mt-1 text-muted-foreground">
            Az Ön neve, e-mail-címe és telefonszáma{form.shareTaxChoice === 'NO' || !form.shareTaxNumber ? ' (adószámát nem osztotta meg, azt nem kapják meg)' : ''}.
            Ezeket csak az a szolgáltató kapja meg, akivel Ön kapcsolatba lép, így nem hívhatják fel kéretlenül.
          </p>
        </div>
      </div>
    );
  }

  // ---- Bővített kérdések: közös megjelenítők (a komponensek a SmartForm-on kívül vannak, hogy gépeléskor ne épüljenek újra) ----
  const cr = (k: string, label: string, opts: Opt[], required = false, hint?: string) => (
    <ChoiceRow idp={k} label={label} opts={opts} required={required} hint={hint} value={det(k) ?? ''} onChange={(v) => setDet(k, v)} />
  );
  const mr = (k: string, label: string, opts: Opt[], required = false) => (
    <MultiRow idp={k} label={label} opts={opts} required={required} value={Array.isArray(det(k)) ? det(k) : []} onToggle={(v) => toggleDet(k, v)} />
  );


  const toggleCategory = (cat: string) => {
    setForm((prev: FormData) => {
      const cats = prev.categories.includes(cat)
        ? prev.categories.filter((c: string) => c !== cat)
        : [...prev.categories, cat];
      // Ágváltáskor a már nem választott ágak együttműködés/díj választását eltávolítjuk.
      const coopByBranch = { ...prev.coopByBranch };
      const feeByBranch = { ...prev.feeByBranch };
      Object.keys(coopByBranch).forEach((b) => { if (!cats.includes(b)) delete coopByBranch[b]; });
      Object.keys(feeByBranch).forEach((b) => { if (!cats.includes(b)) delete feeByBranch[b]; });
      return { ...prev, categories: cats, coopByBranch, feeByBranch };
    });
  };



  const setBranchCoop = (branch: string, optValue: string) => {
    setForm((prev: FormData) => {
      const coopByBranch = { ...prev.coopByBranch, [branch]: optValue };
      const feeByBranch = { ...prev.feeByBranch };
      const list = COOPERATION_BY_BRANCH[branch];
      const isOneTime = list ? list.find((o) => o.value === optValue)?.coop === 'ONE_TIME' : optValue === 'ONE_TIME';
      // Eseti megbízásnál a havi és éves díj nem választható – korábbi ilyen választást töröljük.
      if (isOneTime && (feeByBranch[branch] === 'MONTHLY' || feeByBranch[branch] === 'YEARLY')) {
        delete feeByBranch[branch];
      }
      return { ...prev, coopByBranch, feeByBranch };
    });
  };

  const setBranchFee = (branch: string, val: string) => {
    setForm((prev: FormData) => ({ ...prev, feeByBranch: { ...prev.feeByBranch, [branch]: val } }));
  };

  // A dátumválasztó naptár kiválasztás után bezárul (mobilon különben a gombokat takarja).
  const [deadlineOpen, setDeadlineOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  // Ügyvédi kérés cég ügyféltől, vállalkozási adatlap nélkül (csak ügyvédet keres): itt kérdezzük a cégadatokat.
  const lawyerCompanyOnly = isLawyerOnly && form.entityType !== 'INDIVIDUAL' && form.clientType !== '' && form.clientType !== 'INDIVIDUAL';
  const isFormation = (form.legalSubAreas ?? []).includes(FORMATION_SUB);

  // Ajánlattételi határidő: legalább 3 munkanap, sürgősnél (NAV-ügy, ügyvéd) 1 munkanap; legfeljebb 14 nap.
  const urgentAllowed = hasLawyer || form.navProcedure === 'yes' || (Array.isArray(form.details?.taxTasks) && form.details.taxTasks.includes('NAV'));
  const dlRange = deadlineRange(form.urgent && urgentAllowed);
  const deadlineInRange = (iso: string) => {
    const day = todayBudapest(new Date(iso));
    return day >= dlRange.min && day <= dlRange.max;
  };

  const canNext = () => {
    // Elérhetőség az ügyfél leírásában: amíg benne van, nem lehet továbblépni (Gábor, 2026-12-31).
    if (clientTextsContactError(form as any)) return false;
    // Item 6: NAV eljárás mező kötelező (ha könyvelés/adó ág); „Igen” esetén a leírás is.
    const navRequired = hasAccountant || hasTax;
    const navOk = !navRequired
      || (form.navProcedure !== ''
        && (form.navProcedure !== 'yes' || ((form.navProcedureDesc?.trim().length ?? 0) >= MIN_DESC
          && has('navDeadline') && (det('navDeadline') !== 'YES' || has('navDeadlineDate'))
          && (!hasTax || has('disputedAmount')))));
    // Item 5: ha távolságot ad meg, a Székhely/helyszín (település) kötelező és validált.
    const distRefOk = !wantsDistance || isValidCity(form.officeLocation);
    // Könyvelésnél kötelező: az eddigi könyvelés állapota és a visszamenőleges könyvelés (Gábor, 2026-12-14).
    const recordsOk = !hasAccountant || (has('bookkeepingState') && form.retroactive !== ''
      && (form.retroactive !== 'yes' || form.retroactiveFrom.trim() !== ''));
    switch (currentKey) {
      case 'entity': return form.entityType !== '';
      case 'category': return form.categories.length > 0 && form.categories.every(catAllowed) && form.formMode !== '';
      case 'clientType': return form.clientType !== '';
      case 'cooperation': return feeBranches.every((b) => (form.coopByBranch?.[b] ?? '') !== '' && (b === 'AUDITOR' || (form.feeByBranch?.[b] ?? '') !== ''));
      case 'geo': {
        if (form.remoteAccepted === '') return false;
        if (form.remoteAccepted !== 'in_person') return true;
        return (form.maxDistanceKm?.toString().trim() ?? '') !== '' && isValidCity(form.officeLocation);
      }
      case 'business': {
        const shareOk = form.isExisting !== 'existing' || form.shareTaxChoice === 'NO' || (form.shareTaxChoice === 'YES' && form.taxNumber.trim().length >= 8);
        const baseOk = form.isExisting !== '' && form.mainActivity !== '' && form.companyForm !== '' && shareOk
          && isValidCity(form.officeLocation) && (form.companyForm !== 'Egyéni vállalkozó' || form.isMainJob !== '')
          && (!form.wantsLawyerFormation || (form.lawyerFormationDescription?.trim().length ?? 0) >= MIN_DESC);
        return baseOk && navOk && distRefOk && recordsOk;
      }
      case 'financial': if (!onlyAuditor) {
          const isPriv = form.companyForm === 'Magánszemély';
          if (hasTax && form.taxTypes.length === 0) return false;
          if (hasAccountant && !isPriv && (!has('taxFormCode') || form.isVatPayer === '' || !has('fxTransactions'))) return false;
          return true;
        }
        return onlyAuditor
        ? form.accountingStandard !== '' && form.revenue !== '' && form.balanceSheetTotal !== '' && String(form.employeeCount ?? '').trim() !== ''
          && (!coopIsOneTime('AUDITOR') || form.auditServices.length > 0)
        : true;
      case 'international': return true;
      case 'indivBusiness': return form.mainActivity !== '' && navOk && (!form.hasTaxNumber || recordsOk) && distRefOk && isValidCity(form.officeLocation) && (!(hasAccountant || hasTax) || form.taxNumberStatus !== '');
      case 'indivValue': return !hasTax || form.taxTypes.length > 0;
      case 'crossborder': return form.crossBorder !== '' && (form.crossBorder !== 'yes' || form.crossBorderCountries.trim() !== '');
      case 'legalArea': return form.legalArea !== '' && (form.legalArea === 'OTHER' || (form.legalSubAreas.length > 0 && !lawyerAnswersMissing(form.details, form.legalSubAreas)));
      case 'description': return descOk();
      case 'lawyerDesc': return (form.lawyerDescription?.trim().length ?? 0) >= MIN_DESC;
      case 'acctWork': return has('outInvoices') && has('inInvoices') && has('bankItems') && has('payroll')
        && (det('payroll') !== 'YES' || (Number(det('payrollCount')) > 0));
      case 'taxTask': return has('taxTasks') && (!form.details?.taxTasks?.includes('NAV') || form.navProcedure === 'yes' || has('disputedAmount')) && (!form.details?.taxTasks?.includes('TRANSFER_PRICING') || (has('tpParties') && has('tpValue') && has('tpDocStatus')));
      case 'auditInfo': return has('auditEngagement') && has('fiscalYearEnd') && (det('fiscalYearEnd') !== 'OTHER' || has('fiscalYearEndDate')) && has('auditHistory') && has('auditReportDue') && has('groupStatus') && (acctContinuous || has('reportType'));
      case 'lawyerCase': return has('counterparty') && has('legalDeadlineType')
        && (['NONE', 'UNKNOWN'].includes(det('legalDeadlineType')) || has('legalDeadlineDate'))
        && (!lawyerCompanyOnly || form.shareTaxChoice === 'NO' || (form.shareTaxChoice === 'YES' && form.taxNumber.trim().length >= 8))
;
      case 'deadline': return form.deadline !== '' && deadlineInRange(form.deadline);
      case 'registration': return authMode === 'login'
        ? (loginEmail !== '' && loginPassword !== '')
        : (form.name.trim() !== '' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()));
      default: return true;
    }
  };

  const destFor = (role?: string) => (role === 'PROFESSIONAL' ? '/szolgaltato' : '/ugyfel');

  const submitRequest = async (): Promise<boolean> => {
    const reqRes = await fetch('/api/service-requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, ...(forceOnline ? { remoteAccepted: 'online' } : {}), ...scopeExtra.current, launchCounty, invite, source: readStoredSource() }),
    });
    const reqData = await reqRes.json();
    if (!reqRes.ok) {
      toast.error(reqData?.error || 'Hiba az igény beállítása során');
      return false;
    }
    toast.success('Igényét sikeresen elküldtük!');
    localStorage.removeItem(STORAGE_KEY);
    try {
      const sid = sessionStorage.getItem('pv_form_session');
      if (sid) fetch('/api/track/form-step', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
        body: JSON.stringify({ session: sid, step: 'submitted', idx: stepKeys.length + 1, total: stepKeys.length, mode: form.formMode || null, cats: form.categories }) });
    } catch { /* ignore */ }
    return true;
  };

  /** Személyes kérésnél előbb megnézzük, van-e a megyében szakember; ha nincs, megkérdezzük az ügyfelet. */
  const trySubmit = async () => {
    scopeExtra.current = {};
    if (!forceOnline && form.remoteAccepted === 'in_person' && launchCounty && form.categories.length) {
      try {
        const r = await fetch(`/api/request-availability?county=${encodeURIComponent(launchCounty)}&cats=${form.categories.join(',')}`);
        if (r.ok) {
          const a = await r.json();
          if (a?.missingInCounty?.length) {
            setScopeAsk({ missing: a.missingInCounty, regionLabel: a.regionLabel ?? null, regionOk: !a.missingInRegion?.length && !!a.regionLabel });
            return;
          }
        }
      } catch {
        /* ha nem sikerül ellenőrizni, a megszokott módon megy tovább */
      }
    }
    await handleSubmit();
  };

  const chooseScope = async (choice: 'REGION' | 'NATIONAL') => {
    scopeExtra.current = choice === 'REGION' ? { geoScopeChoice: 'REGION' } : { remoteAccepted: 'online' };
    setScopeAsk(null);
    if (choice === 'NATIONAL') setForm((p: FormData) => ({ ...p, remoteAccepted: 'online' }));
    await handleSubmit();
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      if (isLoggedIn) {
        if (await submitRequest()) {
          router.replace(destFor((session?.user as any)?.role));
        }
        return;
      }

      if (authMode === 'login') {
        const loggedIn = await credentialsSignIn(loginEmail, loginPassword);
        if (!loggedIn) {
          toast.error('Hibás e-mail-cím vagy jelszó.');
          return;
        }
        if (await submitRequest()) {
          const sess = await getSession();
          router.replace(destFor((sess?.user as any)?.role));
        }
        return;
      }

      const signupRes = await fetch('/api/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          // Jelszó nélküli regisztráció (Gábor, 2026-12-16): a belépés e-mailes linkkel megy, jelszó később állítható.
          passwordless: true,
          phone: form.phone || null,
          role: 'CLIENT',
        }),
      });
      const signupData = await signupRes.json();
      if (!signupRes.ok) {
        // Már létező email: ne vesszen el a kitöltött űrlap – váltsunk bejelentkezés módra,
        // az adatok a React state-ben és a localStorage-ban is megmaradnak, belépés után azonnal elküldjük.
        if (signupRes.status === 409) {
          setAuthMode('login');
          setLoginEmail(form.email);
          setLoginPassword('');
          toast.error(
            'Ez az e-mail-cím már regisztrálva van. Kérjük, jelentkezzen be – a kitöltött űrlapját megőriztük, és bejelentkezés után azonnal elküldjük. Ha nincs jelszava, a belépőoldalon kérhet e-mailes belépőlinket.',
            { duration: 8000 },
          );
          return;
        }
        toast.error(signupData?.error || 'Hiba a regisztráció során');
        return;
      }

      const loggedIn = signupData?.loginToken ? await tokenSignIn(signupData.loginToken) : false;
      if (!loggedIn) {
        toast.error('Regisztráció sikeres, de a bejelentkezés nem sikerült. Próbáljon bejelentkezni.');
        router.push('/bejelentkezes');
        return;
      }

      if (await submitRequest()) {
        router.replace(`/email-megerosites?email=${encodeURIComponent(form.email)}`);
      }
    } catch (err: any) {
      toast.error('Hiba történt');
    } finally {
      setLoading(false);
    }
  };

  const progress = Math.round((step / totalSteps) * 100);
  const showProgress = stepKeys.length > 1;

  const resetAndHome = () => {
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
    setForm(defaultForm);
    setStep(1);
    router.push('/');
  };

  return (
    <QuickModeContext.Provider value={form.formMode === 'quick'}>
    <Card className="shadow-[var(--shadow-lg)]">
      <CardHeader>
        {step === 1 && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-mark-bold.svg" alt="" aria-hidden="true" className="mx-auto mb-3 h-16 w-auto" />
          </>
        )}
        <CardTitle className="font-display text-xl">
          {isLawyerOnly ? 'Ügyvéd keresése' : 'Szakértő keresése'}
        </CardTitle>
        {showProgress && (
          <div className="mt-3">
            <div className="flex justify-between text-sm text-muted-foreground mb-1">
              <span>{step}. lépés / {totalSteps}</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        )}
      </CardHeader>
      <CardContent>
        <FadeIn key={step}>
          {renderStep(currentKey)}
        </FadeIn>

        <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between [&_button]:w-full sm:[&_button]:w-auto">
          {step === 1 ? (
            <Button variant="ghost" onClick={resetAndHome}>
              <ArrowLeft className="mr-1 h-4 w-4" /> Vissza a főoldalra
            </Button>
          ) : (
            <Button variant="outline" onClick={() => setStep(step - 1)}>
              <ChevronLeft className="mr-1 h-4 w-4" /> Előző
            </Button>
          )}
          <div className="sm:ml-auto">
            {(step < totalSteps || stepKeys.length <= 1) ? (
              <Button onClick={() => setStep(step + 1)} disabled={!canNext()}>
                Következő <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={trySubmit} disabled={loading || !canNext()} loading={loading}>
                <Send className="mr-1 h-4 w-4" /> {isLoggedIn ? 'Igény beküldése' : authMode === 'login' ? 'Belépek és beküldöm' : 'Regisztráció és beküldés'}
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
      <Dialog open={!!scopeAsk} onOpenChange={(o) => !o && setScopeAsk(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Az Ön megyéjében jelenleg nem érhető el: {scopeAsk?.missing.map((c) => (CATEGORY_MAP[c] ?? c).toLowerCase()).join(', ')}</DialogTitle>
            <DialogDescription asChild>
              <div className="space-y-2 text-sm">
                <p>
                  {launchCounty === 'Budapest' ? 'Budapesten' : `${launchCounty} megyében`} erre a szakterületre most nincs személyes
                  együttműködést vállaló szolgáltató. Hogyan küldjük el a kérését?
                </p>
                {!scopeAsk?.regionOk && scopeAsk?.regionLabel && (
                  <p>A régióban ({scopeAsk.regionLabel}) sincs még ilyen szolgáltató, ezért országosan, online együttműködéssel kérhet ajánlatot.</p>
                )}
              </div>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {scopeAsk?.regionOk && (
              <Button className="h-auto w-full justify-start whitespace-normal py-3 text-left" variant="outline" disabled={loading} onClick={() => chooseScope('REGION')}>
                <span>
                  <strong>a) A régióból kérek ajánlatot ({scopeAsk.regionLabel})</strong>
                  <span className="block text-xs font-normal text-muted-foreground">Személyes együttműködés; a régió bármelyik megyéjéből jöhet ajánlat, a megadott távolságot ekkor nem vesszük figyelembe.</span>
                </span>
              </Button>
            )}
            <Button className="h-auto w-full justify-start whitespace-normal py-3 text-left" variant="outline" disabled={loading} onClick={() => chooseScope('NATIONAL')}>
              <span>
                <strong>{scopeAsk?.regionOk ? 'b) ' : ''}Országos ajánlatot kérek</strong>
                <span className="block text-xs font-normal text-muted-foreground">Online együttműködés; az ország bármely részéről érkezhet ajánlat.</span>
              </span>
            </Button>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setScopeAsk(null)}>Vissza az űrlaphoz</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </QuickModeContext.Provider>
  );

  // ---- Lépés-diszpécser (kulcs alapján) ----
  function renderStep(key: string) {
    switch (key) {
      case 'entity': return renderEntityStep();
      case 'category': return renderCategoryStep();
      case 'clientType': return renderLawyerClientType();
      case 'cooperation': return renderCooperationStep();
      case 'geo': return renderGeoStep();
      case 'business': return renderBusinessStep();
      case 'financial': return renderFinancialStep();
      case 'international': return renderInternationalStep();
      case 'indivBusiness': return renderIndivBusinessStep();
      case 'indivValue': return renderIndivValueStep();
      case 'crossborder': return renderCrossBorderStep();
      case 'legalArea': return renderLegalAreaStep();
      case 'description': return renderDescriptionStep();
      case 'lawyerDesc': return renderLawyerDescriptionStep();
      case 'acctWork': return renderAcctWorkStep();
      case 'taxTask': return renderTaxTaskStep();
      case 'auditInfo': return renderAuditInfoStep();
      case 'lawyerCase': return renderLawyerCaseStep();
      case 'deadline': return renderDeadlineStep();
      case 'review': return renderReviewStep();
      case 'registration': return renderRegistrationStep();
      default: return null;
    }
  }

  function selectEntity(type: string) {
    setForm((prev: FormData) => ({
      ...prev,
      entityType: type,
      hasTaxNumber: type === 'INDIVIDUAL' ? prev.hasTaxNumber : false,
      taxNumberStatus: type === 'INDIVIDUAL' ? prev.taxNumberStatus : '',
      categories: type === 'INDIVIDUAL' ? prev.categories.filter((c: string) => c !== 'AUDITOR') : prev.categories,
      companyForm: type === 'INDIVIDUAL' ? (prev.taxNumberStatus === 'yes' ? 'Adószámos magánszemély' : 'Magánszemély') : '',
      clientType: type === 'INDIVIDUAL' ? 'INDIVIDUAL' : '',
    }));
  }

  function renderEntityStep() {
    return (
      <div className="space-y-4">
        <Label className="text-base font-semibold">Ki keresi a szakértőt?</Label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { id: 'INDIVIDUAL', label: 'Magánszemély', desc: 'Saját, nem vállalkozási ügyben keres szakértőt (pl. SZJA, ingatlan, öröklés, magánjogi ügy).' },
            { id: 'ORG', label: 'Vállalkozás, szervezet', desc: 'Cég, egyéni vállalkozó vagy más szervezet nevében keres szakértőt.' },
          ].map((opt) => (
            <div
              key={opt.id}
              className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                form.entityType === opt.id ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
              }`}
              onClick={() => selectEntity(opt.id)}
            >
              <span className="font-medium">{opt.label}</span>
              <p className="text-sm text-muted-foreground mt-1">{opt.desc}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  function renderCategoryStep() {
    return (
      <div className="space-y-4">
        <Label className="text-base font-semibold">Milyen szakértőt keres? (több is választható)</Label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(form.entityType === 'INDIVIDUAL' ? CATEGORIES.filter((c) => c.id !== 'AUDITOR') : CATEGORIES).map((cat) => {
            const allowed = catAllowed(cat.id);
            const selected = form.categories.includes(cat.id);
            return (
              <div
                key={cat.id}
                className={`p-4 rounded-lg border-2 transition-all ${
                  !allowed && !selected
                    ? 'border-dashed border-border opacity-60'
                    : selected
                      ? `cursor-pointer ${allowed ? 'border-primary bg-primary/5' : 'border-destructive bg-destructive/5'}`
                      : 'cursor-pointer border-border hover:border-primary/50'
                }`}
                onClick={() => (allowed || selected) && toggleCategory(cat.id)}
                aria-disabled={!allowed}
              >
                <div className="flex items-center gap-2">
                  <Checkbox checked={selected} disabled={!allowed && !selected} />
                  <span className="font-medium">{cat.label}</span>
                </div>
                <p className="text-sm text-muted-foreground mt-1">{cat.description}</p>
                {!allowed ? (
                  <p className="mt-1 text-xs font-medium text-muted-foreground">Ebben a megyében hamarosan indul.</p>
                ) : !onlineOnly && !catHere(cat.id) ? (
                  <p className="mt-1 text-xs font-medium text-muted-foreground">Ebben a megyében egyelőre csak online együttműködéssel kérhető.</p>
                ) : null}
              </div>
            );
          })}
        </div>
        {(form.entityType === 'INDIVIDUAL' ? CATEGORIES.filter((c) => c.id !== 'AUDITOR') : CATEGORIES).some((c) => !catAllowed(c.id)) && onWaitlist && (
          <p className="text-sm text-muted-foreground">
            Olyan szakértőt keres, akire itt még nem kérhet ajánlatot?{' '}
            <button type="button" onClick={onWaitlist} className="text-foreground underline underline-offset-4">Értesítést kérek, amikor elindul</button>
          </p>
        )}
        {hasAccountant && hasTax && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 mt-4">
            Könyvelést és adótanácsadást együtt jelölt be. Erre a megkeresésre ajánlatot
            csak olyan szolgáltató adhat, aki regisztrált könyvelő <strong className="font-extrabold text-red-700 dark:text-red-400">ÉS</strong> adószakember
            is egyben – a „csak könyvelők" nem fogják megkapni ajánlatkérését. Ha Önnek elég a könyvelő véleménye,
            ne pipálja be az „Adószakemberek" opciót.
          </div>
        )}
        {form.categories.length > 0 && (
          <div className="space-y-2 pt-2">
            <Label className="text-base font-semibold">Milyen részletes legyen az ajánlatkérés? *</Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { id: 'quick', label: 'Gyors ajánlatkérés', time: 'kb. 3 perc', desc: 'Csak az ajánlathoz szükséges kérdések. A szolgáltatók ebből is tudnak árajánlatot adni.' },
                { id: 'full', label: 'Részletes ajánlatkérés', time: 'kb. 6 perc', desc: 'Néhány további kérdés: pontosabb ajánlatokat kap, kevesebb visszakérdezéssel, így hamarabb megtalálja a megfelelő szakembert.' },
              ].map((m) => (
                <div
                  key={m.id}
                  className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${form.formMode === m.id ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}
                  onClick={() => update('formMode', m.id)}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-medium">{m.label}</span>
                    <span className="text-xs text-muted-foreground">{m.time}</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{m.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  function renderCoopFeeBlock(branch: string, showHeader: boolean) {
    const coopOpts = coopOptionsFor(branch);
    const feeOpts = feeOptionsFor(branch);
    const noRecurring = coopIsOneTime(branch);
    return (
      <div key={branch} className={showHeader ? 'rounded-lg border p-4 space-y-4' : 'space-y-6'}>
        {showHeader && (
          <div className="text-sm font-semibold text-primary">{CATEGORY_MAP[branch]}</div>
        )}
        <div>
          <Label className="text-base font-semibold">Együttműködés jellege</Label>
          <RadioGroup value={form.coopByBranch?.[branch] ?? ''} onValueChange={(v: string) => setBranchCoop(branch, v)} className="mt-2 space-y-2">
            {coopOpts.map((ct: any) => (
              <div key={ct.value} className="flex items-center space-x-2">
                <RadioGroupItem value={ct.value} id={`coop-${branch}-${ct.value}`} />
                <Label htmlFor={`coop-${branch}-${ct.value}`}>{ct.label}</Label>
              </div>
            ))}
          </RadioGroup>
        </div>
        <div>
          <Label className="text-base font-semibold">{branch === 'LAWYER' ? 'Milyen díjazásra nyitott? (kötelező)' : branch === 'AUDITOR' ? 'Kért díjtípus (nem kötelező)' : 'Kért díjtípus (kötelező)'}</Label>
          {branch === 'LAWYER' && <p className="text-xs text-muted-foreground mt-0.5">Ez csak az Ön kívánsága; az ügyvéd az ajánlatában a saját díjformáját adja meg.</p>}
          <RadioGroup value={form.feeByBranch?.[branch] ?? ''} onValueChange={(v: string) => setBranchFee(branch, v)} className="mt-2 space-y-2">
            {feeOpts.map((ft: any) => {
              const ftDisabled = noRecurring && (ft.value === 'MONTHLY' || ft.value === 'YEARLY');
              return (
                <div key={ft.value} className={`flex items-center space-x-2${ftDisabled ? ' opacity-40' : ''}`}>
                  <RadioGroupItem value={ft.value} id={`fee-${branch}-${ft.value}`} disabled={ftDisabled} />
                  <Label htmlFor={`fee-${branch}-${ft.value}`} className={ftDisabled ? 'text-muted-foreground line-through decoration-muted-foreground/60' : ''}>{ft.label}</Label>
                </div>
              );
            })}
          </RadioGroup>
        </div>
      </div>
    );
  }

  function renderCooperationStep() {
    const multi = feeBranches.length > 1;
    return (
      <div className="space-y-6">
        {multi && (
          <div className="rounded-md bg-muted/60 p-3 text-sm text-muted-foreground">
            Több szakterületet jelölt be. Kérjük, területenként adja meg az együttműködés jellegét és a kért díjtípust – ezek eltérhetnek (például folyamatos könyvelés, de egyszeri ügyvédi megbízás).
          </div>
        )}
        {feeBranches.map((b) => renderCoopFeeBlock(b, multi))}
      </div>
    );
  }

  function renderGeoStep() {
    return (
      <div className="space-y-4">
        <div>
          <Label className="text-base font-semibold">Együttműködés formája *</Label>
          <RadioGroup value={form.remoteAccepted} onValueChange={(v: string) => update('remoteAccepted', v)} className="mt-2 space-y-2">
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="online" id="remote-online" />
              <Label htmlFor="remote-online">Online</Label>
            </div>
            {!forceOnline && (
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="in_person" id="remote-inperson" />
                <Label htmlFor="remote-inperson">Személyes</Label>
              </div>
            )}
          </RadioGroup>
          {forceOnline && (
            <p className="mt-2 text-xs text-muted-foreground">
              {onlineOnly
                ? 'Az Ön megyéjében a személyes együttműködés még nem indult el, ezért most online együttműködéssel kérhet ajánlatot.'
                : 'A választott szakterületek egyikén az Ön megyéjében a személyes együttműködés még nem indult el, ezért most online együttműködéssel kérhet ajánlatot.'}
            </p>
          )}
        </div>

        {form.remoteAccepted === 'online' ? (
          <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
            Online együttműködést választott, ezért a földrajzi (területi) szűrés nem szükséges – országos keresést indítunk.
          </p>
        ) : form.remoteAccepted === 'in_person' ? (
        <>
          <div className="space-y-1">
            <Label>Az Ön települése (innen számoljuk a távolságot) *</Label>
            <CityAutocomplete
              value={form.officeLocation}
              onChange={(v) => update('officeLocation', v)}
              placeholder="pl. Ajka – kezdje gépelni, majd válasszon"
              showInvalid
            />
          </div>
          <div>
            <Label className="text-base font-semibold">Legfeljebb milyen messze lehet a szolgáltató? *</Label>
            <RadioGroup value={String(form.maxDistanceKm ?? '')} onValueChange={(v: string) => update('maxDistanceKm', v)} className="mt-2 grid grid-cols-2 sm:grid-cols-5 gap-2">
              {[['10', '10 km'], ['20', '20 km'], ['30', '30 km'], ['50', '50 km'], ['ANY', 'Nem számít']].map(([v, l]) => (
                <div key={v} className="flex items-center space-x-2">
                  <RadioGroupItem value={v} id={`maxkm-${v}`} />
                  <Label htmlFor={`maxkm-${v}`}>{l}</Label>
                </div>
              ))}
            </RadioGroup>
            <p className="text-xs text-muted-foreground mt-2">
              Légvonalban, a települések középpontja között számolva. Csak azok a szolgáltatók kapják meg a kérését, akiknek a székhelye ezen
              belül van, és akik ilyen távolságra vállalnak személyes munkát.
            </p>
          </div>
        </>
        ) : null}
        <MatchPreviewBox
          categories={form.categories}
          remoteAccepted={form.remoteAccepted}
          geoScope={form.geoScope}
          geoCounties={form.geoCounties}
          geoCities={form.geoCities}
          maxDistanceKm={String(form.maxDistanceKm ?? '')}
          officeLocation={form.officeLocation}
        />
      </div>
    );
  }

  function renderBusinessStep() {
    const isIndividual = form.companyForm === 'Magánszemély';
    return (
      <div className="space-y-4">
        <Label className="text-base font-semibold">Vállalkozás / ügyfél alapadatai</Label>
        <div>
          <Label>Vállalkozási forma / jogi státusz *</Label>
          <Select value={form.companyForm} onValueChange={(v: string) => update('companyForm', v)}>
            <SelectTrigger><SelectValue placeholder="Válasszon..." /></SelectTrigger>
            <SelectContent>
              {COMPANY_FORMS.filter((cf) => cf !== 'Magánszemély' && cf !== 'Adószámos magánszemély').map((cf) => (
                <SelectItem key={cf} value={cf}>{cf}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label>Már működő vagy induló vállalkozás?</Label>
          <RadioGroup value={form.isExisting} onValueChange={(v: string) => update('isExisting', v)} className="mt-2 flex gap-4">
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="existing" id="biz-existing" />
              <Label htmlFor="biz-existing">Működő</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="starting" id="biz-starting" />
              <Label htmlFor="biz-starting">Induló</Label>
            </div>
          </RadioGroup>
        </div>

        {form.isExisting === 'existing' && !isIndividual && renderTaxShare()}

        <div>
          <Label htmlFor="sf-f1">Főtevékenység *</Label>
          <Input id="sf-f1" value={form.mainActivity} onChange={(e: any) => update('mainActivity', e.target.value)} placeholder="pl. Számviteli szolgáltatás" required />
        </div>

        {form.companyForm === 'Egyéni vállalkozó' && (
          <div>
            <Label>Főállás vagy mellékállás? *</Label>
            <RadioGroup value={form.isMainJob} onValueChange={(v: string) => update('isMainJob', v)} className="mt-2 flex gap-4">
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="main" id="job-main" />
                <Label htmlFor="job-main">Főállás</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="side" id="job-side" />
                <Label htmlFor="job-side">Mellékállás</Label>
              </div>
            </RadioGroup>
          </div>
        )}

        {form.isExisting === 'starting' && (form.companyForm?.includes('Kft') || form.companyForm?.includes('Bt')) && (
          <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-3">
            <div className="flex items-start gap-2">
              <Checkbox
                checked={form.wantsLawyerFormation}
                onCheckedChange={(v: any) => update('wantsLawyerFormation', v === true)}
                id="wants-lawyer-formation"
              />
              <Label htmlFor="wants-lawyer-formation" className="font-normal leading-snug cursor-pointer">
                Cégalapításhoz (Kft/Bt) ügyvédi közreműködést is keresek. Erre külön, önálló
                ajánlati listát indítunk ügyvédektől.
              </Label>
            </div>
            {form.wantsLawyerFormation && (
              <div className="space-y-2">
                <Label>Igényleírás – cégalapítás (ügyvéd)</Label>
                <Textarea
                  value={form.lawyerFormationDescription}
                  onChange={(e: any) => update('lawyerFormationDescription', e.target.value)}
                  placeholder="Írja le röviden a cégalapítással kapcsolatos ügyvédi igényét..."
                  rows={3}
                />
                <p className={`text-xs ${(form.lawyerFormationDescription?.trim().length ?? 0) < MIN_DESC ? 'text-amber-600' : 'text-muted-foreground'}`}>
                  {(form.lawyerFormationDescription?.trim().length ?? 0)}/50 karakter (legalább 50)
                </p>
                {clientContactInfoError(form.lawyerFormationDescription) && <p className="text-xs text-destructive">{clientContactInfoError(form.lawyerFormationDescription)}</p>}
              </div>
            )}
          </div>
        )}

        <div>
          <Label>Székhely / lakóhely (település) *</Label>
          <CityAutocomplete
            value={form.officeLocation}
            onChange={(v) => update('officeLocation', v)}
            placeholder="pl. Budapest – kezdje gépelni, majd válasszon"
            showInvalid
          />
          <p className="text-xs text-muted-foreground mt-1">
            Elég a település neve; válasszon a listából.{wantsDistance ? ' Távolság alapú keresésnél ez a viszonyítási pont.' : ''}
          </p>
        </div>

        <div>
          <Label htmlFor="sf-f2">Mikortól kéri a szolgáltatást?</Label>
          <Input id="sf-f2" value={form.neededFrom} onChange={(e: any) => update('neededFrom', e.target.value)} placeholder="pl. azonnal / jövő hónaptól" />
        </div>

        {(hasAccountant || hasTax) && (
          <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-4">
            <Label className="text-base font-semibold">Nyilvántartások állapota</Label>
            {hasAccountant && (
              <>
                {cr('bookkeepingState', 'Az eddigi könyvelés állapota', BOOKKEEPING_STATE, true)}
                <div>
                  <Label>Visszamenőleges könyvelés szükséges? *</Label>
                  <RadioGroup value={form.retroactive} onValueChange={(v: string) => update('retroactive', v)} className="mt-2 flex gap-4">
                    <div className="flex items-center space-x-2"><RadioGroupItem value="yes" id="retro-yes" /><Label htmlFor="retro-yes">Igen</Label></div>
                    <div className="flex items-center space-x-2"><RadioGroupItem value="no" id="retro-no" /><Label htmlFor="retro-no">Nem</Label></div>
                  </RadioGroup>
                </div>
                {form.retroactive === 'yes' && (
                  <div>
                    <Label htmlFor="sf-f3">Ha visszamenőleges, mikortól? *</Label>
                    <Input id="sf-f3" value={form.retroactiveFrom} onChange={(e: any) => update('retroactiveFrom', e.target.value)} placeholder="pl. 2025. január" />
                  </div>
                )}
              </>
            )}
            <div>
              <Label>NAV eljárás van folyamatban?</Label>
              {navForced && (
                <p className="text-xs text-muted-foreground mt-1">
                  A választott együttműködés (NAV ellenőrzés és képviselet) miatt ez automatikusan „Igen”.
                </p>
              )}
              <RadioGroup value={form.navProcedure} onValueChange={(v: string) => update('navProcedure', v)} className="mt-2 flex gap-4">
                <div className="flex items-center space-x-2"><RadioGroupItem value="yes" id="nav-yes" /><Label htmlFor="nav-yes">Igen</Label></div>
                <div className="flex items-center space-x-2"><RadioGroupItem value="no" id="nav-no" disabled={navForced} /><Label htmlFor="nav-no" className={navForced ? 'text-muted-foreground' : ''}>Nem</Label></div>
              </RadioGroup>
            </div>
            {form.navProcedure === 'yes' && (
              <>
                <div>
                  <Label>Milyen típusú NAV eljárás?</Label>
                  <RadioGroup value={form.navProcedureType} onValueChange={(v: string) => update('navProcedureType', v)} className="mt-2 space-y-2">
                    <div className="flex items-center space-x-2"><RadioGroupItem value="SUPPORT" id="nav-support" /><Label htmlFor="nav-support">Támogató eljárás</Label></div>
                    <div className="flex items-center space-x-2"><RadioGroupItem value="COMPLIANCE" id="nav-compliance" /><Label htmlFor="nav-compliance">Jogkövetési vizsgálat</Label></div>
                    <div className="flex items-center space-x-2"><RadioGroupItem value="AUDIT" id="nav-audit" /><Label htmlFor="nav-audit">Adóellenőrzés</Label></div>
                    <div className="flex items-center space-x-2"><RadioGroupItem value="ENFORCEMENT" id="nav-enforcement" /><Label htmlFor="nav-enforcement">Végrehajtási eljárás</Label></div>
                    {NAV_STAGE_EXTRA.map((o) => (
                      <div key={o.value} className="flex items-center space-x-2"><RadioGroupItem value={o.value} id="nav-{o.value}" /><Label htmlFor="nav-{o.value}">{o.label}</Label></div>
                    ))}
                  </RadioGroup>
                </div>
                <div>
                  <Label>NAV eljárás rövid leírása *</Label>
                  <Textarea
                    value={form.navProcedureDesc}
                    onChange={(e: any) => update('navProcedureDesc', e.target.value)}
                    placeholder="Írja le, mire vonatkozik az eljárás, melyik adónem / időszak érintett..."
                    rows={3}
                  />
                  <p className={`text-xs ${(form.navProcedureDesc?.trim().length ?? 0) < MIN_DESC ? 'text-amber-600' : 'text-muted-foreground'}`}>
                    {(form.navProcedureDesc?.trim().length ?? 0)}/50 karakter (legalább 50)
                  </p>
                  {clientContactInfoError(form.navProcedureDesc) && <p className="text-xs text-destructive">{clientContactInfoError(form.navProcedureDesc)}</p>}
                </div>
                {renderNavExtras('nav')}
              </>
            )}
          </div>
        )}
      </div>
    );
  }

  function renderFinancialStep() {
    const isIndividual = form.companyForm === 'Magánszemély';

    const taxTypesBlock = hasTax ? (
      <div>
        <Label className="text-base font-semibold">Érintett adónemek * (több is választható)</Label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
          {TAX_TYPES.map((t) => (
            <div key={t.value} className="flex items-center space-x-2">
              <Checkbox checked={form.taxTypes.includes(t.value)} onCheckedChange={() => toggleArray('taxTypes', t.value)} id={`tax-${t.value}`} />
              <Label htmlFor={`tax-${t.value}`} className="font-normal cursor-pointer">{t.label}</Label>
            </div>
          ))}
        </div>
      </div>
    ) : null;

    const caseValueBlock = (
      <div>
        <Label>Ügyérték (opcionális)</Label>
        <p className="text-xs text-muted-foreground mt-1 mb-2">
          Az ügy tárgyának hozzávetőleges értéke – pl. magánszemélynél a szóban forgó bevétel nagysága,
          egy ingatlan értéke, vagy a vitatott / ügylet összege. Az összeg mellett válassza ki a mértékegységet is.
        </p>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            min="0"
            value={form.caseValue}
            onChange={(e: any) => update('caseValue', e.target.value)}
            placeholder="pl. 15"
            className="max-w-[180px]"
          />
          <Select value={form.caseValueUnit} onValueChange={(v: string) => update('caseValueUnit', v)}>
            <SelectTrigger className="max-w-[150px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Ft">Ft</SelectItem>
              <SelectItem value="ezer Ft">ezer Ft</SelectItem>
              <SelectItem value="millió Ft">millió Ft</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    );

    // Magánszemély: vállalkozás-orientált mezők elrejtése, helyette ügyérték.
    if (isIndividual) {
      return (
        <div className="space-y-4">
          <Label className="text-base font-semibold">Pénzügyi adatok</Label>
          <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
            Magánszemélyként a vállalkozási pénzügyi adatokat (árbevétel, mérlegfőösszeg, kapcsolt vállalkozások) nem kérjük.
          </p>
          {caseValueBlock}
          {taxTypesBlock}
        </div>
      );
    }

    // Könyvvizsgáló ág: sávos árbevétel/mérleg + kötelező számviteli rend + eseti szolgáltatások.
    if (onlyAuditor) {
      return (
        <div className="space-y-4">
          <Label className="text-base font-semibold">Pénzügyi adatok</Label>
          <div>
            <Label>Éves árbevétel sávja *</Label>
            <Select value={form.revenue} onValueChange={(v: string) => update('revenue', v)}>
              <SelectTrigger><SelectValue placeholder="Válasszon..." /></SelectTrigger>
              <SelectContent>
                {AUDITOR_REVENUE_BANDS.map((b) => (<SelectItem key={b} value={b}>{b}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Mérlegfőösszeg sávja *</Label>
            <Select value={form.balanceSheetTotal} onValueChange={(v: string) => update('balanceSheetTotal', v)}>
              <SelectTrigger><SelectValue placeholder="Válasszon..." /></SelectTrigger>
              <SelectContent>
                {AUDITOR_BALANCE_BANDS.map((b) => (<SelectItem key={b} value={b}>{b}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="sf-f4">Alkalmazottak száma *</Label>
            <Input id="sf-f4" type="number" value={form.employeeCount} onChange={(e: any) => update('employeeCount', e.target.value)} placeholder="0" />
          </div>
          <div>
            <Label>Számviteli rend *</Label>
            <RadioGroup value={form.accountingStandard} onValueChange={(v: string) => update('accountingStandard', v)} className="mt-2 flex flex-wrap gap-4">
              {ACCOUNTING_STANDARDS.map((s) => (
                <div key={s.value} className="flex items-center space-x-2"><RadioGroupItem value={s.value} id={`std-${s.value}`} /><Label htmlFor={`std-${s.value}`}>{s.label}</Label></div>
              ))}
            </RadioGroup>
          </div>
          <div>
            <Label>Adózási forma</Label>
            <Select value={det('taxFormCode') ?? ''} onValueChange={(v: string) => setDet('taxFormCode', v)}>
              <SelectTrigger><SelectValue placeholder="Válasszon..." /></SelectTrigger>
              <SelectContent>
                {TAX_FORMS_COMPANY.map((tf) => (<SelectItem key={tf.value} value={tf.value}>{tf.label}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>ÁFA: alany vagy mentes?</Label>
            <RadioGroup value={form.isVatPayer} onValueChange={(v: string) => update('isVatPayer', v)} className="mt-2 flex gap-4">
              <div className="flex items-center space-x-2"><RadioGroupItem value="yes" id="avat-yes" /><Label htmlFor="avat-yes">ÁFA-alany</Label></div>
              <div className="flex items-center space-x-2"><RadioGroupItem value="no" id="avat-no" /><Label htmlFor="avat-no">ÁFA-mentes</Label></div>
            </RadioGroup>
          </div>
          <div>
            <Label>A cég jogszabály alapján könyvvizsgálatra kötelezett?</Label>
            <RadioGroup value={form.auditRequired} onValueChange={(v: string) => update('auditRequired', v)} className="mt-2 flex flex-wrap gap-4">
              <div className="flex items-center space-x-2"><RadioGroupItem value="yes" id="aaud-yes" /><Label htmlFor="aaud-yes">Igen</Label></div>
              <div className="flex items-center space-x-2"><RadioGroupItem value="no" id="aaud-no" /><Label htmlFor="aaud-no">Nem</Label></div>
              <div className="flex items-center space-x-2"><RadioGroupItem value="unknown" id="aaud-unk" /><Label htmlFor="aaud-unk">Nem tudom</Label></div>
            </RadioGroup>
          </div>
          {coopIsOneTime('AUDITOR') && (
            <div>
              <Label className="text-base font-semibold">Eseti szolgáltatások * (több is választható)</Label>
              <div className="grid grid-cols-1 gap-2 mt-2">
                {AUDIT_SERVICES.map((s) => (
                  <div key={s} className="flex items-center space-x-2">
                    <Checkbox checked={form.auditServices.includes(s)} onCheckedChange={() => toggleArray('auditServices', s)} id={`audsvc-${s}`} />
                    <Label htmlFor={`audsvc-${s}`} className="font-normal cursor-pointer">{s}</Label>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      );
    }

    // Könyvelő / adószakértő (és vegyes) ág: standard pénzügyi mezők.
    return (
      <div className="space-y-4">
        <Label className="text-base font-semibold">Pénzügyi adatok</Label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="sf-f5">Árbevétel (vagy tervezett)</Label>
            <Input id="sf-f5" value={form.revenue} onChange={(e: any) => update('revenue', e.target.value)} placeholder="pl. 50 M Ft" />
          </div>
          <div>
            <Label htmlFor="sf-f6">Mérlegfőösszeg</Label>
            <Input id="sf-f6" value={form.balanceSheetTotal} onChange={(e: any) => update('balanceSheetTotal', e.target.value)} placeholder="pl. 30 M Ft" />
          </div>
          <div>
            <Label htmlFor="sf-f7">Alkalmazottak száma</Label>
            <Input id="sf-f7" type="number" value={form.employeeCount} onChange={(e: any) => update('employeeCount', e.target.value)} placeholder="0" />
          </div>
        </div>
        <div>
          <Label>Számviteli rend</Label>
          <RadioGroup value={form.accountingStandard} onValueChange={(v: string) => update('accountingStandard', v)} className="mt-2 flex flex-wrap gap-4">
            {ACCOUNTING_STANDARDS.map((s) => (
              <div key={s.value} className="flex items-center space-x-2"><RadioGroupItem value={s.value} id={`std-${s.value}`} /><Label htmlFor={`std-${s.value}`}>{s.label}</Label></div>
            ))}
          </RadioGroup>
        </div>
        {taxTypesBlock}
        <div>
          <Label>Adózási forma{hasAccountant && form.companyForm !== 'Magánszemély' ? ' *' : ''}</Label>
          <Select value={det('taxFormCode') ?? ''} onValueChange={(v: string) => setDet('taxFormCode', v)}>
            <SelectTrigger><SelectValue placeholder="Válasszon..." /></SelectTrigger>
            <SelectContent>
              {(form.companyForm === 'Egyéni vállalkozó' ? TAX_FORMS_SOLE : TAX_FORMS_COMPANY).map((tf) => (
                <SelectItem key={tf.value} value={tf.value}>{tf.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>ÁFA: alany vagy mentes?{hasAccountant && form.companyForm !== 'Magánszemély' ? ' *' : ''}</Label>
          <RadioGroup value={form.isVatPayer} onValueChange={(v: string) => update('isVatPayer', v)} className="mt-2 flex gap-4">
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="yes" id="vat-yes" />
              <Label htmlFor="vat-yes">ÁFA-alany</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="no" id="vat-no" />
              <Label htmlFor="vat-no">ÁFA-mentes</Label>
            </div>
          </RadioGroup>
        </div>
        {form.isVatPayer === 'yes' && (
          <div>
            <Label>ÁFA típusa</Label>
            <RadioGroup value={form.vatType} onValueChange={(v: string) => update('vatType', v)} className="mt-2 flex flex-wrap gap-4">
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="altalanos" id="vat-altalanos" />
                <Label htmlFor="vat-altalanos">Általános szabály szerinti</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="kulonbozeti" id="vat-kulonbozeti" />
                <Label htmlFor="vat-kulonbozeti">Különbözeti</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="penzforgalmi" id="vat-penzforgalmi" />
                <Label htmlFor="vat-penzforgalmi">Pénzforgalmi</Label>
              </div>
            </RadioGroup>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            {hasAccountant && cr('fxTransactions', 'Devizás tranzakciók?', FX_TRANSACTIONS, true)}
          </div>
          <div>
            <Label>Cégautó</Label>
            <RadioGroup value={form.hasCar} onValueChange={(v: string) => update('hasCar', v)} className="mt-2 flex gap-4">
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="yes" id="car-yes" />
                <Label htmlFor="car-yes">Igen</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="no" id="car-no" />
                <Label htmlFor="car-no">Nem</Label>
              </div>
            </RadioGroup>
          </div>
        </div>
        <div>
          <Label>A cég jogszabály alapján könyvvizsgálatra kötelezett?</Label>
          <RadioGroup value={form.auditRequired} onValueChange={(v: string) => update('auditRequired', v)} className="mt-2 flex flex-wrap gap-4">
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="yes" id="audit-yes" />
              <Label htmlFor="audit-yes">Igen</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="no" id="audit-no" />
              <Label htmlFor="audit-no">Nem</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="unknown" id="audit-unk" />
              <Label htmlFor="audit-unk">Nem tudom</Label>
            </div>
          </RadioGroup>
        </div>
      </div>
    );
  }

  function renderInternationalStep() {
    return (
      <div className="space-y-4">
        <Label className="text-base font-semibold">Nemzetközi tevékenység</Label>
        {[
          { field: 'euSales', label: 'EU-s értékesítés' },
          { field: 'euPurchases', label: 'EU-s beszerzés' },
          { field: 'nonEuSales', label: 'EU-n kívüli értékesítés' },
          { field: 'nonEuPurchases', label: 'EU-n kívüli beszerzés' },
        ].map((item) => (
          <div key={item.field}>
            <Label>{item.label}</Label>
            <RadioGroup value={form[item.field] ?? ''} onValueChange={(v: string) => update(item.field, v)} className="mt-1 flex gap-4">
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="yes" id={`${item.field}-yes`} />
                <Label htmlFor={`${item.field}-yes`}>Igen</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="no" id={`${item.field}-no`} />
                <Label htmlFor={`${item.field}-no`}>Nem</Label>
              </div>
            </RadioGroup>
          </div>
        ))}
      </div>
    );
  }

  function renderDescriptionStep() {
    return (
      <div className="space-y-6">
        <PrivacyNote />
        {(hasAccountant || hasTax) && (
          <div className="space-y-2">
            <Label className="text-base font-semibold">
              {hasAccountant && hasTax
                ? 'Igényleírás – könyvelés és adótanácsadás'
                : hasAccountant
                ? 'Igényleírás – könyvelés'
                : 'Igényleírás – adótanácsadás'}
            </Label>
            <Textarea
              value={form.descAccountingTax}
              onChange={(e: any) => update('descAccountingTax', e.target.value)}
              placeholder="Írja le részletesen, milyen szolgáltatásra van szüksége..."
              rows={4}
            />
            {descATRequired ? (
              <p className={`text-xs ${(form.descAccountingTax?.trim().length ?? 0) < MIN_DESC ? 'text-amber-600' : 'text-muted-foreground'}`}>
                {(form.descAccountingTax?.trim().length ?? 0)}/50 karakter (legalább 50)
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">Nem kötelező: a könyvelési díjat a megadott munkamennyiség alapján is meg tudják ajánlani.</p>
            )}
            {clientContactInfoError(form.descAccountingTax) && <p className="text-xs text-destructive">{clientContactInfoError(form.descAccountingTax)}</p>}
          </div>
        )}
        {hasAuditor && (
          <div className="space-y-2">
            <Label className="text-base font-semibold">Igényleírás – könyvvizsgálat</Label>
            <Textarea
              value={form.descAuditor}
              onChange={(e: any) => update('descAuditor', e.target.value)}
              placeholder="Írja le részletesen a könyvvizsgálati igényét..."
              rows={4}
            />
            <p className={`text-xs ${(form.descAuditor?.trim().length ?? 0) < MIN_DESC ? 'text-amber-600' : 'text-muted-foreground'}`}>
              {(form.descAuditor?.trim().length ?? 0)}/50 karakter (legalább 50)
            </p>
            {clientContactInfoError(form.descAuditor) && <p className="text-xs text-destructive">{clientContactInfoError(form.descAuditor)}</p>}
          </div>
        )}
        {hasLawyer && (
          <div className="space-y-2">
            <Label className="text-base font-semibold">Igényleírás – ügyvéd</Label>
            <Textarea
              value={form.lawyerDescription}
              onChange={(e: any) => update('lawyerDescription', e.target.value)}
              placeholder="Írja le részletesen a jogi igényét..."
              rows={4}
            />
            <p className={`text-xs ${(form.lawyerDescription?.trim().length ?? 0) < MIN_DESC ? 'text-amber-600' : 'text-muted-foreground'}`}>
              {(form.lawyerDescription?.trim().length ?? 0)}/50 karakter (legalább 50)
            </p>
            {clientContactInfoError(form.lawyerDescription) && <p className="text-xs text-destructive">{clientContactInfoError(form.lawyerDescription)}</p>}
          </div>
        )}
      </div>
    );
  }

  function renderDeadlineStep() {
    const selectedDate = form.deadline ? new Date(form.deadline) : undefined;
    const reportDate = form.reportDeadline ? new Date(form.reportDeadline) : undefined;
    // "A szolgáltatás teljesítésének céldátuma" csak ott releváns, ahol eseti (ONE_TIME) jellegű,
    // konkrét eredménytermékre (szakvélemény/jelentés/dokumentáció) irányuló megbízás van:
    // könyvvizsgáló eseti tanúsítás, eseti adószakértői szakvélemény, eseti ügyvédi szakvélemény/okirat.
    // Nem jelenik meg a folyamatos (havi rendszeres) együttműködésnél, az éves kötelező
    // könyvvizsgálatnál, sem a könyvelő ágon.
    const showTargetDate =
      (hasAuditor && coopIsOneTime('AUDITOR')) ||
      (hasTax && coopIsOneTime('TAX_ADVISOR')) ||
      (hasLawyer && coopIsOneTime('LAWYER'));
    return (
      <div className="space-y-4">
        <MatchPreviewBox
          categories={form.categories}
          remoteAccepted={form.remoteAccepted}
          geoScope={form.geoScope}
          geoCounties={form.geoCounties}
          geoCities={form.geoCities}
          maxDistanceKm={String(form.maxDistanceKm ?? '')}
          officeLocation={form.officeLocation} showOk
        />
        <Label className="text-base font-semibold">Ajánlattételi határidő</Label>
        <p className="text-sm text-muted-foreground">
          Meddig várja az ajánlatokat? Legalább 3 munkanapot javaslunk, hogy a szolgáltatóknak legyen idejük átgondolt ajánlatot adni; legfeljebb 14 nap választható.
        </p>
        {urgentAllowed && (
          <div className="rounded-lg border border-border p-3 space-y-2">
            <div className="flex items-start gap-2">
              <Checkbox
                id="urgent"
                checked={form.urgent}
                onCheckedChange={(v: any) => {
                  const on = v === true;
                  setForm((prev: FormData) => {
                    const r = deadlineRange(on);
                    const keep = prev.deadline && todayBudapest(new Date(prev.deadline)) >= r.min && todayBudapest(new Date(prev.deadline)) <= r.max;
                    return { ...prev, urgent: on, deadline: keep ? prev.deadline : '' };
                  });
                }}
              />
              <Label htmlFor="urgent" className="font-normal leading-snug cursor-pointer">
                Sürgős: már 1 munkanap múlva is lezárulhat az ajánlattétel.
              </Label>
            </div>
            {form.urgent && (
              <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded p-2">
                Rövid határidő esetén kevesebb ajánlat érkezhet, és előfordulhat, hogy egy sem. A szolgáltatók látják, hogy a kérés sürgős.
              </p>
            )}
          </div>
        )}
        <Popover open={deadlineOpen} onOpenChange={setDeadlineOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" className="w-full justify-start text-left">
              <CalendarIcon className="mr-2 h-4 w-4" />
              {selectedDate ? format(selectedDate, 'yyyy. MMMM d.', { locale: hu }) : 'Válasszon dátumot'}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              locale={hu}
              weekStartsOn={1}
              selected={selectedDate}
              onSelect={(d: Date | undefined) => { update('deadline', d?.toISOString() ?? ''); setDeadlineOpen(false); }}
              disabled={(date: Date) => !deadlineInRange(date.toISOString())}
              defaultMonth={selectedDate ?? new Date(dlRange.suggested.getTime() + 12 * 3600e3)}
            />
          </PopoverContent>
        </Popover>
        <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
          Az ajánlattételi határidő minden esetben 16:00-kor zárul.
        </p>

        {showTargetDate && (
          <div className="space-y-2 pt-2">
            <Label className="text-base font-semibold">A szolgáltatás teljesítésének céldátuma (opcionális)</Label>
            <p className="text-sm text-muted-foreground">Mikorra kéri a feladat elvégzését?</p>
            <Popover open={reportOpen} onOpenChange={setReportOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-start text-left">
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {reportDate ? format(reportDate, 'yyyy. MMMM d.', { locale: hu }) : 'Válasszon dátumot'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  locale={hu}
                  weekStartsOn={1}
                  selected={reportDate}
                  onSelect={(d: Date | undefined) => { update('reportDeadline', d?.toISOString() ?? ''); setReportOpen(false); }}
                  disabled={(date: Date) => date < new Date()}
                />
              </PopoverContent>
            </Popover>
          </div>
        )}
      </div>
    );
  }

  function renderRegistrationStep() {
    if (authMode === 'login') {
      return (
        <div className="space-y-4">
          <Label className="text-base font-semibold">Bejelentkezés</Label>
          <p className="text-sm text-muted-foreground">Lépjen be meglévő fiókjába az igény beküldéséhez.</p>
          <div>
            <Label htmlFor="sf-f8">E-mail-cím *</Label>
            <Input id="sf-f8" type="email" value={loginEmail} onChange={(e: any) => setLoginEmail(e.target.value)} placeholder="pelda@email.hu" required />
          </div>
          <div>
            <Label>Jelszó *</Label>
            <PasswordInput id="login-password" value={loginPassword} onChange={setLoginPassword} placeholder="••••••••" autoComplete="current-password" withIcon={false} />
            <div className="mt-1 text-right">
              <Link
                href="/elfelejtett-jelszo"
                className="text-sm text-primary hover:underline underline-offset-4"
              >
                Elfelejtette a jelszavát?
              </Link>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAuthMode('register')}
            className="text-sm text-muted-foreground hover:text-primary underline underline-offset-4"
          >
            Még nincs fiókja? Regisztráljon
          </button>
        </div>
      );
    }
    return (
      <div className="space-y-4">
        <Label className="text-base font-semibold">Regisztráció</Label>
        <p className="text-sm text-muted-foreground">
          Csak a nevére és az e-mail-címére van szükség, jelszó nem kell. Egy megerősítő levelet küldünk; a benne lévő linkre
          kattintva a kérése kimegy a szolgáltatóknak, és Ön be is lép a vezérlőpultjára. A regisztrációval elfogadja az{' '}
          <a href="/aszf" target="_blank" rel="noopener noreferrer" className="text-primary underline">ÁSZF</a>-et; adatait az{' '}
          <a href="/adatvedelem" target="_blank" rel="noopener noreferrer" className="text-primary underline">adatvédelmi tájékoztató</a> szerint kezeljük.
        </p>
        <div>
          <Label htmlFor="sf-f9">Név *</Label>
          <Input id="sf-f9" value={form.name} onChange={(e: any) => update('name', e.target.value)} placeholder="Teljes neve" required />
        </div>
        <div>
          <Label htmlFor="sf-f10">E-mail-cím *</Label>
          <Input id="sf-f10" type="email" value={form.email} onChange={(e: any) => update('email', e.target.value)} placeholder="pelda@email.hu" required />
        </div>
        <div>
          <Label htmlFor="sf-f11">Telefonszám (opcionális)</Label>
          <Input id="sf-f11" value={form.phone} onChange={(e: any) => update('phone', e.target.value)} placeholder="+36 30 123 4567" />
        </div>
        <button
          type="button"
          onClick={() => setAuthMode('login')}
          className="text-sm text-muted-foreground hover:text-primary underline underline-offset-4"
        >
          Már van fiókja? Belépek és beküldöm
        </button>
      </div>
    );
  }

  function renderLawyerClientType() {
    return (
      <div className="space-y-4">
        <Label className="text-base font-semibold">Ki keresi az ügyvédet?</Label>
        <RadioGroup value={form.clientType} onValueChange={(v: string) => { update('clientType', v); update('categories', ['LAWYER']); }} className="space-y-3">
          {LAWYER_CLIENT_TYPES.map((ct) => (
            <div key={ct.value} className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${form.clientType === ct.value ? 'border-primary bg-primary/5' : 'border-border'}`}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value={ct.value} id={`ct-${ct.value}`} />
                <Label htmlFor={`ct-${ct.value}`} className="font-medium cursor-pointer">{ct.label}</Label>
              </div>
            </div>
          ))}
        </RadioGroup>
      </div>
    );
  }

  function renderLegalAreaStep() {
    const area = lawyerArea(form.legalArea);
    const subs = area?.subs ?? [];
    const questions = lawyerQuestionsFor(form.legalSubAreas ?? []).filter((q) => q.required || form.formMode !== 'quick');
    const chooseArea = (v: string) => {
      setForm((prev: FormData) => {
        // Területváltáskor az alterületek és az alterület-kérdések válaszai törlődnek.
        const details = Object.fromEntries(Object.entries(prev.details ?? {}).filter(([k]) => !k.startsWith('lq_')));
        return { ...prev, legalArea: v, legalSubAreas: [], legalSubArea: '', details };
      });
    };
    return (
      <div className="space-y-5">
        <Label className="text-base font-semibold">Milyen jogi ügyben keres ügyvédet?</Label>
        <div>
          <Label>Terület *</Label>
          <Select value={form.legalArea} onValueChange={chooseArea}>
            <SelectTrigger><SelectValue placeholder="Válasszon..." /></SelectTrigger>
            <SelectContent>
              {LAWYER_AREA_OPTIONS.map((a) => (
                <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {area && <p className="text-xs text-muted-foreground mt-1">{area.desc}</p>}
        </div>
        {subs.length > 0 && (
          <div>
            <Label>Milyen ügyről van szó? * <span className="font-normal text-muted-foreground">(több is választható)</span></Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
              {subs.map((sub) => (
                <div key={sub.key} className="flex items-center space-x-2">
                  <Checkbox checked={form.legalSubAreas.includes(sub.key)} onCheckedChange={() => toggleArray('legalSubAreas', sub.key)} id={`sub-${sub.key}`} />
                  <Label htmlFor={`sub-${sub.key}`} className="font-normal cursor-pointer">{sub.label}</Label>
                </div>
              ))}
            </div>
          </div>
        )}
        {form.legalArea === 'OTHER' && (
          <p className="text-sm text-muted-foreground">A következő lépésekben röviden leírhatja, miben kér segítséget.</p>
        )}
        {questions.length > 0 && (
          <div className="space-y-4 rounded-lg border p-4">
            <p className="text-sm font-semibold">Néhány kérdés az ügyről</p>
            {questions.map((q) => {
              const opts = q.opts.map(([value, label]) => ({ value, label }));
              if (q.type === 'multi') return <div key={q.id}>{mr(q.id, `${q.label} (több is választható)`, opts, q.required)}</div>;
              if (q.type === 'one') return <div key={q.id}>{cr(q.id, q.label, opts, q.required)}</div>;
              return (
                <div key={q.id}>
                  <Label htmlFor={q.id}>{q.label}{q.required ? ' *' : ''}</Label>
                  <Input id={q.id} type={q.type === 'date' ? 'date' : 'text'} value={det(q.id) ?? ''} onChange={(e: any) => setDet(q.id, e.target.value)} className={q.type === 'date' ? 'max-w-[200px]' : ''} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  function renderLawyerDescriptionStep() {
    return (
      <div className="space-y-4">
        <PrivacyNote />
        <Label className="text-base font-semibold">Igényleírás</Label>
        <p className="text-sm text-muted-foreground">Részletesen fejtse ki a jogi helyzetét.</p>
        <Textarea
          value={form.lawyerDescription}
          onChange={(e: any) => update('lawyerDescription', e.target.value)}
          placeholder="Írja le részletesen a jogi helyzetét..."
          rows={6}
        />
        <p className={`text-xs ${(form.lawyerDescription?.trim().length ?? 0) < MIN_DESC ? 'text-amber-600' : 'text-muted-foreground'}`}>
          {(form.lawyerDescription?.trim().length ?? 0)}/50 karakter (legalább 50)
        </p>
        {clientContactInfoError(form.lawyerDescription) && <p className="text-xs text-destructive">{clientContactInfoError(form.lawyerDescription)}</p>}
      </div>
    );
  }

  // ---- Magánszemély ág: az Ön helyzete ----
  function renderIndivBusinessStep() {
    return (
      <div className="space-y-4">
        <Label className="text-base font-semibold">Az Ön helyzete</Label>
        <div>
          <Label htmlFor="sf-f12">Milyen tevékenységhez / ügyhöz kér segítséget? *</Label>
          <Input id="sf-f12" value={form.mainActivity} onChange={(e: any) => update('mainActivity', e.target.value)} placeholder="pl. ingatlan bérbeadás, kriptovaluta adózás, öröklés utáni SZJA" />
          <p className="text-xs text-muted-foreground mt-1">
            Röviden adja meg, milyen ügyben vagy tevékenységgel kapcsolatban keres szakértőt.
          </p>
        </div>
        {(hasAccountant || hasTax) && (
          <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-3">
            <Label className="font-semibold">Adószámos magánszemély Ön? *</Label>
            <RadioGroup
              value={form.taxNumberStatus}
              onValueChange={(v: string) => {
                setForm((prev: FormData) => ({
                  ...prev,
                  taxNumberStatus: v,
                  hasTaxNumber: v === 'yes',
                  companyForm: v === 'yes' ? 'Adószámos magánszemély' : 'Magánszemély',
                }));
              }}
              className="space-y-2"
            >
              <div className="flex items-start space-x-2">
                <RadioGroupItem value="yes" id="tax-status-yes" className="mt-1" />
                <Label htmlFor="tax-status-yes" className="font-normal cursor-pointer">
                  Igen, adószámos magánszemély vagyok (pl. ingatlan-bérbeadás, őstermelő, alkalmi adószámos tevékenység).
                </Label>
              </div>
              <div className="flex items-start space-x-2">
                <RadioGroupItem value="no" id="tax-status-no" className="mt-1" />
                <Label htmlFor="tax-status-no" className="font-normal cursor-pointer">
                  Nem, magánszemélyként, adószám nélkül keresek szakértőt.
                </Label>
              </div>
            </RadioGroup>
          </div>
        )}
        <div>
          <Label>Lakóhely / helyszín (település) *</Label>
          <CityAutocomplete
            value={form.officeLocation}
            onChange={(v) => update('officeLocation', v)}
            placeholder="pl. Budapest – kezdje gépelni, majd válasszon"
            showInvalid
          />
          <p className="text-xs text-muted-foreground mt-1">
            Elég a település neve; válasszon a listából.{wantsDistance ? ' Távolság alapú keresésnél ez a viszonyítási pont.' : ''}
          </p>
        </div>
        <div>
          <Label htmlFor="sf-f13">Mikortól kéri a szolgáltatást?</Label>
          <Input id="sf-f13" value={form.neededFrom} onChange={(e: any) => update('neededFrom', e.target.value)} placeholder="pl. azonnal / jövő hónaptól" />
        </div>
        {form.hasTaxNumber && hasAccountant && (
          <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-4">
            <Label className="text-base font-semibold">Nyilvántartások állapota</Label>
            {cr('bookkeepingState', 'Az eddigi könyvelés állapota', BOOKKEEPING_STATE, true)}
            <div>
              <Label>Visszamenőleges könyvelés szükséges? *</Label>
              <RadioGroup value={form.retroactive} onValueChange={(v: string) => update('retroactive', v)} className="mt-2 flex gap-4">
                <div className="flex items-center space-x-2"><RadioGroupItem value="yes" id="iretro-yes" /><Label htmlFor="iretro-yes">Igen</Label></div>
                <div className="flex items-center space-x-2"><RadioGroupItem value="no" id="iretro-no" /><Label htmlFor="iretro-no">Nem</Label></div>
              </RadioGroup>
            </div>
            {form.retroactive === 'yes' && (
              <div>
                <Label htmlFor="sf-f14">Ha visszamenőleges, mikortól?</Label>
                <Input id="sf-f14" value={form.retroactiveFrom} onChange={(e: any) => update('retroactiveFrom', e.target.value)} placeholder="pl. 2025. január" />
              </div>
            )}
          </div>
        )}
        {(hasAccountant || hasTax) && (
          <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-4">
            <div>
              <Label>NAV eljárás van folyamatban?</Label>
              {navForced && (
                <p className="text-xs text-muted-foreground mt-1">
                  A választott együttműködés (NAV ellenőrzés és képviselet) miatt ez automatikusan „Igen".
                </p>
              )}
              <RadioGroup value={form.navProcedure} onValueChange={(v: string) => update('navProcedure', v)} className="mt-2 flex gap-4">
                <div className="flex items-center space-x-2"><RadioGroupItem value="yes" id="inav-yes" /><Label htmlFor="inav-yes">Igen</Label></div>
                <div className="flex items-center space-x-2"><RadioGroupItem value="no" id="inav-no" disabled={navForced} /><Label htmlFor="inav-no" className={navForced ? 'text-muted-foreground' : ''}>Nem</Label></div>
              </RadioGroup>
            </div>
            {form.navProcedure === 'yes' && (
              <>
                <div>
                  <Label>Milyen típusú NAV eljárás?</Label>
                  <RadioGroup value={form.navProcedureType} onValueChange={(v: string) => update('navProcedureType', v)} className="mt-2 space-y-2">
                    <div className="flex items-center space-x-2"><RadioGroupItem value="SUPPORT" id="inav-support" /><Label htmlFor="inav-support">Támogató eljárás</Label></div>
                    <div className="flex items-center space-x-2"><RadioGroupItem value="COMPLIANCE" id="inav-compliance" /><Label htmlFor="inav-compliance">Jogkövetési vizsgálat</Label></div>
                    <div className="flex items-center space-x-2"><RadioGroupItem value="AUDIT" id="inav-audit" /><Label htmlFor="inav-audit">Adóellenőrzés</Label></div>
                    <div className="flex items-center space-x-2"><RadioGroupItem value="ENFORCEMENT" id="inav-enforcement" /><Label htmlFor="inav-enforcement">Végrehajtási eljárás</Label></div>
                    {NAV_STAGE_EXTRA.map((o) => (
                      <div key={o.value} className="flex items-center space-x-2"><RadioGroupItem value={o.value} id="inav-{o.value}" /><Label htmlFor="inav-{o.value}">{o.label}</Label></div>
                    ))}
                  </RadioGroup>
                </div>
                <div>
                  <Label htmlFor="sf-f15">NAV eljárás rövid leírása *</Label>
                  <Textarea id="sf-f15" value={form.navProcedureDesc} onChange={(e: any) => update('navProcedureDesc', e.target.value)} placeholder="Írja le, mire vonatkozik az eljárás, melyik adónem / időszak érintett..." rows={3} />
                  <p className={`text-xs ${(form.navProcedureDesc?.trim().length ?? 0) < MIN_DESC ? 'text-amber-600' : 'text-muted-foreground'}`}>
                    {(form.navProcedureDesc?.trim().length ?? 0)}/50 karakter (legalább 50)
                  </p>
                  {clientContactInfoError(form.navProcedureDesc) && <p className="text-xs text-destructive">{clientContactInfoError(form.navProcedureDesc)}</p>}
                </div>
                {renderNavExtras('nav')}
              </>
            )}
          </div>
        )}
      </div>
    );
  }

  // ---- Magánszemély ág: ügyérték + adónemek ----
  function renderIndivValueStep() {
    return (
      <div className="space-y-4">
        <Label className="text-base font-semibold">Az ügy tárgyának értéke</Label>
        <div>
          <p className="text-xs text-muted-foreground mb-2">
            Az ügy tárgyának hozzávetőleges értéke – pl. a szóban forgó bevétel nagysága, egy ingatlan értéke,
            vagy a vitatott / ügylet összege. Az összeg mellett válassza ki a mértékegységet is. (Opcionális.)
          </p>
          <div className="flex items-center gap-2">
            <Input type="number" min="0" value={form.caseValue} onChange={(e: any) => update('caseValue', e.target.value)} placeholder="pl. 15" className="max-w-[180px]" />
            <Select value={form.caseValueUnit} onValueChange={(v: string) => update('caseValueUnit', v)}>
              <SelectTrigger className="max-w-[150px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Ft">Ft</SelectItem>
                <SelectItem value="ezer Ft">ezer Ft</SelectItem>
                <SelectItem value="millió Ft">millió Ft</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        {hasTax && (
          <div>
            <Label className="text-base font-semibold">Érintett adónemek * (több is választható)</Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
              {TAX_TYPES_INDIVIDUAL.map((t) => (
                <div key={t.value} className="flex items-center space-x-2">
                  <Checkbox checked={form.taxTypes.includes(t.value)} onCheckedChange={() => toggleArray('taxTypes', t.value)} id={`itax-${t.value}`} />
                  <Label htmlFor={`itax-${t.value}`} className="font-normal cursor-pointer">{t.label}</Label>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }


  // Adószám megosztása: kifejezett választás (Gábor táblája: kötelező), igennél az adószám is kell.
  function renderTaxShare() {
    return (
      <div className="rounded-lg border border-border p-4 space-y-2">
        <Label>Megosztja az adószámát az ajánlattevőkkel? *</Label>
        <p className="text-xs text-muted-foreground">
          Az adószámmal pontosabb ajánlatot kaphat, de belőle a vállalkozás azonosítható, és az ajánlattevők a nyilvános cégadatait is megnézhetik. Ha nem osztja meg, kérése név nélkül jut el hozzájuk.
        </p>
        <RadioGroup
          value={form.shareTaxChoice}
          onValueChange={(v: string) => setForm((prev: FormData) => ({ ...prev, shareTaxChoice: v, shareTaxNumber: v === 'YES' }))}
          className="flex flex-wrap gap-4"
        >
          <div className="flex items-center space-x-2"><RadioGroupItem value="YES" id="share-yes" /><Label htmlFor="share-yes" className="font-normal">Igen, megosztom</Label></div>
          <div className="flex items-center space-x-2"><RadioGroupItem value="NO" id="share-no" /><Label htmlFor="share-no" className="font-normal">Nem osztom meg</Label></div>
        </RadioGroup>
        {form.shareTaxChoice === 'YES' && (
          <Input value={form.taxNumber} onChange={(e: any) => update('taxNumber', e.target.value)} placeholder="12345678-1-42" aria-label="Adószám" />
        )}
      </div>
    );
  }

  // NAV-eljárás kiegészítő kérdései (határidő kötelező, vitatott összeg opcionális).
  function renderNavExtras(prefix: string) {
    return (
      <>
        {cr('navDeadline', 'Van közelgő határidő az eljárásban?', YES_NO_UNKNOWN, true)}
        {det('navDeadline') === 'YES' && (
          <div>
            <Label htmlFor={`${prefix}-navdl`}>A határidő dátuma *</Label>
            <Input id={`${prefix}-navdl`} type="date" value={det('navDeadlineDate') ?? ''} onChange={(e: any) => setDet('navDeadlineDate', e.target.value)} className="max-w-[200px]" />
          </div>
        )}
        {cr('disputedAmount', hasTax ? 'Vitatott összeg / adókülönbözet' : 'Vitatott összeg / adókülönbözet (opcionális)', DISPUTED_AMOUNT, hasTax)}
      </>
    );
  }

  // ---- Könyvelés: a munka mennyisége (folyamatos megbízásnál) ----
  function renderAcctWorkStep() {
    return (
      <div className="space-y-5">
        <Label className="text-base font-semibold">A könyvelési munka mennyisége</Label>
        <p className="text-sm text-muted-foreground">A könyvelési díj elsősorban ezektől függ. Ha valamit nem tud pontosan, válassza a „Nem tudom” lehetőséget.</p>
        {cr('outInvoices', 'Kimenő számlák száma havonta', INVOICE_BANDS, true)}
        {cr('inInvoices', 'Bejövő számlák és egyéb bizonylatok havonta', INVOICE_BANDS, true)}
        {cr('bankItems', 'Banki tételek havonta (összesen)', BANK_BANDS, true)}
        {cr('payroll', 'Bérszámfejtés', PAYROLL_NEED, true)}
        {det('payroll') === 'YES' && (
          <div>
            <Label htmlFor="payroll-count">Hány főre? *</Label>
            <Input id="payroll-count" type="number" min="1" value={det('payrollCount') ?? ''} onChange={(e: any) => setDet('payrollCount', e.target.value)} placeholder="pl. 4" className="max-w-[160px]" />
            <p className="text-xs text-muted-foreground mt-1">A bérszámfejtést a könyvelők jellemzően fejenként árazzák, ezért itt pontos számot kérünk.</p>
          </div>
        )}
        <OptionalBlock>
          {form.isVatPayer !== 'no' && cr('vatFrequency', 'ÁFA-bevallás gyakorisága', VAT_FREQUENCY)}
          {form.companyForm !== 'Egyéni vállalkozó' && cr('reportType', 'Beszámoló típusa', REPORT_TYPES)}
          {cr('inventory', 'Készletnyilvántartás', INVENTORY_OPTS)}
          {cr('cashDesk', 'Házipénztár', CASH_DESK_OPTS)}
          {cr('docFormat', 'Bizonylatok formája', DOC_FORMAT_OPTS)}
          <div>
            <Label htmlFor="inv-sw">Számlázóprogram</Label>
            <Input id="inv-sw" value={det('invoicingSoftware') ?? ''} onChange={(e: any) => setDet('invoicingSoftware', e.target.value)} placeholder="pl. Billingo, Számlázz.hu, Szamlazz, nincs" />
          </div>
          {cr('switchReason', 'Miért keres új könyvelőt?', SWITCH_REASONS)}
        </OptionalBlock>
      </div>
    );
  }

  // ---- Adótanácsadás: a feladat típusa ----
  function renderTaxTaskStep() {
    const tasks: string[] = Array.isArray(det('taxTasks')) ? det('taxTasks') : [];
    const tasksFor = form.entityType === 'INDIVIDUAL' ? TAX_TASKS.filter((t) => !['TRANSACTION', 'TRANSFER_PRICING', 'VAT_REFUND'].includes(t.value)) : TAX_TASKS;
    return (
      <div className="space-y-5">
        <Label className="text-base font-semibold">Milyen adózási feladatról van szó?</Label>
        {mr('taxTasks', 'A feladat típusa (több is választható)', tasksFor, true)}
        {tasks.includes('NAV') && form.navProcedure !== 'yes' && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            NAV-ellenőrzést, képviseletet jelölt meg, de korábban azt adta meg, hogy nincs folyamatban NAV-eljárás. Ha van, kérjük,
            ott adja meg a részleteit (szakasz, határidő), mert az árajánlathoz ezek kellenek.{' '}
            <button type="button" className="font-medium underline underline-offset-2" onClick={() => {
              const k = stepKeys.includes('business') ? 'business' : 'indivBusiness';
              const i = stepKeys.indexOf(k); if (i >= 0) setStep(i + 1);
            }}>Vissza a NAV-eljáráshoz</button>
          </div>
        )}
        {tasks.includes('TRANSFER_PRICING') && (
          <div className="rounded-lg border p-4 space-y-4">
            <p className="text-sm font-semibold">Transzferár</p>
            {cr('tpParties', 'Hány kapcsolt féllel van ügylete?', TP_PARTIES, true)}
            {mr('tpTypes', 'Milyen ügylettípusok?', TP_TYPES)}
            {cr('tpValue', 'Az ügyletek éves értéke', TP_VALUE, true)}
            {cr('tpDocStatus', 'Első dokumentáció vagy meglévő frissítése?', TP_DOC_STATUS, true)}
            {cr('tpBenchmark', 'Kell összehasonlító adatbázis-elemzés?', YES_NO_UNKNOWN)}
          </div>
        )}
        {tasks.includes('NAV') && form.navProcedure !== 'yes' && cr('disputedAmount', 'Vitatott összeg / adókülönbözet', DISPUTED_AMOUNT, true)}
        <OptionalBlock>
          {form.entityType !== 'INDIVIDUAL' && !tasks.includes('TRANSFER_PRICING')
            && cr('relatedParty', 'Van kapcsolt vállalkozása (anyavállalat, leányvállalat, közös tulajdonos)?', RELATED_PARTY)}
          {form.entityType === 'INDIVIDUAL' && cr('taxResidency', 'Hol volt adóilletősége az érintett évben?', RESIDENCY_OPTS)}
          {form.navProcedure !== 'yes' && !tasks.includes('NAV') && cr('disputedAmount', 'Vitatott összeg / adókülönbözet (ha van)', DISPUTED_AMOUNT)}
          {form.entityType !== 'INDIVIDUAL' && !acctContinuous && form.companyForm !== 'Egyéni vállalkozó' && cr('reportType', 'Beszámoló típusa', REPORT_TYPES)}
          {form.entityType !== 'INDIVIDUAL' && !hasAuditor && cr('groupStatus', 'Csoporthoz tartozik?', GROUP_STATUS)}
          {cr('procStage', 'Van folyamatban lévő eljárás?', PROC_STAGES)}
          {!hasAuditor && cr('reportLanguage', 'Milyen nyelven kéri az elkészült anyagot (jelentés, vélemény, szerződés)?', DOC_LANGUAGES)}
          {!hasAuditor && mr('docLanguage', 'Milyen nyelvűek az ügyhöz kapcsolódó, Önnél lévő dokumentumok? (több is választható)', DOC_LANGUAGES)}
        </OptionalBlock>
      </div>
    );
  }

  // ---- Könyvvizsgálat ----
  function renderAuditInfoStep() {
    return (
      <div className="space-y-5">
        <Label className="text-base font-semibold">A könyvvizsgálat adatai</Label>
        {cr('auditEngagement', 'A megbízás típusa', AUDIT_ENGAGEMENT, true)}
        {cr('fiscalYearEnd', 'Üzleti év vége (mérlegfordulónap)', FISCAL_YEAR_END, true)}
        {det('fiscalYearEnd') === 'OTHER' && (
          <div>
            <Label htmlFor="fye">Melyik nap? *</Label>
            <Input id="fye" value={det('fiscalYearEndDate') ?? ''} onChange={(e: any) => setDet('fiscalYearEndDate', e.target.value)} placeholder="pl. június 30." className="max-w-[200px]" />
          </div>
        )}
        <div>
          <Label htmlFor="audit-year">Melyik évre? </Label>
          <Input id="audit-year" value={det('auditYear') ?? ''} onChange={(e: any) => setDet('auditYear', e.target.value)} placeholder="pl. 2026" className="max-w-[160px]" />
        </div>
        {cr('auditHistory', 'Előzmény', AUDIT_HISTORY, true)}
        {cr('auditReportDue', 'Mikorra kell a könyvvizsgálói jelentés?', AUDIT_REPORT_DUE, true)}
        {cr('groupStatus', 'Csoporthoz tartozik?', GROUP_STATUS, true)}
        {!acctContinuous && cr('reportType', 'Beszámoló típusa', REPORT_TYPES, true)}
        {det('auditEngagement') === 'STATUTORY' && form.auditRequired === 'no' && (
          <p className="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            Kötelező könyvvizsgálatot jelölt, korábban viszont azt, hogy a cég jogszabály alapján nem kötelezett rá. Kérjük, ellenőrizze.
          </p>
        )}
        <OptionalBlock>
          {['SWITCH', 'CONTINUING'].includes(det('auditHistory')) && cr('priorOpinion', 'Az előző évi könyvvizsgálói vélemény', PRIOR_OPINION)}
          {cr('bookkeepingBy', 'Ki könyvel?', BOOKKEEPING_BY)}
          {cr('auditInventory', 'Van jelentős készlet?', AUDIT_INVENTORY)}
          {cr('auditSites', 'Hány helyszínen folyik a tevékenység, vagy van készlet?', AUDIT_SITES)}
          {!hasAccountant && !hasTax && cr('bookkeepingState', 'Az eddigi könyvelés állapota', BOOKKEEPING_STATE)}
          {cr('reportLanguage', 'Milyen nyelven kéri az elkészült anyagot (jelentés, vélemény, szerződés)?', DOC_LANGUAGES)}
          {mr('docLanguage', 'Milyen nyelvűek az ügyhöz kapcsolódó, Önnél lévő dokumentumok? (több is választható)', DOC_LANGUAGES)}
        </OptionalBlock>
      </div>
    );
  }

  // ---- Ügyvéd: ellenérdekű fél, határidő ----
  function renderLawyerCaseStep() {
    const dl = det('legalDeadlineType');
    return (
      <div className="space-y-5">
        <Label className="text-base font-semibold">A jogi ügy körülményei</Label>
        {lawyerCompanyOnly && (
          <div className="rounded-lg border p-4 space-y-4">
            <p className="text-sm font-semibold">Az Ön cége</p>
            <div>
              <Label htmlFor="client-act">Főtevékenység</Label>
              <Input id="client-act" value={det('clientActivity') ?? ''} onChange={(e: any) => setDet('clientActivity', e.target.value)} placeholder="pl. építőipari kivitelezés" />
            </div>
            {cr('clientHeadcount', 'Létszám', HEADCOUNT_BANDS)}
            {renderTaxShare()}
          </div>
        )}
        {cr('counterparty', 'Van ellenérdekű fél az ügyben?', COUNTERPARTY, true, 'A nevét most ne adja meg: a kiválasztott ügyvédnek a kapcsolatfelvétel után mondja el, aki ekkor ellenőrzi, hogy nem áll-e fenn összeférhetetlenség.')}
        {cr('legalDeadlineType', 'Van közelgő határidő?', LEGAL_DEADLINE_TYPES, true)}
        {dl && !['NONE', 'UNKNOWN'].includes(dl) && (
          <div>
            <Label htmlFor="legal-dl">A határidő dátuma *</Label>
            <Input id="legal-dl" type="date" value={det('legalDeadlineDate') ?? ''} onChange={(e: any) => setDet('legalDeadlineDate', e.target.value)} className="max-w-[200px]" />
          </div>
        )}
        <OptionalBlock>
          {cr('legalValue', 'Ügyérték / perérték', LEGAL_VALUE)}
          {!hasTax && !hasAuditor && cr('reportLanguage', 'Milyen nyelven kéri az elkészült anyagot (jelentés, vélemény, szerződés)?', DOC_LANGUAGES)}
          {!hasTax && !hasAuditor && mr('docLanguage', 'Milyen nyelvűek az ügyhöz kapcsolódó, Önnél lévő dokumentumok? (több is választható)', DOC_LANGUAGES)}
        </OptionalBlock>
      </div>
    );
  }

  // ---- Magánszemély ág: határon átnyúló vonatkozás ----
  function renderCrossBorderStep() {
    return (
      <div className="space-y-4">
        <Label className="text-base font-semibold">Határon átnyúló (nemzetközi) vonatkozás</Label>
        <p className="text-sm text-muted-foreground">
          Érinti-e az ügy másik országot? (pl. külföldi ingatlan vagy jövedelem, külföldi illetőség, külföldi fél.)
        </p>
        <RadioGroup value={form.crossBorder} onValueChange={(v: string) => update('crossBorder', v)} className="flex gap-4">
          <div className="flex items-center space-x-2"><RadioGroupItem value="yes" id="cb-yes" /><Label htmlFor="cb-yes">Igen</Label></div>
          <div className="flex items-center space-x-2"><RadioGroupItem value="no" id="cb-no" /><Label htmlFor="cb-no">Nem</Label></div>
        </RadioGroup>
        {form.crossBorder === 'yes' && (
          <div>
            <Label htmlFor="sf-f16">Mely ország(ok)? *</Label>
            <Input id="sf-f16" value={form.crossBorderCountries} onChange={(e: any) => update('crossBorderCountries', e.target.value)} placeholder="pl. Ausztria, Németország" />
          </div>
        )}
      </div>
    );
  }
}

// ---- A bővített kérdések megjelenítői (a SmartForm-on kívül, hogy ne épüljenek újra minden gépeléskor) ----
function emphasize(o: Opt) {
  if (!o.em || !o.label.includes(o.em)) return o.label;
  const [pre, post] = o.label.split(o.em);
  return <>{pre}<span className="underline decoration-1 underline-offset-[3px]">{o.em}</span>{post}</>;
}

function ChoiceRow({ idp, label, opts, required, hint, value, onChange }: {
  idp: string; label: string; opts: Opt[]; required?: boolean; hint?: string; value: string; onChange: (v: string) => void;
}) {
  return (
    <div>
      <Label>{label}{required ? ' *' : ''}</Label>
      {hint && <p className="text-xs text-muted-foreground mt-0.5">{hint}</p>}
      <RadioGroup value={value} onValueChange={onChange} className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
        {opts.map((o) => (
          <div key={o.value} className="flex items-center space-x-2">
            <RadioGroupItem value={o.value} id={`d-${idp}-${o.value}`} />
            <Label htmlFor={`d-${idp}-${o.value}`} className="font-normal cursor-pointer">{emphasize(o)}</Label>
          </div>
        ))}
      </RadioGroup>
    </div>
  );
}

function MultiRow({ idp, label, opts, required, value, onToggle }: {
  idp: string; label: string; opts: Opt[]; required?: boolean; value: string[]; onToggle: (v: string) => void;
}) {
  return (
    <div>
      <Label>{label}{required ? ' *' : ''}</Label>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
        {opts.map((o) => (
          <div key={o.value} className="flex items-center space-x-2">
            <Checkbox checked={value.includes(o.value)} onCheckedChange={() => onToggle(o.value)} id={`m-${idp}-${o.value}`} />
            <Label htmlFor={`m-${idp}-${o.value}`} className="font-normal cursor-pointer">{o.label}</Label>
          </div>
        ))}
      </div>
    </div>
  );
}

const QuickModeContext = createContext(false);

function OptionalBlock({ children }: { children: React.ReactNode }) {
  // Gyors ajánlatkérésnél az ajánlott, nem kötelező kérdések nem jelennek meg.
  if (useContext(QuickModeContext)) return null;
  return (
    <div className="rounded-lg border border-dashed border-border p-4 space-y-4">
      <p className="text-sm font-semibold">Pontosabb ajánlatért <span className="font-normal text-muted-foreground">(ajánlott, nem kötelező)</span></p>
      {children}
    </div>
  );
}
