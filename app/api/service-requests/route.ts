export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { COOPERATION_BY_BRANCH } from '@/lib/constants';
import { isRequestExpired } from '@/lib/deadline';
import { notifyMatchingProfessionals, type MatchableRequest } from '@/lib/matching';
import { fileUrl } from '@/lib/storage';
import { getCurrentMarket, getMarketConfig, isMarketCode, requestLanguagesFor } from '@/lib/markets';
import { isEligible } from '@/lib/eligibility';
import { formKeyFor } from '@/lib/forms/registry';

// Az ügyfélnek visszaadott ajánlatokhoz hozzáfűzi a szolgáltató publikus logó-URL-jét.
async function withOfferProfiles<T>(r: T): Promise<T> {
  const req: any = r;
  if (Array.isArray(req?.offers)) {
    req.offers = await Promise.all(
      req.offers.map(async (o: any) => {
        const prof = o?.professional;
        if (prof?.logoPath && prof?.logoIsPublic) {
          try {
            prof.logoUrl = fileUrl(prof.logoPath);
          } catch {
            prof.logoUrl = null;
          }
        }
        return o;
      }),
    );
  }
  return req;
}

// A tárolt státuszt effektív státuszra képezi: ha a megkeresés a 16:00-os zárás után van,
// akkor ACTIVE/EXTENDED helyett EXPIRED-ként jelenik meg (még mielőtt a napi automatizmus átírná).
function withEffectiveStatus<T extends { status: string; deadline: Date | null; extendedDeadline: Date | null }>(r: T): T {
  if ((r.status === 'ACTIVE' || r.status === 'EXTENDED') && isRequestExpired(r.deadline, r.extendedDeadline)) {
    return { ...r, status: 'EXPIRED' };
  }
  return r;
}

// Az ajánlatlistában csak a nyilvános szolgáltatói adatok mennek ki. Az elérhetőséget (e-mail, telefon)
// az ügyfél az ajánlat megnyitásakor kapja meg (/api/offers/[id]/read); jelszóhash és tokenek soha.
const OFFER_PROFESSIONAL_PUBLIC = {
  select: {
    id: true,
    companyName: true,
    logoPath: true,
    logoIsPublic: true,
    introText: true,
    website: true,
    isVatPayer: true,
    user: { select: { name: true } },
  },
} as const;

const FEE_ENUM = ['HOURLY', 'MONTHLY', 'YEARLY', 'PROJECT', 'PERCENTAGE', 'ADVISOR_SUGGESTED'];
const COOP_ENUM = ['CONTINUOUS', 'ONE_TIME', 'UNKNOWN'];

