import { prisma } from '@/lib/prisma';
import { sendNotificationEmail } from '@/lib/notifications';
import { BRAND_NAME } from '@/lib/brand';
import { marketUrl } from '@/lib/markets';

// Ajánlási rendszer: jóváhagyott ajánlásonként +1 hónap díjmentes használat az ajánlónak, összesen legfeljebb 12 hónap.
export const REFERRAL_MAX_MONTHS = 12;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // összetéveszthető karakterek nélkül

function randomCode(len = 6): string {
  let s = '';
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(len));
  for (const b of bytes) s += ALPHABET[b % ALPHABET.length];
  return s;
}

export function normalizeReferralCode(v: unknown): string | null {
  const s = String(v ?? '').trim().toUpperCase();
  return /^[A-Z0-9]{4,12}$/.test(s) ? s : null;
}

/** A szolgáltató meghívó kódja; ha még nincs, létrehozza. */
export async function ensureReferralCode(professionalId: string): Promise<string> {
  const p = await prisma.professional.findUnique({ where: { id: professionalId }, select: { referralCode: true } });
  if (p?.referralCode) return p.referralCode;
  for (let i = 0; i < 5; i++) {
    const code = randomCode();
    try {
      await prisma.professional.update({ where: { id: professionalId }, data: { referralCode: code } });
      return code;
    } catch {
      /* ütközés: új kód */
    }
  }
  throw new Error('Nem sikerült meghívó kódot létrehozni');
}

/**
 * Regisztrációkor: az ajánló rögzítése meghívó kód vagy megadott e-mail-cím alapján.
 * Ajánló csak korábban regisztrált, másik szolgáltató lehet. Ha az e-mail nem párosítható, eltesszük az adminnak.
 */
export async function attachReferral(prof: { id: string; userId: string; createdAt: Date }, input: { code?: unknown; email?: unknown }) {
  const current = await prisma.professional.findUnique({ where: { id: prof.id }, select: { referredById: true, referralEmail: true, status: true } });
  if (!current || current.referredById || current.status === 'VALIDATED') return;
  const code = normalizeReferralCode(input.code);
  const email = String(input.email ?? '').trim().toLowerCase().slice(0, 200);

  let referrer: { id: string } | null = null;
  if (code) {
    referrer = await prisma.professional.findFirst({
      where: { referralCode: code, id: { not: prof.id }, createdAt: { lt: prof.createdAt } },
      select: { id: true },
    });
  }
  if (!referrer && email) {
    referrer = await prisma.professional.findFirst({
      where: { user: { email: { equals: email, mode: 'insensitive' } }, id: { not: prof.id }, createdAt: { lt: prof.createdAt } },
      select: { id: true },
    });
  }
  if (referrer) await prisma.professional.update({ where: { id: prof.id }, data: { referredById: referrer.id, referralEmail: email || null } });
  else if (email) await prisma.professional.update({ where: { id: prof.id }, data: { referralEmail: email } });
}

function addMonths(d: Date, n: number): Date {
  const x = new Date(d);
  x.setMonth(x.getMonth() + n);
  return x;
}

/**
 * Jóváírás az ajánlónak, amikor az ajánlott szolgáltatót jóváhagyjuk. Egyszer fut ajánlásonként.
 * Ha az ajánló díjmentes időszaka még nem indult, a hossza nő; ha fut vagy fizet, a lejárat tolódik ki.
 */
