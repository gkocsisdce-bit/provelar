// Az ajánlatkérő űrlap 2026-12-13-i bővítésének kérdései (Gábor döntései: URLAP_DONTESEK.md).
// Egy helyen: válaszlehetőségek, feliratok, melyik szolgáltatócsoport látja, és a szerveroldali szűrés.
// A válaszok a ServiceRequest.details JSON mezőbe kerülnek, csoportonként csak a csoportnak szóló kulcsok.

export type Opt = { value: string; label: string; em?: string };
const o = (pairs: [string, string][]): Opt[] => pairs.map(([value, label]) => ({ value, label }));

export const UNKNOWN = 'UNKNOWN';

// ---- Könyvelés: munkamennyiség ----
export const INVOICE_BANDS = o([
  ['0-10', '0–10'], ['11-50', '11–50'], ['51-100', '51–100'], ['101-200', '101–200'], ['201-500', '201–500'], ['500+', '500 felett'], [UNKNOWN, 'Nem tudom'],
]);
export const BANK_BANDS = o([
  ['0-10', '0–10'], ['11-30', '11–30'], ['31-50', '31–50'], ['51-100', '51–100'], ['101-200', '101–200'], ['201-500', '201–500'],
  ['501-1000', '501–1000'], ['1000+', '1000 felett'], [UNKNOWN, 'Nem tudom'],
]);
export const PAYROLL_NEED = o([['NO', 'Nem kell'], ['YES', 'Kell'], [UNKNOWN, 'Nem tudom']]);
export const VAT_FREQUENCY = o([['MONTHLY', 'Havi'], ['QUARTERLY', 'Negyedéves'], ['YEARLY', 'Éves'], [UNKNOWN, 'Nem tudom']]);
export const REPORT_TYPES = o([
  ['MICRO', 'Mikrogazdálkodói'], ['SIMPLIFIED', 'Egyszerűsített éves'], ['ANNUAL', 'Éves'], ['CONSOLIDATED', 'Konszolidált'], [UNKNOWN, 'Nem tudom'],
]);
export const INVENTORY_OPTS = o([['NONE', 'Nincs'], ['BY_ACCOUNTANT', 'Van, a könyvelő vezesse'], ['BY_US', 'Van, mi vezetjük']]);
export const CASH_DESK_OPTS = o([['NO', 'Nincs'], ['YES', 'Van']]);
export const DOC_FORMAT_OPTS = o([['DIGITAL', 'Digitálisan'], ['PAPER', 'Papíron'], ['MIXED', 'Vegyesen']]);
export const SWITCH_REASONS = o([
  ['NEW_COMPANY', 'Induló cég'], ['UNSATISFIED', 'Nem vagyok elégedett'], ['ACCOUNTANT_STOPS', 'A könyvelő abbahagyja'], ['GREW', 'Nőtt a cég'], ['OTHER', 'Egyéb'],
]);
export const BOOKKEEPING_STATE = o([
  ['UP_TO_DATE', 'Naprakész'], ['BEHIND', 'Elmaradás van'], ['NEW', 'Induló cég, nincs előzmény'], [UNKNOWN, 'Nem tudom'],
]);

// ---- Adózási forma: a vállalkozási formához illő lista ----
export const TAX_FORMS_SOLE = o([
  ['ADVICE', 'Még nem döntöttem, tanácsot kérek'], ['ATALANYADO', 'Átalányadó'], ['VALLALKOZOI_SZJA', 'Vállalkozói SZJA (tételes költségelszámolás)'], ['KATA', 'KATA'],
]);
export const TAX_FORMS_COMPANY = o([['ADVICE', 'Még nem döntöttem, tanácsot kérek'], ['TAO', 'Társasági adó'], ['KIVA', 'KIVA']]);