export async function POST(request: Request) {
  try {
    const market = await getCurrentMarket();
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    }
    const userId = (session.user as any).id;
    const body = await request.json();

    // Célország és nyelv. Kérésenként pontosan egy célország; alapértelmezés a felület piaca.
    // Más ország csak akkor választható, ha az él és fogad határon átnyúló kérést.
    const targetCountry: string = isMarketCode(body.targetCountry) ? body.targetCountry : market.code;
    const target = getMarketConfig(targetCountry);
    if (!target.live) {
      return NextResponse.json({ error: 'Ebbe az országba még nem lehet kérést feladni' }, { status: 400 });
    }
    if (targetCountry !== market.code && !target.acceptsCrossBorder) {
      return NextResponse.json({ error: 'Ebbe az országba még nem lehet határon átnyúló kérést feladni' }, { status: 400 });
    }
    const allowedLanguages = requestLanguagesFor(targetCountry);
    const language: string = allowedLanguages.includes(body.language) ? body.language : target.language;
    const requesterType = (session.user as any).role === 'PROFESSIONAL' ? 'PROFESSIONAL' : 'CLIENT';

    // Csak megerősített emailű ügyfél megkeresése megy élesre és kerül kiküldésre.
    // Megerősítésig DRAFT állapotban vár, és a megerősítéskor aktiválódik.
    const requester = await prisma.user.findUnique({ where: { id: userId }, select: { emailVerified: true } });
    const verified = !!requester?.emailVerified;

    const cats: string[] = body.categories ?? [];
    const hasAcc = cats.includes('ACCOUNTANT');
    const hasTax = cats.includes('TAX_ADVISOR');
    const hasAud = cats.includes('AUDITOR');
    const hasLaw = cats.includes('LAWYER');
    // Induló Kft/Bt ágon felkínált cégalapítási ügyvéd (külön kérés/lista).
    const wantsLawyerFormation = body.wantsLawyerFormation === true || body.wantsLawyerFormation === 'yes';

    // Egy beküldésből származó kérések összekötése.
    const batchId = (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`);

    // Ügyérték összefűzése a mértékegységgel (egy String oszlop).
    const caseValueCombined = body.caseValue
      ? `${String(body.caseValue).trim()} ${body.caseValueUnit || ''}`.trim()
      : null;

    // Közös mezők minden kéréshez.
    const base: any = {
      userId,
      status: verified ? 'ACTIVE' : 'DRAFT',
      batchId,
      subCategories: body.subCategories ?? [],
      geoScope: body.remoteAccepted === 'online' ? 'NATIONAL' : (body.geoScope || 'NATIONAL'),
      geoCounties: body.remoteAccepted === 'online' ? [] : (body.geoCounties ?? []),
      geoCities: body.remoteAccepted === 'online' ? [] : (body.geoCities ? body.geoCities.split(',').map((c: string) => c.trim()) : []),
      maxDistanceKm: (body.remoteAccepted !== 'online' && body.geoScope === 'DISTANCE' && body.maxDistanceKm) ? parseInt(body.maxDistanceKm) : null,
      deadline: body.deadline ? new Date(body.deadline) : null,
      reportDeadline: body.reportDeadline ? new Date(body.reportDeadline) : null,
      entityType: body.entityType || null,
      hasTaxNumber: body.hasTaxNumber === true ? true : body.hasTaxNumber === false ? false : null,
      crossBorder: body.crossBorder === 'yes' ? true : body.crossBorder === 'no' ? false : null,
      crossBorderCountries: body.crossBorderCountries || null,
    };

    const accountingFields: any = {
      isExisting: body.isExisting === 'existing' ? true : body.isExisting === 'starting' ? false : null,
      taxNumber: body.taxNumber || null,
      mainActivity: body.mainActivity || null,
      companyForm: body.companyForm || null,
      isMainJob: body.isMainJob === 'main' ? true : body.isMainJob === 'side' ? false : null,
      officeLocation: body.officeLocation || null,
      revenue: body.revenue || null,
      employeeCount: body.employeeCount ? parseInt(body.employeeCount) : null,
      taxForm: body.taxForm || null,
      isVatPayer: body.isVatPayer === 'yes' ? true : body.isVatPayer === 'no' ? false : null,
      vatType: body.vatType || null,
      bankAccounts: body.bankAccounts ? parseInt(body.bankAccounts) : null,
      hasCar: body.hasCar === 'yes' ? true : body.hasCar === 'no' ? false : null,
      auditRequired: body.auditRequired === 'yes' ? true : body.auditRequired === 'no' ? false : null,
      euSales: body.euSales === 'yes' ? true : body.euSales === 'no' ? false : null,
      euPurchases: body.euPurchases === 'yes' ? true : body.euPurchases === 'no' ? false : null,
      nonEuSales: body.nonEuSales === 'yes' ? true : body.nonEuSales === 'no' ? false : null,
      nonEuPurchases: body.nonEuPurchases === 'yes' ? true : body.nonEuPurchases === 'no' ? false : null,
      bookkeepingOrdered: body.bookkeepingOrdered === 'yes' ? true : body.bookkeepingOrdered === 'no' ? false : null,
      retroactive: body.retroactive === 'yes' ? true : body.retroactive === 'no' ? false : null,
      retroactiveFrom: body.retroactiveFrom || null,
      neededFrom: body.neededFrom || null,
      navProcedure: body.navProcedure === 'yes' ? true : body.navProcedure === 'no' ? false : null,
      navProcedureType: body.navProcedure === 'yes' ? (body.navProcedureType || null) : null,
      navProcedureDesc: body.navProcedure === 'yes' ? (body.navProcedureDesc || null) : null,
      balanceSheetTotal: body.balanceSheetTotal || null,
      accountingStandard: body.accountingStandard || null,
      taxTypes: Array.isArray(body.taxTypes) ? body.taxTypes : [],
      auditServices: Array.isArray(body.auditServices) ? body.auditServices : [],
      caseValue: caseValueCombined,
      remoteAccepted: body.remoteAccepted || null,
    };

    // Szakterületenkénti együttműködés + díjtípus (vissza-kompatibilis a régi egyetlen értékkel).
    const coopByBranch: Record<string, string> = body.coopByBranch ?? {};
    const feeByBranch: Record<string, string> = body.feeByBranch ?? {};
    const coopBucket = (branch: string, optValue: string): string => {
      const list = COOPERATION_BY_BRANCH[branch];
      if (list) return list.find((o) => o.value === optValue)?.coop || 'UNKNOWN';
      return COOP_ENUM.includes(optValue) ? optValue : 'UNKNOWN';
    };
    const feeEnum = (code: string): string => (FEE_ENUM.includes(code) ? code : 'MONTHLY');
    const coopFeeForGroup = (groupCats: string[]) => {
      const primary = groupCats.find((c) => coopByBranch[c]) ?? groupCats[0];
      const opt = coopByBranch[primary] ?? body.cooperationOption ?? null;
      const fee = feeByBranch[primary] ?? body.feeType ?? 'MONTHLY';
      let feesByBranch: string | null = null;
      if (groupCats.length > 1) {
        const perBranch: Record<string, any> = {};
        for (const c of groupCats) {
          const co = coopByBranch[c] ?? null;
          perBranch[c] = {
            cooperationOption: co,
            cooperationType: co ? coopBucket(c, co) : 'UNKNOWN',
            feeType: feeEnum(feeByBranch[c] ?? 'MONTHLY'),
          };
        }
        feesByBranch = JSON.stringify(perBranch);
      }
      return {
        cooperationType: opt ? coopBucket(primary, opt) : (body.cooperationType || 'UNKNOWN'),
        cooperationOption: opt,
        feeType: feeEnum(fee),
        feesByBranch,
      };
    };

    // Igény szétbontása területenként, külön összehasonlítható listákhoz.
    const accTaxDesc = body.descAccountingTax || body.description || '';
    const groups: { categories: string[]; formType: string; description: string; lawyer?: boolean; legalSubArea?: string }[] = [];

    if (hasAcc && hasTax) {
      // Közös könyvelés+adótanácsadás kérés (alkalmassági AND a párosításnál).
      groups.push({ categories: ['ACCOUNTANT', 'TAX_ADVISOR'], formType: 'ACCOUNTING', description: accTaxDesc });
    } else if (hasAcc) {
      groups.push({ categories: ['ACCOUNTANT'], formType: 'ACCOUNTING', description: accTaxDesc });
    } else if (hasTax) {
      groups.push({ categories: ['TAX_ADVISOR'], formType: 'ACCOUNTING', description: accTaxDesc });
    }
    if (hasAud) {
      groups.push({ categories: ['AUDITOR'], formType: 'ACCOUNTING', description: body.descAuditor || body.description || '' });
    }
    if (hasLaw) {
      groups.push({ categories: ['LAWYER'], formType: 'LAWYER', description: body.lawyerDescription || body.description || '', lawyer: true, legalSubArea: body.legalSubArea || null });
    }
    // Induló Kft/Bt cégalapítási ügyvéd – külön kérés, csak ha még nincs külön ügyvédi kérés.
    if (wantsLawyerFormation && !hasLaw) {
      groups.push({
        categories: ['LAWYER'],
        formType: 'LAWYER',
        description: body.lawyerFormationDescription || 'Cégalapításhoz ügyvédi közreműködést keresek.',
        lawyer: true,
        legalSubArea: 'COMPANY_LAW',
      });
    }

    // Védőháló: ha valamiért nincs csoport, az eredeti kategóriákból egy kérés.
    if (groups.length === 0) {
      groups.push({ categories: cats, formType: 'ACCOUNTING', description: body.description || '' });
    }

    const createdIds: string[] = [];
    const createdReqs: MatchableRequest[] = [];
    for (const g of groups) {
      const cf = coopFeeForGroup(g.categories);
      const data: any = {
        targetCountry,
        originMarket: market.code,
        language,
        requesterType,
        currency: target.currency,
        formKey: formKeyFor(targetCountry, g.formType),
        ...base,
        formType: g.formType,
        categories: g.categories,
        description: g.description,
        cooperationType: cf.cooperationType,
        cooperationOption: cf.cooperationOption,
        feeType: cf.feeType,
        feesByBranch: cf.feesByBranch,
      };
      if (g.lawyer) {
        data.clientType = body.clientType || (wantsLawyerFormation ? 'BUSINESS' : null);
        data.legalArea = body.legalArea || (g.legalSubArea === 'COMPANY_LAW' ? 'BUSINESS' : null);
        data.legalSubArea = g.legalSubArea || (Array.isArray(body.legalSubAreas) ? body.legalSubAreas[0] : null) || null;
        data.legalSubAreas = g.legalSubArea === 'COMPANY_LAW' ? ['COMPANY_LAW'] : (Array.isArray(body.legalSubAreas) ? body.legalSubAreas : []);
        data.caseValue = caseValueCombined;
        data.ongoingProcedure = body.ongoingProcedure || null;
        // Távolságalapú párosításhoz az ügyvédi igénynél is eltároljuk a kiindulópontot és az együttműködés formáját.
        data.officeLocation = body.officeLocation || null;
        data.remoteAccepted = body.remoteAccepted || null;
      } else {
        Object.assign(data, accountingFields);
      }
      const sr = await prisma.serviceRequest.create({ data });
      createdIds.push(sr.id);
      createdReqs.push({
        targetCountry,
        originMarket: market.code,
        language,
        categories: g.categories,
        remoteAccepted: sr.remoteAccepted ?? body.remoteAccepted ?? null,
        geoScope: sr.geoScope,
        geoCounties: sr.geoCounties,
        geoCities: sr.geoCities,
        maxDistanceKm: sr.maxDistanceKm,
        officeLocation: sr.officeLocation ?? body.officeLocation ?? null,
      });
      await logAudit({
        action: 'SERVICE_REQUEST_CREATED',
        entityType: 'ServiceRequest',
        entityId: sr.id,
        userId,
      });
    }

    // Szolgáltatók értesítése: új, a szakterületükhöz illő megkeresés.
    // Csak megerősített emailű ügyfél megkeresését küldjük ki azonnal;
    // megerősítetlennél a DRAFT megkeresés az email-megerősítéskor aktiválódik és akkor megy ki.
    if (verified) {
      await notifyMatchingProfessionals(createdReqs, userId);
    }

    return NextResponse.json({ success: true, ids: createdIds, batchId, count: createdIds.length, pending: !verified });
  } catch (error: any) {
    console.error('Service request creation error:', error);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    }
    const userId = (session.user as any).id;
    const role = (session.user as any).role;
    const mine = new URL(request.url).searchParams.get('mine') === '1';

    // Saját leadott keresések (ügyfélként vagy szolgáltatóként is indíthat igényt).
    if (mine) {
      const requests = await prisma.serviceRequest.findMany({
        where: { userId },
        include: { offers: { include: { professional: OFFER_PROFESSIONAL_PUBLIC } } },
        orderBy: { createdAt: 'desc' },
      });
      return NextResponse.json(await Promise.all(requests.map((r) => withOfferProfiles(withEffectiveStatus(r)))));
    }

    if (role === 'ADMIN') {
      const requests = await prisma.serviceRequest.findMany({
        include: { user: { select: { name: true, email: true } }, offers: true },
        orderBy: { createdAt: 'desc' },
      });
      return NextResponse.json(requests);
    }

    if (role === 'CLIENT') {
      const requests = await prisma.serviceRequest.findMany({
        where: { userId },
        include: { offers: { include: { professional: OFFER_PROFESSIONAL_PUBLIC } } },
        orderBy: { createdAt: 'desc' },
      });
      return NextResponse.json(await Promise.all(requests.map((r) => withOfferProfiles(withEffectiveStatus(r)))));
    }

    // Professional: get matching requests
    const professional = await prisma.professional.findUnique({
      where: { userId },
      include: { categories: true },
    });
    if (!professional) {
      return NextResponse.json([]);
    }
    const profCategories = professional.categories?.map((c: any) => c.category) ?? [];
    const requests = await prisma.serviceRequest.findMany({
      where: {
        // Önkizárás: a saját indított igény soha nem jelenhet meg a címzettek között.
        userId: { not: userId },
        OR: [
          // Nyílt, még ajánlható megkeresések a szolgáltató országában és szakterületén
          // (a többi feltételt – nyelv, határon átnyúló kérés, terület – lent az isEligible nézi).
          { status: { in: ['ACTIVE', 'EXTENDED'] }, targetCountry: professional.country, categories: { hasSome: profCategories } },
          // Lezárt/korábbi megkeresések, ahol a szolgáltató már adott ajánlatot (kimenet láthatósága).
          { offers: { some: { professionalId: professional.id } } },
        ],
      },
      include: {
        user: { select: { name: true } },
        offers: { where: { professionalId: professional.id } },
      },
      orderBy: { createdAt: 'desc' },
    });
    const filtered = requests.filter((r: any) => {
      // Ha a szolgáltató már adott ajánlatot, mindig láthatja (az eredmény megtekintéséhez).
      if ((r.offers ?? []).length > 0) return true;
      // Lejárt megkeresés (határidő napján 16:00 után) nem jelenik meg aktív, még ajánlható elemként.
      if (r.status === 'EXPIRED' || r.status === 'CLOSED' || isRequestExpired(r.deadline, r.extendedDeadline)) return false;
      // Közös szabály (lib/eligibility): célország, szakterület, nyelv, határon átnyúló kérés, terület.
      return isEligible(r, professional);
    });
    // Az ügyfél neve csak akkor látszik a szolgáltatónak, ha az ügyfél az ő ajánlatát elfogadta
    // (addig az ügyfél névtelen – ezt ígérjük a főoldalon is).
    return NextResponse.json(
      filtered.map((r: any) => {
        const out: any = withEffectiveStatus(r);
        const accepted = (r.offers ?? []).some((o: any) => o.status === 'ACCEPTED');
        if (!accepted) out.user = null;
        return out;
      }),
    );
  } catch (error: any) {
    console.error('Service request fetch error:', error);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
