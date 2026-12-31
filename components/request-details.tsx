'use client';

import {
  CATEGORY_MAP,
  COOPERATION_TYPES,
  COOPERATION_BY_BRANCH,
  FEE_LABELS,
  ACCOUNTING_STANDARDS,
  TAX_TYPES,
  TAX_TYPES_INDIVIDUAL,
  LAWYER_CLIENT_TYPES,
} from '@/lib/constants';
import { SafeDate } from '@/components/safe-format';
import { detailRows } from '@/lib/request-details';
import { lawyerAreaLabel, lawyerSubLabel, lawyerDetailRows } from '@/lib/lawyer-tree';
import type { ReactNode } from 'react';

// --- Feloldó segédtérképek ---
const COOP_OPTION_LABELS: Record<string, string> = (() => {
  const m: Record<string, string> = {};
  for (const c of COOPERATION_TYPES) m[c.value] = c.label;
  for (const arr of Object.values(COOPERATION_BY_BRANCH)) {
    for (const o of arr) m[o.value] = o.label;
  }
  return m;
})();

const ACCOUNTING_STANDARD_LABELS: Record<string, string> = Object.fromEntries(
  ACCOUNTING_STANDARDS.map((s) => [s.value, s.label])
);
const TAX_TYPE_LABELS: Record<string, string> = Object.fromEntries(
  [...TAX_TYPES, ...TAX_TYPES_INDIVIDUAL].map((t) => [t.value, t.label])
);
const LAWYER_CLIENT_LABELS: Record<string, string> = {
  ...Object.fromEntries(LAWYER_CLIENT_TYPES.map((a) => [a.value, a.label])),
  BUSINESS: 'Vállalkozás',
};

const GEO_SCOPE_LABELS: Record<string, string> = {
  NATIONAL: 'Országos',
  COUNTY: 'Megyei',
  CITY: 'Helyi (település)',
  LOCAL: 'Helyi',
  REMOTE: 'Távoli / online',
};

const yesNo = (v: boolean | null | undefined): string | null =>
  v === true ? 'Igen' : v === false ? 'Nem' : null;

type Item = { label: string; value: ReactNode };
type Section = { title: string; items: Item[] };