// ---- Adótanácsadás ----
export const TAX_TASKS = o([
  ['PLANNING', 'Adótervezés, adóoptimalizálás'],
  ['TRANSACTION', 'Tranzakció adózása (cégvásárlás, átalakulás, apport, ingatlan)'],
  ['NAV', 'NAV-ellenőrzés, képviselet'],
  ['RULING', 'Állásfoglalás-kérés (NAV, Pénzügyminisztérium)'],
  ['SELF_REVISION', 'Önellenőrzés'],
  ['TRANSFER_PRICING', 'Transzferár-dokumentáció'],
  ['VAT_REFUND', 'ÁFA-visszaigénylés'],
  ['PIT_RETURN', 'Bevallás elkészítése (magánszemély SZJA)'],
  ['RESIDENCY', 'Adóilletőség, külföldi jövedelem'],
  ['OTHER', 'Egyéb'],
]);
export const RELATED_PARTY = o([['YES', 'Igen'], ['NO', 'Nem'], [UNKNOWN, 'Nem tudom']]);
export const TP_PARTIES = o([['1', '1'], ['2-3', '2–3'], ['4-10', '4–10'], ['10+', '10 felett'], [UNKNOWN, 'Nem tudom']]);
export const TP_TYPES = o([['SERVICE', 'Szolgáltatás'], ['GOODS', 'Áru'], ['LOAN', 'Kölcsön, finanszírozás'], ['LICENSE', 'Licenc, jogdíj'], ['OTHER', 'Egyéb']]);
export const TP_VALUE = o([
  ['<100M', '100 millió Ft alatt'], ['100-500M', '100–500 millió Ft'], ['500M-2B', '500 millió – 2 milliárd Ft'], ['2B+', '2 milliárd Ft felett'], [UNKNOWN, 'Nem tudom'],
]);
export const TP_DOC_STATUS = o([['FIRST', 'Első dokumentáció'], ['UPDATE', 'Meglévő frissítése'], [UNKNOWN, 'Nem tudom']]);
export const YES_NO_UNKNOWN = o([['YES', 'Igen'], ['NO', 'Nem'], [UNKNOWN, 'Nem tudom']]);
export const DISPUTED_AMOUNT = o([
  ['<1M', '1 millió Ft alatt'], ['1-10M', '1–10 millió Ft'], ['10-50M', '10–50 millió Ft'], ['50-200M', '50–200 millió Ft'], ['200M+', '200 millió Ft felett'], [UNKNOWN, 'Nem tudom'],
]);
export const RESIDENCY_OPTS = o([['HU', 'Magyarország'], ['OTHER', 'Más ország'], ['BOTH', 'Mindkettő'], [UNKNOWN, 'Nem tudom']]);
export const NAV_STAGE_EXTRA = o([['DECISION', 'Lezárult ellenőrzés, határozat / fellebbezés'], ['COURT', 'Közigazgatási per']]);