export async function creditReferral(referredId: string): Promise<boolean> {
  const referred = await prisma.professional.findUnique({
    where: { id: referredId },
    select: { id: true, status: true, referredById: true, referralCreditedAt: true, companyName: true, user: { select: { name: true } } },
  });
  if (!referred?.referredById || referred.referralCreditedAt || referred.status !== 'VALIDATED') return false;

  // Előbb lefoglaljuk a jóváírást, hogy párhuzamos jóváhagyásnál se fusson kétszer.
  const claimed = await prisma.professional.updateMany({ where: { id: referredId, referralCreditedAt: null }, data: { referralCreditedAt: new Date() } });
  if (!claimed.count) return false;

  const referrer = await prisma.professional.findUnique({
    where: { id: referred.referredById },
    include: { subscription: true, user: { select: { email: true, name: true, market: true } } },
  });
  if (!referrer || referrer.referralMonths >= REFERRAL_MAX_MONTHS) return false;

  const sub = referrer.subscription;
  const now = new Date();
  if (sub) {
    if (sub.status === 'TRIAL' && !sub.trialEnd && !sub.trialStartedAt) {
      await prisma.subscription.update({ where: { id: sub.id }, data: { trialMonths: (sub.trialMonths ?? 3) + 1 } });
    } else {
      const base = sub.endDate.getTime() > now.getTime() ? sub.endDate : now;
      const end = addMonths(base, 1);
      await prisma.subscription.update({
        where: { id: sub.id },
        data: {
          endDate: end,
          ...(sub.status === 'TRIAL' ? { trialEnd: end } : {}),
          ...(sub.status === 'GRACE' ? { status: 'ACTIVE', graceEndDate: null } : {}),
        },
      });
    }
  }
  const months = referrer.referralMonths + 1;
  await prisma.professional.update({ where: { id: referrer.id }, data: { referralMonths: months } });

  if (referrer.user?.email) {
    const link = marketUrl(referrer.user.market ?? referrer.country, '/szolgaltato');
    const left = REFERRAL_MAX_MONTHS - months;
    await sendNotificationEmail({
      recipientEmail: referrer.user.email,
      market: referrer.user.market ?? referrer.country,
      subject: `Kollégája csatlakozott az Ön ajánlására – ${BRAND_NAME}`,
      body: `
        <p>Kedves ${referrer.user.name || 'Szolgáltató'}!</p>
        <p>Az Ön ajánlására csatlakozott kollégáját jóváhagytuk. Köszönjük, hogy ajánlotta a ${BRAND_NAME}-t.</p>
        <p>Önnek <strong>+1 hónap díjmentes használatot</strong> biztosítunk. Eddig összesen ${months} hónapot kapott ajánlásaiért${left > 0 ? `, további ${left} hónap érhető el` : ', ezzel elérte a 12 hónapot'}.</p>
        <p>A részleteket a vezérlőpulton látja: <a href="${link}">${link}</a></p>
        <p>Üdvözlettel,<br/>${BRAND_NAME}</p>
      `,
    }).catch((e) => console.error('referral mail failed:', e));
  }
  return true;
}

/** Admin: lehetséges ajánlók egy pontatlanul megadott e-mail-címhez. Csak korábban regisztrált szolgáltató jöhet szóba. */
export async function suggestReferrers(referredId: string) {
  const p = await prisma.professional.findUnique({ where: { id: referredId }, select: { referralEmail: true, createdAt: true } });
  if (!p?.referralEmail) return [];
  const raw = p.referralEmail.toLowerCase();
  const local = raw.split('@')[0] ?? '';
  const domain = raw.split('@')[1] ?? '';
  const tokens = Array.from(new Set([local, domain.split('.')[0], ...local.split(/[._\-+]/)].filter((t) => t && t.length >= 3)));
  if (!tokens.length) return [];
  const rows = await prisma.professional.findMany({
    where: {
      id: { not: referredId },
      createdAt: { lt: p.createdAt },
      OR: tokens.flatMap((t) => [
        { user: { email: { contains: t, mode: 'insensitive' as const } } },
        { user: { name: { contains: t, mode: 'insensitive' as const } } },
        { companyName: { contains: t, mode: 'insensitive' as const } },
      ]),
    },
    select: { id: true, companyName: true, city: true, createdAt: true, user: { select: { name: true, email: true } } },
    orderBy: { createdAt: 'asc' },
    take: 10,
  });
  return rows.map((r) => ({ id: r.id, name: r.user?.name ?? '', companyName: r.companyName, email: r.user?.email ?? '', city: r.city, createdAt: r.createdAt }));
}
