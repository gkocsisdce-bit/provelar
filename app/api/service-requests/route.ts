export const dynamic = 'force-dynamic';

import { sanitizeSource } from '@/lib/traffic-source';
import { deadlineError, pickDetails, TAX_FORMS_COMPANY, TAX_FORMS_SOLE } from '@/lib/request-details';
import { cleanLawyerSubs, lawyerAnswersMissing, lawyerArea, pickLawyerDetails, FORMATION_SUB } from '@/lib/lawyer-tree';
const taxFormLabel = (code: unknown): string | null =>
  [...TAX_FORMS_SOLE, ...TAX_FORMS_COMPANY].find((t) => t.value === code && t.value !== 'ADVICE')?.label ?? (code === 'ADVICE' ? 'Még nem döntött, tanácsot kér' : null);
import { clientTextsContactError } from '@/lib/contact-filter';
import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { COOPERATION_BY_BRANCH } from '@/lib/constants';
import { isRequestExpired } from '@/lib/deadline';
import { notifyMatchingProfessionals, type MatchableRequest } from '@/lib/matching';
import { requesterView, attachProviderExtras } from '@/lib/request-views';
import { getCurrentMarket, getMarketConfig, isMarketCode, requestLanguagesFor } from '@/lib/markets';
import { DELIVERY_LOG_START, isEligible, requestSegment } from '@/lib/eligibility';
import { isKnownCity } from '@/lib/geo';
import { geoFromBody } from '@/lib/match-preview';
import { formKeyFor } from '@/lib/forms/registry';
import { isKnownCounty, isValidInvite, requestGateError } from '@/lib/launch';