// ---- Könyvvizsgálat ----
export const AUDIT_ENGAGEMENT = o([
  ['STATUTORY', 'Éves beszámoló kötelező könyvvizsgálata'], ['VOLUNTARY', 'Éves beszámoló önkéntes könyvvizsgálata'], ['CONSOLIDATED', 'Konszolidált beszámoló'],
  ['RESTRUCTURING', 'Átalakulás, egyesülés, szétválás (vagyonmérleg)'], ['CONTRIBUTION', 'Apport értékelése'],
  ['GRANT', 'Támogatási elszámolás ellenőrzése'], ['IFRS', 'IFRS-átállás'], ['OTHER_ASSURANCE', 'Egyéb igazoló jelentés'], [UNKNOWN, 'Nem tudom'],
]);
// A felületen aláhúzással kiemelt szó (a szolgáltatói nézetben sima szöveg).
AUDIT_ENGAGEMENT.forEach((x) => { if (x.value === 'STATUTORY') x.em = 'kötelező'; if (x.value === 'VOLUNTARY') x.em = 'önkéntes'; });
export const FISCAL_YEAR_END = o([['DEC31', 'December 31.'], ['OTHER', 'Más dátum']]);
export const AUDIT_HISTORY = o([
  ['FIRST', 'Első év, eddig nem volt könyvvizsgáló'], ['SWITCH', 'Könyvvizsgálót váltunk'], ['CONTINUING', 'Folytatódó, évente új ajánlatot kérünk'], [UNKNOWN, 'Nem tudom'],
]);
export const PRIOR_OPINION = o([
  ['CLEAN', 'Minősítés nélküli'], ['QUALIFIED', 'Korlátozással'], ['ADVERSE', 'Elutasító, vagy a véleménynyilvánítás visszautasítása'], [UNKNOWN, 'Nem tudom'],
]);
export const GROUP_STATUS = o([['STANDALONE', 'Önálló'], ['SUBSIDIARY', 'Leányvállalat'], ['PARENT', 'Anyavállalat leányokkal']]);
export const BOOKKEEPING_BY = o([['INTERNAL', 'Belső könyvelés'], ['EXTERNAL', 'Külső könyvelőiroda']]);
// Gábor, 2026-12-14: mikorra kell a jelentés, és hány helyszínen folyik a tevékenység.
export const AUDIT_REPORT_DUE = o([
  ['STANDARD', 'A törvényes határidőre (a fordulónapot követő 5. hónap végéig)'],
  ['EARLY', 'Korábban (pl. anyavállalat, bank vagy befektető kéri)'],
  ['URGENT', 'Sürgősen, 2 hónapon belül'],
  [UNKNOWN, 'Nem tudom'],
]);
export const AUDIT_SITES = o([['1', 'Egy helyszín'], ['2-3', '2–3 telephely'], ['4+', '4 vagy több telephely'], [UNKNOWN, 'Nem tudom']]);
// Gábor, 2026-12-14: a bankszámlák száma helyett – a devizás tételek a könyvelési munkát érdemben növelik.
export const FX_TRANSACTIONS = o([['YES', 'Igen'], ['NO', 'Nem']]);
export const AUDIT_INVENTORY = o([['NONE', 'Nincs'], ['YES', 'Van, a leltáron jelen kell lenni'], [UNKNOWN, 'Nem tudom']]);
export const REPORT_LANGUAGE = o([['HU', 'Magyar'], ['EN', 'Angol'], ['BILINGUAL', 'Kétnyelvű']]);

// ---- Ügyvéd ----
export const COUNTERPARTY = o([['NONE', 'Nincs'], ['PERSON', 'Van: magánszemély'], ['COMPANY', 'Van: cég'], ['AUTHORITY', 'Van: hatóság'], [UNKNOWN, 'Nem tudom']]);
export const LEGAL_DEADLINE_TYPES = o([
  ['NONE', 'Nincs közelgő határidő'], ['LAWSUIT', 'Keresetindítás'], ['APPEAL', 'Fellebbezés'], ['PAYMENT_ORDER', 'Ellentmondás fizetési meghagyásra'],
  ['LIMITATION', 'Elévülés'], ['HEARING', 'Tárgyalás'], ['CONTRACT', 'Szerződéskötés'], ['OTHER', 'Egyéb'], [UNKNOWN, 'Nem tudom'],
]);
export const LEGAL_SIDE = o([
  ['BUYER', 'Vevő'], ['SELLER', 'Eladó'], ['LANDLORD', 'Bérbeadó'], ['TENANT', 'Bérlő'], ['CLAIMANT', 'Követelő fél'], ['DEFENDANT', 'Akivel szemben követelnek'], ['NA', 'Nem releváns'],
]);
export const LEGAL_VALUE = o([
  ['<1M', '1 millió Ft alatt'], ['1-10M', '1–10 millió Ft'], ['10-50M', '10–50 millió Ft'], ['50-200M', '50–200 millió Ft'], ['200M+', '200 millió Ft felett'],
  ['NON_MONETARY', 'Nem pénzben kifejezhető'], [UNKNOWN, 'Nem tudom'],
]);
export const DOC_LANGUAGE = o([['HU', 'Magyar'], ['EN', 'Angol'], ['DE', 'Német'], ['OTHER', 'Egyéb']]);

