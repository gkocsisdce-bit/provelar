import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Tesztfiókok létrehozása / visszaállítása a TESZTKÖRNYEZETBEN (staging.provelar.hu).
// Az adatok: deploy/staging/test-accounts.json. Újrafuttatható: a fiókok jelszavát, állapotát,
// szakterületeit és engedélyeit visszaállítja a fájl szerinti állapotra.
//
// Biztonság: csak akkor fut, ha APP_ENV=staging – élesben nem hozhat létre tesztfiókot.

const prisma = new PrismaClient();

type Lic = { licenseType: string; licenseNumber: string; isPrimary?: boolean };
type Account = {
  key: string;
  role: 'ADMIN' | 'CLIENT' | 'PROFESSIONAL';
  email: string;
  name: string;
  password?: string;
  /** A jelszó a szerver környezeti változójából (a kódtárba nem kerül); ha nincs beállítva, a fájlbeli jelszó, ha az sincs, a fiók kimarad. */
  passwordEnv?: string;
  phone?: string;
  status?: 'VALIDATED' | 'PENDING_VALIDATION';
  companyName?: string;
  taxNumber?: string;
  zipCode?: string;
  city?: string;
  streetName?: string;
  houseNumber?: string;
  operatingArea?: string;
  categories?: string[];
  isVatPayer?: boolean;
  acceptsOnline?: boolean;
  inPersonRadiusKm?: number;
  licenses?: Lic[];
  profile?: Record<string, any>;
};

async function main() {
  if (process.env.APP_ENV !== 'staging') {
    throw new Error('Ez a szkript csak a tesztkörnyezetben futhat (APP_ENV=staging).');
  }
  const file = JSON.parse(readFileSync(join(process.cwd(), 'deploy', 'staging', 'test-accounts.json'), 'utf8'));
  const accounts: Account[] = file.accounts;

  for (const a of accounts) {
    const email = a.email.toLowerCase();
    // Környezeti változóból (ha be van állítva), különben a fájlban lévő jelszó (Gábor, 2026-12-17: közös tesztelői jelszó).
    const password = (a.passwordEnv && process.env[a.passwordEnv]) || a.password;
    if (!password) {
      console.log(`Kihagyva: ${a.email} (nincs beállítva: ${a.passwordEnv ?? 'password'})`);
      continue;
    }
    const hash = await bcrypt.hash(password, 12);
    const user = await prisma.user.upsert({
      where: { email },
      update: { name: a.name, password: hash, role: a.role, status: 'ACTIVE', emailVerified: new Date(), emailVerifyAttempts: 0, phone: a.phone ?? null },
      create: { email, name: a.name, password: hash, role: a.role, status: 'ACTIVE', emailVerified: new Date(), phone: a.phone ?? null, market: 'HU' },
    });

    if (a.role === 'PROFESSIONAL') {
      const cats = a.categories ?? [];
      const address = `${a.zipCode} ${a.city}, ${a.streetName} ${a.houseNumber}.`;
      const data = {
        country: 'HU',
        languages: ['hu'] as string[],
        companyName: a.companyName,
        taxNumber: a.taxNumber,
        headquarters: address,
        zipCode: a.zipCode,
        city: a.city,
        streetName: a.streetName,
        houseNumber: a.houseNumber,
        operatingArea: a.operatingArea ?? 'NATIONAL',
        responsiblePerson: a.name,
        isVatPayer: !!a.isVatPayer,
        declaration: true,
        status: (a.status ?? 'VALIDATED') as 'VALIDATED' | 'PENDING_VALIDATION',
        primaryCategory: cats[0] ?? null,
        servicesDescription: 'Tesztprofil a tesztkörnyezethez. Kitalált adatok.',
        rejectionReason: null,
        yearsInPractice: a.profile?.yearsInPractice ?? null,
        teamSize: a.profile?.teamSize ?? null,
        focusAreas: (a.profile?.focusAreas ?? []) as string[],
        industries: (a.profile?.industries ?? []) as string[],
        clientSegments: (a.profile?.clientSegments ?? []) as string[],
        introText: a.profile?.introText || null,
        hasInsurance: !!a.profile?.hasInsurance,
        insurer: a.profile?.insurer ?? null,
        policyNumber: a.profile?.policyNumber ?? null,
        coveragePerClaim: a.profile?.coveragePerClaim ?? null,
        coverageAnnual: a.profile?.coverageAnnual ?? null,
        insuranceExpiry: a.profile?.insuranceExpiry ? new Date(a.profile.insuranceExpiry) : null,
        insuranceReminderStage: 0,
        // Elérés (opcionális a json-ban): pl. a „még nem kapott kérést” tesztfiókhoz csak személyes munka.
        ...(typeof a.acceptsOnline === 'boolean' ? { acceptsOnline: a.acceptsOnline } : {}),
        ...(typeof a.inPersonRadiusKm === 'number' ? { inPersonRadiusKm: a.inPersonRadiusKm, reachConfirmedAt: new Date() } : {}),
      };
      const prof = await prisma.professional.upsert({
        where: { userId: user.id },
        update: data,
        create: { ...data, userId: user.id },
      });

      await prisma.professionalCategory.deleteMany({ where: { professionalId: prof.id } });
      for (const c of cats) await prisma.professionalCategory.create({ data: { professionalId: prof.id, category: c } });

      await prisma.license.deleteMany({ where: { professionalId: prof.id } });
      const validated = (a.status ?? 'VALIDATED') === 'VALIDATED';
      for (const l of a.licenses ?? []) {
        await prisma.license.create({
          data: {
            professionalId: prof.id,
            licenseType: l.licenseType,
            licenseNumber: l.licenseNumber,
            isPrimary: !!l.isPrimary,
            responsiblePerson: a.name,
            validationResult: validated ? 'SUCCESS' : 'PENDING',
            lastValidated: validated ? new Date() : null,
          },
        });
      }

      if (validated) {
        const end = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
        await prisma.subscription.upsert({
          where: { professionalId: prof.id },
          update: { status: 'TRIAL', endDate: end, trialEnd: end },
          create: { professionalId: prof.id, status: 'TRIAL', endDate: end, trialEnd: end },
        });
      } else {
        await prisma.subscription.deleteMany({ where: { professionalId: prof.id } });
      }
    }
    console.log(`  ✔ ${a.role.padEnd(12)} ${email}`);
  }
  console.log('Tesztfiókok rendben.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
