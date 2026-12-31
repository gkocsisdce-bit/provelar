export const dynamic = 'force-dynamic';

import { findCredentialType } from '@/lib/credentials';
import { NextResponse } from 'next/server';
import { BLOCKED_PROVIDER_MESSAGE, isBlockedProvider } from '@/lib/provider-blocklist';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { effectiveSubscriptionStatus } from '@/lib/subscription';
import { attachReferral } from '@/lib/referrals';
import { getAdminEmails } from '@/lib/admin-notify';
import { sendNotificationEmail } from '@/lib/notifications';
import { BRAND_NAME } from '@/lib/brand';
import { getMarketConfig, LANGUAGE_OPTIONS } from '@/lib/markets';
import { isOwnKey } from '@/lib/storage';
import { extrasToDb, profileExtrasError } from '@/lib/profile-options';
import { cleanRadius, founderPriceActive, monthKey } from '@/lib/pricing';

export async function PUT(request: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    }
    const userId = (session.user as any).id;
    const body = await request.json();

    const professional = await prisma.professional.findUnique({
      where: { userId },
      include: { categories: true, licenses: true },
    });
    if (!professional) {
      return NextResponse.json({ error: 'Nem található szolgáltatói profil' }, { status: 404 });
    }
    if (isBlockedProvider({ email: (session.user as any).email, taxNumber: body.taxNumber || professional.taxNumber })) {
      return NextResponse.json({ error: BLOCKED_PROVIDER_MESSAGE }, { status: 403 });
    }

    // Jóváhagyott szolgáltatónál a szakterület vagy az engedélyek módosítása új admin-ellenőrzést igényel,
    // különben jóváhagyás nélkül vehetne fel új szakterületet (pl. ügyvédet) és adhatna rá ajánlatot.
    const norm = (arr: string[]) => [...arr].sort().join('|');
    const oldCats = norm((professional.categories ?? []).map((c: any) => c.category));
    const newCats = Array.isArray(body.categories) ? norm(body.categories) : oldCats;
    const licKey = (l: any) => `${l.licenseType}#${String(l.licenseNumber ?? '').trim()}#${String(l.responsiblePerson ?? '').trim()}`;
    const oldLics = norm((professional.licenses ?? []).map(licKey));
    const newLics = Array.isArray(body.licenses) && body.licenses.length > 0
      ? norm(body.licenses.filter((l: any) => l.licenseType && l.licenseNumber).map(licKey))
      : oldLics;
    const needsRevalidation = professional.status === 'VALIDATED' && (oldCats !== newCats || oldLics !== newLics);

    // Névtelen szakmai profil és felelősségbiztosítás (könyvvizsgálónál, ügyvédnél kötelező).
    const cats: string[] = Array.isArray(body.categories) ? body.categories : (professional.categories ?? []).map((c: any) => c.category);
    const extrasErr = profileExtrasError(body, cats);
    if (extrasErr) return NextResponse.json({ error: extrasErr }, { status: 400 });
    const extras = extrasToDb(body, cats);
    const expiryChanged = (extras.insuranceExpiry?.getTime() ?? 0) !== (professional.insuranceExpiry?.getTime() ?? 0);

    // Elérés: online (országos) és/vagy személyes körzet a székhelytől. Legalább az egyik kell.
    const acceptsOnline = typeof body.acceptsOnline === 'boolean' ? body.acceptsOnline : professional.acceptsOnline;
    const radius = body.inPersonRadiusKm !== undefined ? cleanRadius(body.inPersonRadiusKm) : professional.inPersonRadiusKm;
    if (radius === null) return NextResponse.json({ error: 'Kérjük, válassza ki, mekkora körzetben vállal személyes munkát.' }, { status: 400 });
    if (!acceptsOnline && radius === 0) {
      return NextResponse.json({ error: 'Kérjük, jelölje meg, hogy online vagy személyesen (vagy mindkét módon) vállal munkát.' }, { status: 400 });
    }
    const reachTouched = typeof body.acceptsOnline === 'boolean' || body.inPersonRadiusKm !== undefined;

    // Update professional
    // Adatvesztés elleni védelem: ha a szerkesztő üres cím/cégnév mezőt küld (pl. régebbi rekord,
    // ahol a bontás nem sikerült teljesen), NE írjuk felül a meglévő értéket üresre.
    await prisma.professional.update({
      where: { id: professional.id },
      data: {
        companyName: body.companyName || professional.companyName,
        taxNumber: body.taxNumber || professional.taxNumber,
        headquarters: body.headquarters || professional.headquarters,
        zipCode: body.zipCode || professional.zipCode,
        city: body.city || professional.city,
        streetName: body.streetName || professional.streetName,
        houseNumber: body.houseNumber || professional.houseNumber,
        building: body.building || null,
        staircase: body.staircase || null,
        floor: body.floor || null,
        acceptsOnline,
        inPersonRadiusKm: radius,
        ...(reachTouched ? { reachConfirmedAt: new Date() } : {}),
        servicesDescription: body.servicesDescription || null,
        responsiblePerson: body.responsiblePerson || null,
        isVatPayer: body.isVatPayer ?? false,
        declaration: body.declaration ?? false,
        // Fogadott nyelvek: csak ismert kódok; ha egy sincs, az ország alapnyelve.
        ...(Array.isArray(body.languages)
          ? (() => {
              const langs = Array.from(new Set<string>(
                body.languages.filter((l: any) => LANGUAGE_OPTIONS.some((o) => o.code === l)),
              ));
              return { languages: langs.length ? langs : [getMarketConfig(professional.country).language] };
            })()
          : {}),
        ...(typeof body.acceptsForeignRequests === 'boolean' ? { acceptsForeignRequests: body.acceptsForeignRequests } : {}),
        ...extras,
        ...(expiryChanged ? { insuranceReminderStage: 0 } : {}),
        website: body.website || null,
        logoPath: isOwnKey(body.logoPath, userId) ? body.logoPath : professional.logoPath,
        logoIsPublic: body.logoPath ? true : professional.logoIsPublic,
        // Csak a saját feltöltésére hivatkozhat (más felhasználó fájljára nem).
        pdfPath: isOwnKey(body.pdfPath, userId) ? body.pdfPath : professional.pdfPath,
        pdfIsPublic: false,
        // A primaryCategory a próbaidős keret szakterülete (pl. ACCOUNTANT), nem engedélytípus;
        // jóváhagyáskor állítjuk be, itt nem írjuk felül.
        ...(needsRevalidation ? { status: 'PENDING_VALIDATION' as const, resubmittedAt: new Date() } : {}),
      },
    });

    // A cégnév legyen konzisztens a felhasználói névvel is (fejléc + szerkesztő ugyanazt mutassa).
    if (body.companyName) {
      await prisma.user.update({ where: { id: userId }, data: { name: body.companyName } });
    }

    // Update categories
    // „Ezekre várok ajánlatkérést”: a jogosultságok közül melyikre kér kérést. Ha nem küldik, a korábbi állapot marad.
    const prevAccepting = new Map((professional.categories ?? []).map((c: any) => [c.category, c.acceptingRequests !== false]));
    const accepting: string[] | null = Array.isArray(body.acceptingCategories) ? body.acceptingCategories.map(String) : null;
    const isAccepting = (cat: string) => (accepting ? accepting.includes(cat) : prevAccepting.get(cat) ?? true);
    if (body.categories) {
      await prisma.professionalCategory.deleteMany({ where: { professionalId: professional.id } });
      for (const cat of body.categories) {
        await prisma.professionalCategory.create({
          data: { professionalId: professional.id, category: cat, acceptingRequests: isAccepting(cat) },
        });
      }
    } else if (accepting) {
      for (const c of professional.categories ?? []) {
        await prisma.professionalCategory.update({ where: { id: c.id }, data: { acceptingRequests: isAccepting(c.category) } });
      }
    }

    // Update licenses
    if (body.licenses && body.licenses.length > 0) {
      await prisma.license.deleteMany({ where: { professionalId: professional.id } });
      for (let i = 0; i < body.licenses.length; i++) {
        const lic = body.licenses[i];
        if (lic.licenseType && lic.licenseNumber) {
          // AUTOMATIC = automatizálható: a nyilvántartás letölthető (PM-lista). Ma minden engedélyt kézzel ellenőrzünk;
          // a jelölés a későbbi, PM-lista alapú ellenőrzést készíti elő (Gábor, 2026-12-31).
          const validationMethod = findCredentialType(null, lic.licenseType)?.downloadableRegister ? 'AUTOMATIC' : 'MANUAL';
          await prisma.license.create({
            data: {
              professionalId: professional.id,
              licenseNumber: lic.licenseNumber,
              licenseType: lic.licenseType,
              responsiblePerson: lic.responsiblePerson || null,
              isPrimary: i === 0,
              validationMethod,
              validationResult: 'PENDING',
            },
          });
        }
      }
    }

    await logAudit({
      action: 'PROFESSIONAL_PROFILE_UPDATED',
      entityType: 'Professional',
      entityId: professional.id,
      userId,
      details: needsRevalidation ? 'Szakterület/engedély módosult, újra ellenőrzésre vár' : undefined,
    });

    if (needsRevalidation) {
      try {
        const admins = await getAdminEmails();
        for (const to of admins) {
          await sendNotificationEmail({
            notificationId: process.env.NOTIF_ID_ADMIN_VALIDLS_SZKSGES || '',
            recipientEmail: to,
            subject: `Szolgáltató módosította az engedélyeit – ${BRAND_NAME}`,
            body: `<p><strong>${body.companyName || professional.companyName || 'Egy szolgáltató'}</strong> módosította a szakterületeit vagy az engedélyeit, ezért a fiókja újra ellenőrzésre vár.</p><p>Az admin vezérlőpulton tudja jóváhagyni.</p>`,
          });
        }
      } catch (e) {
        console.error('Admin notification failed:', e);
      }
    }

    // Regisztrációkor megadott ajánló (meghívó link kódja vagy kolléga e-mail-címe). Hibája nem akasztja meg a mentést.
    if (body.referralCode || body.referralEmail) {
      await attachReferral(professional, { code: body.referralCode, email: body.referralEmail, invite: body.referralInvite, clickedAt: body.referralClickedAt }).catch((e) => console.error('referral attach failed:', e));
    }

    return NextResponse.json({ success: true, revalidation: needsRevalidation });
  } catch (error: any) {
    console.error('Profile update error:', error);
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
    }
    const userId = (session.user as any).id;
    const professional = await prisma.professional.findUnique({
      where: { userId },
      include: {
        // Csak a megjeleníthető mezők: a jelszóhash és a tokenek soha nem mehetnek ki a böngészőbe.
        user: { select: { id: true, name: true, email: true, phone: true, role: true, status: true, emailVerified: true } },
        categories: true,
        licenses: true,
        subscription: true,
        // E havi díjtételek szakterületenként (átláthatóság: miért és mennyit fizet ebben a hónapban).
        monthlyCharges: { where: { month: monthKey() }, select: { category: true, priceNet: true, status: true, freeReason: true } },
      },
    });
    if (professional?.subscription) {
      (professional.subscription as any).status = effectiveSubscriptionStatus(professional.subscription);
    }
    if (professional) (professional as any).founderPriceActive = founderPriceActive(professional as any);
    return NextResponse.json(professional);
  } catch (error: any) {
    return NextResponse.json({ error: 'Szerverhiba' }, { status: 500 });
  }
}