// ---- Gábor táblája (2026-12-14): közös nyelvi kérdés, eljárási szakasz az adótanácsadónak ----
export const DOC_LANGUAGES = o([['HU', 'Magyar'], ['EN', 'Angol'], ['DE', 'Német'], ['BILINGUAL', 'Kétnyelvű'], ['OTHER', 'Egyéb']]);
export const PROC_STAGES = o([
  ['NONE', 'Nincs'], ['OUT_OF_COURT', 'Peren kívüli'], ['ADMIN', 'Közigazgatási eljárás'], ['POLICE', 'Rendőrségi szakasz'], ['PROSECUTION', 'Ügyészségi szakasz'],
  ['COURT', 'Bírósági szakasz'], ['PAYMENT_ORDER', 'Fizetési meghagyásos eljárás'], ['ENFORCEMENT', 'Végrehajtási eljárás'], ['LIQUIDATION', 'Felszámolási eljárás'], ['BANKRUPTCY', 'Csődeljárás'],
]);

// ---- Ügyvéd: cég ügyfél és főterületenkénti kiegészítők ----
export const HEADCOUNT_BANDS = o([['0', 'Nincs alkalmazott'], ['1-9', '1–9 fő'], ['10-49', '10–49 fő'], ['50-249', '50–249 fő'], ['250+', '250 fő felett'], [UNKNOWN, 'Nem tudom']]);
export const RE_TYPES = o([['FLAT', 'Lakás'], ['HOUSE', 'Ház'], ['PLOT', 'Telek'], ['FARMLAND', 'Termőföld'], ['COMMERCIAL', 'Üzleti ingatlan'], ['OTHER', 'Egyéb']]);
export const CO_FORMS = o([['KFT', 'Kft.'], ['BT', 'Bt.'], ['ZRT', 'Zrt.'], ['OTHER', 'Egyéb'], [UNKNOWN, 'Még nem tudom']]);
export const CO_MEMBERS = o([['1', '1 tag'], ['2-3', '2–3 tag'], ['4+', '4 vagy több tag']]);
export const FAMILY_AGREEMENT = o([['AGREED', 'Közös megegyezés'], ['DISPUTED', 'Vitás'], ['PARTIAL', 'Részben megegyeztünk'], [UNKNOWN, 'Nem tudom']]);
export const ASSET_VALUE = o([
  ['<10M', '10 millió Ft alatt'], ['10-50M', '10–50 millió Ft'], ['50-200M', '50–200 millió Ft'], ['200M+', '200 millió Ft felett'], [UNKNOWN, 'Nem tudom'],
]);
export const EMPLOYEES_AFFECTED = o([['1', '1 fő'], ['2-10', '2–10 fő'], ['11-50', '11–50 fő'], ['50+', '50 fő felett']]);
export const EMPLOYMENT_LENGTH = o([['<1', '1 év alatt'], ['1-3', '1–3 év'], ['3-10', '3–10 év'], ['10+', '10 év felett']]);
export const CONTRACT_SIZE = o([['SHORT', 'Rövid, egyszerű'], ['MEDIUM', 'Közepes'], ['COMPLEX', 'Összetett, sok melléklettel']]);
export const CONTRACT_BASIS = o([['CUSTOM', 'Egyedi'], ['TEMPLATE', 'Minta alapján'], [UNKNOWN, 'Nem tudom']]);
export const DEBTORS_COUNT = o([['1', '1'], ['2-5', '2–5'], ['6-20', '6–20'], ['20+', '20 felett']]);
export const LEGAL_TITLE = o([['NONE', 'Nincs'], ['PAYMENT_ORDER', 'Van fizetési meghagyás'], ['FINAL_DECISION', 'Van jogerős határozat'], [UNKNOWN, 'Nem tudom']]);
export const DEAL_TYPES = o([['SHARE', 'Üzletrész / részvény adásvétele'], ['ASSET', 'Eszközök (üzletág) adásvétele'], [UNKNOWN, 'Még nem tudom']]);
export const OFFENSE_SEVERITY = o([['PETTY', 'Szabálysértés'], ['MISDEMEANOR', 'Vétség'], ['FELONY', 'Bűntett'], [UNKNOWN, 'Nem tudom']]);

