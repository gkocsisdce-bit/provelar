// Beküldés előtti előnézet: az űrlapból ugyanazokat a kérés-objektumokat állítja elő, amelyeket a szerver
// (app/api/service-requests/route.ts) eltárol, így a RequestDetails komponens pontosan azt mutatja,
// amit az adott szakterület szakemberei látni fognak. Ha a szerver leképezése változik, ezt is igazítani kell.

import { pickLawyerDetails, FORMATION_SUB } from '@/lib/lawyer-tree';
import { COOPERATION_BY_BRANCH } from '@/lib/constants';
import { pickDetails, TAX_FORMS_COMPANY, TAX_FORMS_SOLE } from '@/lib/request-details';

const yn = (v: any) => (v === 'yes' ? true : v === 'no' ? false : null);
const COOP_ENUM = ['CONTINUOUS', 'ONE_TIME', 'UNKNOWN'];

export type PreviewGroup = { key: string; categories: string[]; description: string; req: any };

export function previewRequests(form: any): PreviewGroup[] {
  const cats: string[] = form.categories ?? [];
  const hasAcc = cats.includes('ACCOUNTANT'), hasTax = cats.includes('TAX_ADVISOR'), hasAud = cats.includes('AUDITOR'), hasLaw = cats.includes('LAWYER');
  const details = form.details ?? {};
  const online = form.remoteAccepted === 'online';
  const share = form.shareTaxNumber === true && String(form.taxNumber ?? '').trim() ? String(form.taxNumber).trim() : null;
  const navCase = form.navProcedure === 'yes' || (Array.isArray(details.taxTasks) && details.taxTasks.includes('NAV'));
  const urgent = form.urgent === true && (hasLaw || navCase);
  const taxFormLabel = [...TAX_FORMS_SOLE, ...TAX_FORMS_COMPANY].find((t) => t.value === details.taxFormCode)?.label ?? null;
  const caseValue = form.caseValue ? `${String(form.caseValue).trim()} ${form.caseValueUnit || ''}`.trim() : null;

  const base = {
    entityType: form.entityType || null,
    hasTaxNumber: form.entityType === 'INDIVIDUAL' ? form.hasTaxNumber === true : null,
    crossBorder: yn(form.crossBorder),
    crossBorderCountries: form.crossBorderCountries || null,
    geoScope: online ? 'NATIONAL' : form.geoScope || 'NATIONAL',
    geoCounties: online ? [] : form.geoCounties ?? [],
    geoCities: online ? [] : form.geoCities ? String(form.geoCities).split(',').map((c: string) => c.trim()).filter(Boolean) : [],
    maxDistanceKm: !online && form.geoScope === 'DISTANCE' && form.maxDistanceKm ? parseInt(form.maxDistanceKm) : null,
    remoteAccepted: form.remoteAccepted || null,
    deadline: form.deadline || null,
    reportDeadline: form.reportDeadline || null,
    urgent,
    detailed: form.formMode === 'full',
  };
  const accounting: any = {
    isExisting: form.isExisting === 'existing' ? true : form.isExisting === 'starting' ? false : null,
    taxNumber: share,
    mainActivity: form.mainActivity || null,
    companyForm: form.companyForm || null,
    isMainJob: form.isMainJob === 'main' ? true : form.isMainJob === 'side' ? false : null,
    officeLocation: form.officeLocation || null,
    revenue: form.revenue || null,
    employeeCount: form.employeeCount ? parseInt(form.employeeCount) : null,
    taxForm: taxFormLabel || form.taxForm || null,
    isVatPayer: yn(form.isVatPayer),
    vatType: form.vatType || null,
    bankAccounts: form.bankAccounts ? parseInt(form.bankAccounts) : null,
    hasCar: yn(form.hasCar),
    auditRequired: yn(form.auditRequired),
    euSales: yn(form.euSales), euPurchases: yn(form.euPurchases), nonEuSales: yn(form.nonEuSales), nonEuPurchases: yn(form.nonEuPurchases),
    bookkeepingOrdered: details.bookkeepingState === 'UP_TO_DATE' ? true : details.bookkeepingState === 'BEHIND' ? false : null,
    retroactive: yn(form.retroactive),
    retroactiveFrom: form.retroactiveFrom || null,
    neededFrom: form.neededFrom || null,
    navProcedure: yn(form.navProcedure),
    navProcedureType: form.navProcedure === 'yes' ? form.navProcedureType || null : null,
    navProcedureDesc: form.navProcedure === 'yes' ? form.navProcedureDesc || null : null,
    balanceSheetTotal: form.balanceSheetTotal || null,
    accountingStandard: form.accountingStandard || null,
    taxTypes: form.taxTypes ?? [],
    auditServices: form.auditServices ?? [],
    caseValue,
  };

  const coop = form.coopByBranch ?? {}, fee = form.feeByBranch ?? {};
  const bucket = (b: string, v: string) => {
    const list = COOPERATION_BY_BRANCH[b];
    if (list) return list.find((o) => o.value === v)?.coop || 'UNKNOWN';
    return COOP_ENUM.includes(v) ? v : 'UNKNOWN';
  };
  const coopFee = (g: string[]) => {
    const primary = g.find((c) => coop[c]) ?? g[0];
    let feesByBranch: string | null = null;
    if (g.length > 1) {
      const per: Record<string, any> = {};
      for (const c of g) per[c] = { cooperationOption: coop[c] ?? null, cooperationType: coop[c] ? bucket(c, coop[c]) : 'UNKNOWN', feeType: fee[c] ?? 'MONTHLY' };
      feesByBranch = JSON.stringify(per);
    }
    return { cooperationOption: coop[primary] ?? null, cooperationType: coop[primary] ? bucket(primary, coop[primary]) : 'UNKNOWN', feeType: fee[primary] ?? 'MONTHLY', feesByBranch };
  };

  const groups: { key: string; categories: string[]; description: string; lawyer?: boolean; formation?: boolean }[] = [];
  const accDesc = form.descAccountingTax || form.description || '';
  if (hasAcc && hasTax) groups.push({ key: 'acctax', categories: ['ACCOUNTANT', 'TAX_ADVISOR'], description: accDesc });
  else if (hasAcc) groups.push({ key: 'acc', categories: ['ACCOUNTANT'], description: accDesc });
  else if (hasTax) groups.push({ key: 'tax', categories: ['TAX_ADVISOR'], description: accDesc });
  if (hasAud) groups.push({ key: 'aud', categories: ['AUDITOR'], description: form.descAuditor || form.description || '' });
  if (hasLaw) groups.push({ key: 'law', categories: ['LAWYER'], description: form.lawyerDescription || form.description || '', lawyer: true });
  const formation = form.wantsLawyerFormation === true;
  if (formation && !hasLaw) groups.push({ key: 'lawform', categories: ['LAWYER'], description: form.lawyerFormationDescription || 'Cégalapításhoz ügyvédi közreműködést keresek.', lawyer: true, formation: true });

  return groups.map((g) => {
    const req: any = { categories: g.categories, ...base, ...coopFee(g.categories), details: pickDetails(details, g.categories) };
    if (g.lawyer) {
      req.clientType = form.clientType || (formation ? 'BUSINESS' : null);
      req.legalArea = g.formation ? 'COMPANY_LAW' : form.legalArea || null;
      req.legalSubAreas = g.formation ? [FORMATION_SUB] : form.legalSubAreas ?? [];
      if (!g.formation) req.details = { ...(req.details ?? {}), ...pickLawyerDetails(details, req.legalSubAreas) };
      req.caseValue = caseValue;
      req.ongoingProcedure = form.ongoingProcedure || null;
      req.officeLocation = form.officeLocation || null;
      req.taxNumber = share;
    } else if (g.key === 'aud') {
      const { navProcedure, navProcedureType, navProcedureDesc, retroactive, retroactiveFrom, taxTypes, ...rest } = accounting;
      Object.assign(req, rest);
    } else {
      Object.assign(req, accounting);
    }
    return { key: g.key, categories: g.categories, description: g.description, req };
  });
}