function buildSections(req: any): Section[] {
  if (!req) return [];
  const sections: Section[] = [];
  const cats: string[] = req?.categories ?? [];

  const push = (arr: Item[], label: string, value: ReactNode) => {
    if (value === null || value === undefined || value === '') return;
    if (Array.isArray(value) && value.length === 0) return;
    arr.push({ label, value });
  };

  // Szakterületenkénti együttműködés + díjtípus (JSON)
  let feesByBranch: Record<string, any> | null = null;
  try {
    if (req?.feesByBranch) feesByBranch = JSON.parse(req.feesByBranch);
  } catch { feesByBranch = null; }

  // --- 1) Alap adatok ---
  const base: Item[] = [];
  push(base, 'Szakterületek', cats.map((c) => CATEGORY_MAP[c] ?? c).join(', '));
  if (feesByBranch && Object.keys(feesByBranch).length > 0) {
    const parts = Object.entries(feesByBranch).map(([branch, v]: [string, any]) => {
      const coop = v?.cooperationOption ? (COOP_OPTION_LABELS[v.cooperationOption] ?? v.cooperationOption) : null;
      const fee = v?.feeType ? (FEE_LABELS[v.feeType] ?? v.feeType) : null;
      const bits = [coop, fee].filter(Boolean).join(' · ');
      return `${CATEGORY_MAP[branch] ?? branch}: ${bits || '—'}`;
    });
    push(base, 'Szakterületenkénti igény', (
      <span className="flex flex-col">{parts.map((p, i) => <span key={i}>{p}</span>)}</span>
    ));
  } else {
    const coopLabel = req?.cooperationOption
      ? (COOP_OPTION_LABELS[req.cooperationOption] ?? req.cooperationOption)
      : (COOPERATION_TYPES.find((c) => c.value === req?.cooperationType)?.label ?? req?.cooperationType);
    push(base, 'Együttműködés jellege', coopLabel);
    push(base, 'Kért díjtípus', FEE_LABELS[req?.feeType] ?? req?.feeType);
  }
  if (req?.entityType) push(base, 'Ügyféltípus', req.entityType === 'INDIVIDUAL' ? 'Magánszemély' : 'Vállalkozás / szervezet');
  push(base, 'Adószámos magánszemély', yesNo(req?.hasTaxNumber));
  // Együttműködés formája és távolság
  const online = req?.remoteAccepted === 'online' || req?.remoteAccepted === 'ONLINE';
  if (online) {
    push(base, 'Együttműködés formája', 'Online');
  } else if (req?.remoteAccepted === 'in_person') {
    const legacy = req?.geoScope === 'COUNTY' ? (req.geoCounties ?? []).join(', ') : req?.geoScope === 'CITY' ? (req.geoCities ?? []).join(', ') : null;
    push(base, 'Együttműködés formája', 'Személyes');
    push(base, 'Település (személyes egyeztetéshez)', req?.officeLocation);
    push(base, 'Legnagyobb távolság', legacy ? legacy : req?.maxDistanceKm ? `${req.maxDistanceKm} km (légvonal)` : 'Nem számít');
  }
  if (req?.urgent) push(base, 'Sürgősség', <span className="font-semibold text-destructive">Sürgős</span>);
  if (req?.detailed) push(base, 'Kérés típusa', <span className="font-semibold">Részletes kérés</span>);
  push(base, 'Ajánlattételi határidő', req?.deadline ? <><SafeDate date={req.extendedDeadline || req.deadline} options={{ dateStyle: 'medium' }} /> 16:00</> : null);
  push(base, 'A szolgáltatás teljesítésének céldátuma', req?.reportDeadline ? <SafeDate date={req.reportDeadline} options={{ dateStyle: 'medium' }} /> : null);
  push(base, 'Határon átnyúló vonatkozás', yesNo(req?.crossBorder));
  if (req?.crossBorder) push(base, 'Érintett ország(ok)', req?.crossBorderCountries);
  if (base.length) sections.push({ title: 'Alap adatok', items: base });

  // --- 2) Cég / vállalkozás (könyvelés) ---
  const acc: Item[] = [];
  if (req?.isExisting != null) push(acc, 'Vállalkozás állapota', req.isExisting ? 'Működő vállalkozás' : 'Induló vállalkozás');
  push(acc, 'Cégforma', req?.companyForm);
  push(acc, 'Adószám (az ügyfél megosztotta)', req?.taxNumber ? (
    <span className="flex flex-col">
      <span>{req.taxNumber}</span>
      <span className="text-xs font-normal text-muted-foreground">
        Kérjük, a választása előtt ne keresse meg közvetlenül: kérdéseit a portál üzenetküldőjében teheti fel. Minden kérés után
        visszajelzést kérünk az ügyféltől, és aki ezt a szabályt megszegi, kizárjuk a portálról. Így Ön sem kerül hátrányba azzal
        szemben, aki elsőként telefonál.
      </span>
    </span>
  ) : null);
  push(acc, 'Főtevékenység', req?.mainActivity);
  if (req?.isMainJob != null) push(acc, 'Jelleg', req.isMainJob ? 'Főállás' : 'Mellékállás');
  // Személyes kérésnél a település az alapadatok között van (Gábor, 2026-12-31).
  if (req?.remoteAccepted !== 'in_person') push(acc, 'Székhely / telephely', req?.officeLocation);
  push(acc, 'Árbevétel', req?.revenue);
  push(acc, 'Alkalmazottak száma', req?.employeeCount != null ? String(req.employeeCount) : null);
  push(acc, 'Adózási forma', req?.taxForm);
  push(acc, 'ÁFA-alany', yesNo(req?.isVatPayer));
  push(acc, 'ÁFA jelleg', req?.vatType);
  push(acc, 'Bankszámlák száma', req?.bankAccounts != null ? String(req.bankAccounts) : null);
  push(acc, 'Céges gépjármű', yesNo(req?.hasCar));
  push(acc, 'Könyvvizsgálat kötelező', yesNo(req?.auditRequired));
  push(acc, 'EU értékesítés', yesNo(req?.euSales));
  push(acc, 'EU beszerzés', yesNo(req?.euPurchases));
  push(acc, 'EU-n kívüli értékesítés', yesNo(req?.nonEuSales));
  push(acc, 'EU-n kívüli beszerzés', yesNo(req?.nonEuPurchases));
  if (req?.bookkeepingOrdered != null) push(acc, 'Könyvelés állapota', req.bookkeepingOrdered ? 'Rendezett' : 'Nem rendezett');
  push(acc, 'Visszamenőleges könyvelés', yesNo(req?.retroactive));
  if (req?.retroactive) push(acc, 'Visszamenőleg mitől', req?.retroactiveFrom);
  push(acc, 'Szolgáltatás kezdete', req?.neededFrom);
  push(acc, 'Mérlegfőösszeg', req?.balanceSheetTotal);
  push(acc, 'Számviteli rend', req?.accountingStandard ? (ACCOUNTING_STANDARD_LABELS[req.accountingStandard] ?? req.accountingStandard) : null);
  push(acc, 'NAV eljárás folyamatban', yesNo(req?.navProcedure));
  if (req?.navProcedure) {
    push(acc, 'NAV eljárás típusa', req?.navProcedureType);
    push(acc, 'NAV eljárás leírása', req?.navProcedureDesc);
  }
  if (acc.length) sections.push({ title: 'Cég- és könyvelési adatok', items: acc });

  // --- 3) Adózás ---
  const tax: Item[] = [];
  if ((req?.taxTypes ?? []).length > 0) {
    push(tax, 'Érintett adónemek', req.taxTypes.map((t: string) => TAX_TYPE_LABELS[t] ?? t).join(', '));
  }
  if (tax.length) sections.push({ title: 'Adózás', items: tax });

  // --- 4) Könyvvizsgálat ---
  const aud: Item[] = [];
  if ((req?.auditServices ?? []).length > 0) push(aud, 'Eseti szolgáltatások', req.auditServices.join(', '));
  if (aud.length) sections.push({ title: 'Könyvvizsgálat', items: aud });

  // --- 5) Jogi ---
  const law: Item[] = [];
  push(law, 'Ügyféltípus', req?.clientType ? (LAWYER_CLIENT_LABELS[req.clientType] ?? req.clientType) : null);
  push(law, 'Jogterület', lawyerAreaLabel(req?.legalArea));
  if ((req?.legalSubAreas ?? []).length > 0) push(law, 'Ügytípus', req.legalSubAreas.map(lawyerSubLabel).join(', '));
  else if (req?.legalSubArea) push(law, 'Ügytípus', lawyerSubLabel(req.legalSubArea));
  push(law, 'Ügyérték / perérték', req?.caseValue);
  push(law, 'Folyamatban lévő eljárás', req?.ongoingProcedure);
  if (law.length) sections.push({ title: 'Jogi ügy adatai', items: law });

  // --- 6) A bővített űrlap válaszai (csak az ennek a szakterületnek szóló kérdések) ---
  const more: Item[] = [
    ...lawyerDetailRows(req?.details).map(([label, value]) => ({ label, value })),
    ...detailRows(req?.details).map((r) => ({ label: r.label, value: r.value })),
  ];
  if (more.length) sections.push({ title: 'Az ajánlathoz szükséges részletek', items: more });

  return sections;
}

export function RequestDetails({ req, className }: { req: any; className?: string }) {
  const sections = buildSections(req);
  if (sections.length === 0) {
    return <p className="text-sm text-muted-foreground">Nincs további megadott adat.</p>;
  }
  return (
    <div className={`space-y-4 ${className ?? ''}`}>
      {sections.map((sec) => (
        <div key={sec.title}>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">{sec.title}</p>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5">
            {sec.items.map((it, i) => (
              <div key={i} className="flex flex-col">
                <dt className="text-xs text-muted-foreground">{it.label}</dt>
                <dd className="text-sm font-medium break-words">{it.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}