// ---- Mezők: kulcs → felirat, opciók, melyik csoport látja ----
type Group = 'ACCOUNTANT' | 'TAX_ADVISOR' | 'AUDITOR' | 'LAWYER';
type FieldDef = { label: string; opts?: Opt[]; multi?: boolean; kind?: 'text' | 'date' | 'number'; groups: Group[] };

export const DETAIL_FIELDS: Record<string, FieldDef> = {
  // Könyvelés
  outInvoices: { label: 'Kimenő számlák havonta', opts: INVOICE_BANDS, groups: ['ACCOUNTANT'] },
  inInvoices: { label: 'Bejövő számlák és bizonylatok havonta', opts: INVOICE_BANDS, groups: ['ACCOUNTANT'] },
  payroll: { label: 'Bérszámfejtés', opts: PAYROLL_NEED, groups: ['ACCOUNTANT'] },
  payrollCount: { label: 'Bérszámfejtés létszáma (fő)', kind: 'number', groups: ['ACCOUNTANT'] },
  bankItems: { label: 'Banki tételek havonta', opts: BANK_BANDS, groups: ['ACCOUNTANT'] },
  vatFrequency: { label: 'ÁFA-bevallás gyakorisága', opts: VAT_FREQUENCY, groups: ['ACCOUNTANT', 'TAX_ADVISOR', 'AUDITOR'] },
  reportType: { label: 'Beszámoló típusa', opts: REPORT_TYPES, groups: ['ACCOUNTANT', 'TAX_ADVISOR', 'AUDITOR'] },
  inventory: { label: 'Készletnyilvántartás', opts: INVENTORY_OPTS, groups: ['ACCOUNTANT', 'AUDITOR'] },
  cashDesk: { label: 'Házipénztár', opts: CASH_DESK_OPTS, groups: ['ACCOUNTANT'] },
  docFormat: { label: 'Bizonylatok formája', opts: DOC_FORMAT_OPTS, groups: ['ACCOUNTANT'] },
  invoicingSoftware: { label: 'Számlázóprogram', kind: 'text', groups: ['ACCOUNTANT'] },
  switchReason: { label: 'Miért keres új könyvelőt?', opts: SWITCH_REASONS, groups: ['ACCOUNTANT'] },
  bookkeepingState: { label: 'Az eddigi könyvelés állapota', opts: BOOKKEEPING_STATE, groups: ['ACCOUNTANT', 'TAX_ADVISOR', 'AUDITOR'] },
  taxFormCode: { label: 'Adózási forma', opts: [...TAX_FORMS_SOLE, ...TAX_FORMS_COMPANY], groups: ['ACCOUNTANT', 'TAX_ADVISOR', 'AUDITOR'] },
  // Adó
  taxTasks: { label: 'A feladat típusa', opts: TAX_TASKS, multi: true, groups: ['TAX_ADVISOR'] },
  relatedParty: { label: 'Kapcsolt vállalkozás', opts: RELATED_PARTY, groups: ['TAX_ADVISOR'] },
  tpParties: { label: 'Transzferár: kapcsolt felek száma', opts: TP_PARTIES, groups: ['TAX_ADVISOR'] },
  tpTypes: { label: 'Transzferár: ügylettípusok', opts: TP_TYPES, multi: true, groups: ['TAX_ADVISOR'] },
  tpValue: { label: 'Transzferár: ügyletek éves értéke', opts: TP_VALUE, groups: ['TAX_ADVISOR'] },
  tpDocStatus: { label: 'Transzferár: dokumentáció', opts: TP_DOC_STATUS, groups: ['TAX_ADVISOR'] },
  tpBenchmark: { label: 'Transzferár: összehasonlító adatbázis-elemzés', opts: YES_NO_UNKNOWN, groups: ['TAX_ADVISOR'] },
  navDeadline: { label: 'NAV-eljárás: közelgő határidő', opts: YES_NO_UNKNOWN, groups: ['ACCOUNTANT', 'TAX_ADVISOR'] },
  navDeadlineDate: { label: 'NAV-eljárás: határidő dátuma', kind: 'date', groups: ['ACCOUNTANT', 'TAX_ADVISOR'] },
  disputedAmount: { label: 'Vitatott összeg / adókülönbözet', opts: DISPUTED_AMOUNT, groups: ['ACCOUNTANT', 'TAX_ADVISOR'] },
  taxResidency: { label: 'Adóilletőség az érintett évben', opts: RESIDENCY_OPTS, groups: ['TAX_ADVISOR'] },
  // Könyvvizsgálat
  auditEngagement: { label: 'A megbízás típusa', opts: AUDIT_ENGAGEMENT, groups: ['AUDITOR'] },
  fiscalYearEnd: { label: 'Üzleti év vége', opts: FISCAL_YEAR_END, groups: ['AUDITOR'] },
  fiscalYearEndDate: { label: 'Üzleti év vége (dátum)', kind: 'text', groups: ['AUDITOR'] },
  auditYear: { label: 'Vizsgált év', kind: 'text', groups: ['AUDITOR'] },
  auditHistory: { label: 'Előzmény', opts: AUDIT_HISTORY, groups: ['AUDITOR'] },
  priorOpinion: { label: 'Előző évi könyvvizsgálói vélemény', opts: PRIOR_OPINION, groups: ['AUDITOR'] },
  groupStatus: { label: 'Csoporthoz tartozás', opts: GROUP_STATUS, groups: ['TAX_ADVISOR', 'AUDITOR'] },
  bookkeepingBy: { label: 'Ki könyvel?', opts: BOOKKEEPING_BY, groups: ['AUDITOR'] },
  auditInventory: { label: 'Jelentős készlet', opts: AUDIT_INVENTORY, groups: ['AUDITOR'] },
  fxTransactions: { label: 'Devizás tranzakciók', opts: FX_TRANSACTIONS, groups: ['ACCOUNTANT'] },
  auditReportDue: { label: 'Mikorra kell a könyvvizsgálói jelentés', opts: AUDIT_REPORT_DUE, groups: ['AUDITOR'] },
  auditSites: { label: 'Telephelyek (készlet) száma', opts: AUDIT_SITES, groups: ['AUDITOR'] },
  // Két külön kérdés (Gábor, 2026-12-14): milyen nyelven kéri az elkészült anyagot, és milyen nyelvűek a nála lévő, inputként használandó dokumentumok.
  reportLanguage: { label: 'Az elkészült anyag (jelentés, vélemény, szerződés) nyelve', opts: DOC_LANGUAGES, groups: ['TAX_ADVISOR', 'AUDITOR', 'LAWYER'] },
  // Ügyvéd
  counterparty: { label: 'Ellenérdekű fél', opts: COUNTERPARTY, groups: ['LAWYER'] },
  legalDeadlineType: { label: 'Közelgő határidő', opts: LEGAL_DEADLINE_TYPES, groups: ['LAWYER'] },
  legalDeadlineDate: { label: 'A határidő dátuma', kind: 'date', groups: ['LAWYER'] },
  legalSide: { label: 'Melyik oldalon áll?', opts: LEGAL_SIDE, groups: ['LAWYER'] },
  legalValue: { label: 'Ügyérték / perérték', opts: LEGAL_VALUE, groups: ['LAWYER'] },
  docLanguage: { label: 'Az ügyhöz kapcsolódó, az ügyfélnél lévő dokumentumok nyelve', opts: DOC_LANGUAGES, multi: true, groups: ['TAX_ADVISOR', 'AUDITOR', 'LAWYER'] },
  procStage: { label: 'Folyamatban lévő eljárás', opts: PROC_STAGES, groups: ['TAX_ADVISOR'] },
  // Ügyvéd: cég ügyfél
  clientActivity: { label: 'Az ügyfél cég főtevékenysége', kind: 'text', groups: ['LAWYER'] },
  clientHeadcount: { label: 'Az ügyfél cég létszáma', opts: HEADCOUNT_BANDS, groups: ['LAWYER'] },
  // Ügyvéd: főterületenként
  reType: { label: 'Ingatlan típusa', opts: RE_TYPES, groups: ['LAWYER'] },
  reLoan: { label: 'Banki hitel az adásvételhez', opts: YES_NO_UNKNOWN, groups: ['LAWYER'] },
  reEncumbrance: { label: 'Terhelés az ingatlanon', opts: YES_NO_UNKNOWN, groups: ['LAWYER'] },
  foreignParty: { label: 'Külföldi fél vagy tag', opts: YES_NO_UNKNOWN, groups: ['LAWYER'] },
  coForm: { label: 'Alapítandó cég formája', opts: CO_FORMS, groups: ['LAWYER'] },
  coMembers: { label: 'Tagok száma', opts: CO_MEMBERS, groups: ['LAWYER'] },
  coApport: { label: 'Nem pénzbeli hozzájárulás (apport)', opts: YES_NO_UNKNOWN, groups: ['LAWYER'] },
  coSeatService: { label: 'Székhelyszolgáltatás kell', opts: YES_NO_UNKNOWN, groups: ['LAWYER'] },
  minorChild: { label: 'Van kiskorú gyermek', opts: YES_NO_UNKNOWN, groups: ['LAWYER'] },
  familyAgreement: { label: 'Megegyezés a felek között', opts: FAMILY_AGREEMENT, groups: ['LAWYER'] },
  estateValue: { label: 'A közös vagyon / hagyaték nagysága', opts: ASSET_VALUE, groups: ['LAWYER'] },
  employeesAffected: { label: 'Érintett munkavállalók', opts: EMPLOYEES_AFFECTED, groups: ['LAWYER'] },
  employmentLength: { label: 'A munkaviszony hossza', opts: EMPLOYMENT_LENGTH, groups: ['LAWYER'] },
  contractSize: { label: 'A szerződés terjedelme', opts: CONTRACT_SIZE, groups: ['LAWYER'] },
  contractBasis: { label: 'Egyedi vagy minta alapján', opts: CONTRACT_BASIS, groups: ['LAWYER'] },
  debtorsCount: { label: 'Adósok / követelések száma', opts: DEBTORS_COUNT, groups: ['LAWYER'] },
  legalTitle: { label: 'Meglévő határozat vagy fizetési meghagyás', opts: LEGAL_TITLE, groups: ['LAWYER'] },
  dealType: { label: 'Az ügylet típusa', opts: DEAL_TYPES, groups: ['LAWYER'] },
  targetSize: { label: 'A célcég létszáma', opts: HEADCOUNT_BANDS, groups: ['LAWYER'] },
  offenseSeverity: { label: 'Az ügy súlya', opts: OFFENSE_SEVERITY, groups: ['LAWYER'] },
};

