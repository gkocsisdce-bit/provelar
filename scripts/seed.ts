import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { MARKETS } from '../lib/markets';

const prisma = new PrismaClient();

// Alapadatok: próbaidős keretek és (ha meg van adva) az admin fiók.
// Az admin adatai környezeti változóból jönnek, a forráskódban nincs jelszó:
//   SEED_ADMIN_EMAIL=...  SEED_ADMIN_PASSWORD=...  (legalább 12 karakter)
async function main() {
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || '';
  if (adminEmail) {
    if (adminPassword.length < 12) {
      throw new Error('SEED_ADMIN_PASSWORD legalább 12 karakter legyen.');
    }
    await prisma.user.upsert({
      where: { email: adminEmail },
      update: {},
      create: {
        email: adminEmail,
        name: 'Admin',
        password: await bcrypt.hash(adminPassword, 12),
        role: 'ADMIN',
        status: 'ACTIVE',
        emailVerified: new Date(),
      },
    });
    console.log(`Admin fiók rendben: ${adminEmail}`);
  } else {
    console.log('SEED_ADMIN_EMAIL nincs megadva, admin fiók nem jött létre.');
  }

  // Próbaidős keretek piaconként és szakterületenként (lib/markets.ts).
  for (const m of Object.values(MARKETS)) {
    for (const cat of m.categories) {
      await prisma.trialQuota.upsert({
        where: { country_category: { country: m.code, category: cat } },
        update: {},
        create: { country: m.code, category: cat, used: 0, maxQuota: m.trialQuotaPerCategory },
      });
    }
  }

  console.log('Seed kész.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