const FEE_ENUM = ['HOURLY', 'MONTHLY', 'YEARLY', 'PROJECT', 'PERCENTAGE', 'ADVISOR_SUGGESTED', 'SUCCESS_PARTIAL'];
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

    // Megyénkénti indulás: zárt megyéből (meghívó nélkül) még nem lehet kérést feladni.
    const gateError = await requestGateError(body, (session.user as any).role === 'ADMIN');
    if (gateError) return NextResponse.json({ error: gateError }, { status: 403 });
    const viaInvite = await isValidInvite(body.invite);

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

    const cats: string[] = Array.isArray(body.categories) ? body.categories : [];
    if (!cats.length) {
      return NextResponse.json({ error: 'Kérjük, válasszon legalább egy szakterületet.' }, { status: 400 });
    }
    const hasAcc = cats.includes('ACCOUNTANT');
    const hasTax = cats.includes('TAX_ADVISOR');
    const hasAud = cats.includes('AUDITOR');
    const hasLaw = cats.includes('LAWYER');
    // Induló Kft/Bt ágon felkínált cégalapítási ügyvéd (külön kérés/lista).
    const wantsLawyerFormation = body.wantsLawyerFormation === true || body.wantsLawyerFormation === 'yes';

    // Sürgős: csak NAV-ügynél vagy ügyvédi kérésnél választható; ekkor 1 munkanap a legrövidebb határidő.
    const rawDetails = body.details && typeof body.details === 'object' ? body.details : {};
    const navCase = body.navProcedure === 'yes' || (Array.isArray(rawDetails.taxTasks) && rawDetails.taxTasks.includes('NAV'));
    const urgent = body.urgent === true && (hasLaw || navCase);
    const clientSegment = requestSegment(body);
    const dlErr = deadlineError(body.deadline, urgent);
    if (dlErr) return NextResponse.json({ error: dlErr }, { status: 400 });

    // Ügyvédi kérés: terület, alterület(ek) és az alterületek kötelező kérdései.
    const lawyerSubs = cleanLawyerSubs(body.legalSubAreas);
    if (hasLaw) {
      if (!lawyerArea(body.legalArea)) return NextResponse.json({ error: 'Kérjük, válassza ki a jogi ügy területét.' }, { status: 400 });
      if (body.legalArea !== 'OTHER' && lawyerSubs.length === 0) return NextResponse.json({ error: 'Kérjük, jelölje meg, milyen ügyről van szó.' }, { status: 400 });
      if (lawyerAnswersMissing(rawDetails, lawyerSubs)) return NextResponse.json({ error: 'Kérjük, válaszoljon az ügyre vonatkozó kötelező kérdésekre.' }, { status: 400 });
    }

    // Elérés: online (országos) vagy személyes (az ügyfél települése + legnagyobb távolság, légvonal).
    // Személyes kérésnél a település kötelező és ismertnek kell lennie, különben a távolság nem számolható.
    if (body.remoteAccepted !== 'online' && body.remoteAccepted !== 'in_person') {
      return NextResponse.json({ error: 'Kérjük, válassza ki az együttműködés formáját (online vagy személyes).' }, { status: 400 });
    }
    const contactErr = clientTextsContactError(body);
    if (contactErr) return NextResponse.json({ error: contactErr }, { status: 400 });
    if (body.remoteAccepted === 'in_person' && !isKnownCity(body.officeLocation)) {
      return NextResponse.json({ error: 'Személyes együttműködésnél kérjük, válassza ki a települését a listából.' }, { status: 400 });
    }
    const geo = geoFromBody(body);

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
      clientCounty: isKnownCounty(body.launchCounty) ? body.launchCounty : null,
      viaInvite,
      subCategories: body.subCategories ?? [],
      geoScope: geo.geoScope,
      geoCounties: geo.geoCounties,
      geoCities: geo.geoCities,
      maxDistanceKm: geo.maxDistanceKm,
      deadline: body.deadline ? new Date(body.deadline) : null,
      reportDeadline: body.reportDeadline ? new Date(body.reportDeadline) : null,
      entityType: body.entityType || null,
      hasTaxNumber: body.hasTaxNumber === true ? true : body.hasTaxNumber === false ? false : null,
      crossBorder: body.crossBorder === 'yes' ? true : body.crossBorder === 'no' ? false : null,
      crossBorderCountries: body.crossBorderCountries || null,
    };

    const accountingFields: any = {
      isExisting: body.isExisting === 'existing' ? true : body.isExisting === 'starting' ? false : null,
      // Az adószám csak akkor megy ki, ha az ügyfél kifejezetten megosztja (az adószámból a cég azonosítható).
      taxNumber: body.shareTaxNumber === true ? (String(body.taxNumber || '').trim().slice(0, 20) || null) : null,
      mainActivity: body.mainActivity || null,
      companyForm: body.companyForm || null,
      isMainJob: body.isMainJob === 'main' ? true : body.isMainJob === 'side' ? false : null,
      officeLocation: body.officeLocation || null,
      revenue: body.revenue || null,
      employeeCount: body.employeeCount ? parseInt(body.employeeCount) : null,
      taxForm: taxFormLabel(rawDetails.taxFormCode) || body.taxForm || null,
      isVatPayer: body.isVatPayer === 'yes' ? true : body.isVatPayer === 'no' ? false : null,
      vatType: body.vatType || null,
      bankAccounts: body.bankAccounts ? parseInt(body.bankAccounts) : null,
      hasCar: body.hasCar === 'yes' ? true : body.hasCar === 'no' ? false : null,
      auditRequired: body.auditRequired === 'yes' ? true : body.auditRequired === 'no' ? false : null,
      euSales: body.euSales === 'yes' ? true : body.euSales === 'no' ? false : null,
      euPurchases: body.euPurchases === 'yes' ? true : body.euPurchases === 'no' ? false : null,
      nonEuSales: body.nonEuSales === 'yes' ? true : body.nonEuSales === 'no' ? false : null,
      nonEuPurchases: body.nonEuPurchases === 'yes' ? true : body.nonEuPurchases === 'no' ? false : null,
      bookkeepingOrdered: rawDetails.bookkeepingState === 'UP_TO_DATE' ? true : rawDetails.bookkeepingState === 'BEHIND' ? false
        : body.bookkeepingOrdered === 'yes' ? true : body.bookkeepingOrdered === 'no' ? false : null,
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
        details: (g.lawyer ? { ...(pickDetails(rawDetails, g.categories) ?? {}), ...pickLawyerDetails(rawDetails, g.legalSubArea === 'COMPANY_LAW' ? [] : lawyerSubs) } : pickDetails(rawDetails, g.categories)) ?? undefined,
        urgent,
        detailed: body.formMode === 'full',
        clientSegment,
      };
      if (g.lawyer) {
        data.clientType = body.clientType || (wantsLawyerFormation ? 'BUSINESS' : null);
        data.legalArea = g.legalSubArea === 'COMPANY_LAW' ? 'COMPANY_LAW' : (lawyerArea(body.legalArea) ? body.legalArea : null);
        data.legalSubArea = g.legalSubArea === 'COMPANY_LAW' ? FORMATION_SUB : (lawyerSubs[0] ?? null);
        data.legalSubAreas = g.legalSubArea === 'COMPANY_LAW' ? [FORMATION_SUB] : lawyerSubs;
        data.caseValue = caseValueCombined;
        data.ongoingProcedure = body.ongoingProcedure || null;
        // Távolságalapú párosításhoz az ügyvédi igénynél is eltároljuk a kiindulópontot és az együttműködés formáját.
        data.officeLocation = body.officeLocation || null;
        data.remoteAccepted = body.remoteAccepted || null;
        // A megosztott adószám az ügyvédhez is eljut (összeférhetetlenség-vizsgálat, cégkivonat).
        data.taxNumber = accountingFields.taxNumber;
      } else if (g.categories.length === 1 && g.categories[0] === 'AUDITOR') {
        // Könyvvizsgáló: cégadatok, adózási forma, ÁFA és a könyvelés állapota igen; a NAV-eljárás, a visszamenőleges könyvelés és az adónemek nem (Gábor táblája, 2026-12-14).
        const { navProcedure, navProcedureType, navProcedureDesc, retroactive, retroactiveFrom, taxTypes, ...auditFields } = accountingFields;
        Object.assign(data, auditFields);
      } else {
        Object.assign(data, accountingFields);
      }
      data.source = sanitizeSource(body.source);
      const sr = await prisma.serviceRequest.create({ data });
      createdIds.push(sr.id);
      // A teljes, mentett kérés megy a párosításba (ügyfélkör, ügyvédi ügytípus, elérés – mind ugyanabból).
      createdReqs.push({ ...(sr as any), categories: g.categories, clientSegment });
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
      return NextResponse.json(await requesterView(userId));
    }

    if (role === 'ADMIN') {
      const requests = await prisma.serviceRequest.findMany({
        // Az ajánlatok tartalma és ára az adminban alapból rejtett (függetlenségi szabályzat): csak metaadat.
        include: { user: { select: { name: true, email: true } }, offers: { select: { id: true, status: true, createdAt: true, professionalId: true } } },
        orderBy: { createdAt: 'desc' },
      });
      return NextResponse.json(requests);
    }

    if (role === 'CLIENT') {
      return NextResponse.json(await requesterView(userId));
    }

    // Professional: get matching requests
    const professional = await prisma.professional.findUnique({
      where: { userId },
      include: { categories: true },
    });
    if (!professional) {
      return NextResponse.json([]);
    }
    // Jóváhagyás előtt a szolgáltató nem lát új ajánlatkérést (Gábor, 2027-01-02): ajánlatot úgysem adhat,
    // és egy kitalált adatokkal regisztrált fiók se lásson bele az ügyfelek igényeibe. Aki már adott ajánlatot
    // (pl. profilmódosítás miatt újra ellenőrzés alatt áll), a saját ajánlatos kéréseit továbbra is látja.
    const validated = professional.status === 'VALIDATED';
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
        offers: { where: { professionalId: professional.id } },
        deliveries: { where: { professionalId: professional.id } },
        _count: { select: { deliveries: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    const filtered = requests.filter((r: any) => {
      // Ha a szolgáltató már adott ajánlatot, mindig láthatja (az eredmény megtekintéséhez).
      if ((r.offers ?? []).length > 0) return true;
      if (!validated) return false;
      // Lejárt megkeresés (határidő napján 16:00 után) nem jelenik meg aktív, még ajánlható elemként.
      if (r.status === 'EXPIRED' || r.status === 'CLOSED' || isRequestExpired(r.deadline, r.extendedDeadline)) return false;
      // Az értesítéskor rögzített kiküldés dönt: csak az látja, akihez a kérés eljutott (a későbbi beállításváltás nem írja át).
      if ((r.deliveries ?? []).length > 0) return true;
      // A kiküldési napló előtti, régi kérések: a közös szabály (lib/eligibility) szerint. Újabb kérést csak az lát,
      // akihez kiküldtük; amelyik senkihez nem jutott el, arról az admin-riasztás szól (Gábor, 2027-01-02).
      if ((r._count?.deliveries ?? 0) === 0 && new Date(r.createdAt).getTime() < DELIVERY_LOG_START) return isEligible(r, professional);
      return false;
    });
    // Névtelenítés, kiegészítések, saját beszélgetés (lib/request-views.ts).
    return NextResponse.json(await attachProviderExtras(filtered, professional.id));
  } catch (error: any) {
    console.error('Service request fetch error:', error);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