const MAX_TEXT = 200;

/** A beküldött űrlapból csak az adott csoportnak szóló, érvényes válaszokat tartja meg (ki mit lát). */
export function pickDetails(raw: any, groupCats: string[]): Record<string, any> | null {
  const src = raw && typeof raw === 'object' ? raw : {};
  const out: Record<string, any> = {};
  for (const [key, def] of Object.entries(DETAIL_FIELDS)) {
    if (!def.groups.some((g) => groupCats.includes(g))) continue;
    const v = src[key];
    if (v === undefined || v === null || v === '') continue;
    if (def.opts) {
      const allowed = new Set(def.opts.map((x) => x.value));
      if (def.multi) {
        const arr = (Array.isArray(v) ? v : []).filter((x: any) => allowed.has(String(x)));
        if (arr.length) out[key] = arr;
      } else if (allowed.has(String(v))) out[key] = String(v);
    } else if (def.kind === 'number') {
      const n = parseInt(String(v), 10);
      if (Number.isFinite(n) && n >= 0 && n < 100000) out[key] = n;
    } else if (def.kind === 'date') {
      const d = new Date(String(v));
      if (!isNaN(d.getTime())) out[key] = d.toISOString().slice(0, 10);
    } else {
      out[key] = String(v).trim().slice(0, MAX_TEXT);
    }
  }
  return Object.keys(out).length ? out : null;
}

/** Megjelenítéshez: [felirat, érték] sorok a tárolt details objektumból. */
export function detailRows(details: any): { label: string; value: string }[] {
  if (!details || typeof details !== 'object') return [];
  const rows: { label: string; value: string }[] = [];
  for (const [key, def] of Object.entries(DETAIL_FIELDS)) {
    const v = details[key];
    if (v === undefined || v === null || v === '') continue;
    const lab = (x: any) => def.opts?.find((o2) => o2.value === String(x))?.label ?? String(x);
    let value: string;
    if (Array.isArray(v)) value = v.map(lab).join(', ');
    else if (def.kind === 'date') value = new Date(v).toLocaleDateString('hu-HU', { year: 'numeric', month: 'long', day: 'numeric' });
    else value = lab(v);
    rows.push({ label: def.label, value });
  }
  return rows;
}

// ---- Ajánlattételi határidő: munkanapok ----
function easterSunday(y: number): Date {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(y, month - 1, day));
}
const ymd = (d: Date) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;

/** Magyar munkaszüneti napok (az áthelyezett munkanapokat nem kezeli). */
export function huHolidays(y: number): Set<string> {
  const fixed = ['01-01', '03-15', '05-01', '08-20', '10-23', '11-01', '12-24', '12-25', '12-26'].map((md) => `${y}-${md}`);
  const e = easterSunday(y);
  const rel = (n: number) => ymd(new Date(e.getTime() + n * 864e5));
  return new Set([...fixed, rel(-2), rel(1), rel(50)]); // nagypéntek, húsvéthétfő, pünkösdhétfő
}

/** Munkanap-e (budapesti naptári nap szerint, a dátum UTC-éjfélként értelmezve). */
export function isWorkday(d: Date): boolean {
  const day = d.getUTCDay();
  if (day === 0 || day === 6) return false;
  return !huHolidays(d.getUTCFullYear()).has(ymd(d));
}

/** A mai budapesti naptári nap, UTC-éjfélként. */
export function todayBudapest(now = new Date()): Date {
  const s = now.toLocaleDateString('sv-SE', { timeZone: 'Europe/Budapest' }); // YYYY-MM-DD
  return new Date(`${s}T00:00:00Z`);
}

/** n munkanappal későbbi nap (a mai nap nem számít). */
export function addWorkdays(from: Date, n: number): Date {
  const d = new Date(from);
  let left = n;
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (isWorkday(d)) left--;
  }
  return d;
}

export const DEADLINE_MIN_WORKDAYS = 3;
export const DEADLINE_URGENT_MIN_WORKDAYS = 1;
export const DEADLINE_DEFAULT_WORKDAYS = 5;
export const DEADLINE_MAX_DAYS = 14;

/** A választható ajánlattételi határidő tartománya (naptári napok, UTC-éjfélként). */
export function deadlineRange(urgent: boolean, now = new Date()) {
  const today = todayBudapest(now);
  const min = addWorkdays(today, urgent ? DEADLINE_URGENT_MIN_WORKDAYS : DEADLINE_MIN_WORKDAYS);
  const max = new Date(today.getTime() + DEADLINE_MAX_DAYS * 864e5);
  return { min, max, suggested: addWorkdays(today, DEADLINE_DEFAULT_WORKDAYS) };
}

/** Szerveroldali ellenőrzés: a határidő a megengedett tartományba esik-e. A dátum budapesti naptári napja számít. */
export function deadlineError(deadlineIso: string | null | undefined, urgent: boolean, now = new Date()): string | null {
  if (!deadlineIso) return 'Kérjük, adja meg az ajánlattételi határidőt.';
  const d = new Date(deadlineIso);
  if (isNaN(d.getTime())) return 'Érvénytelen határidő.';
  const day = todayBudapest(d);
  const { min, max } = deadlineRange(urgent, now);
  if (day < min) return urgent ? 'Sürgős kérésnél a határidő legalább 1 munkanap.' : 'Az ajánlattételi határidő legalább 3 munkanap.';
  if (day > max) return 'Az ajánlattételi határidő legfeljebb 14 nap.';
  return null;
}
