import { prisma } from '@/lib/prisma';
import { sendNotificationEmail } from '@/lib/notifications';
import { BRAND_NAME } from '@/lib/brand';
import { marketUrl } from '@/lib/markets';
import { bonusEligible } from '@/lib/referral-invite-text';

// Ajánlási rendszer (Gábor, 2026-12-16): jóváhagyott ajánlásonként 1 hónap 50% kedvezménnyel az ajánlónak, összesen
// legfeljebb 12 („két ajánlással egy teljes havidíjat spórol meg”). Feltétel: a kolléga a meghívótól számított 14 napon belül
// regisztrált, és jóváhagytuk. A félárú hónap egy olyan hónap, amelyben egyébként fizetne (lib/matching useHalfMonthCredit).
// A meghívott a csatlakozásért külön jutalmat nem kap (mindenki egyformán indul).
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
export async function attachReferral(
  prof: { id: string; userId: string; createdAt: Date },
  input: { code?: unknown; email?: unknown; invite?: unknown; clickedAt?: unknown },
) {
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
  if (referrer) {
    // Az ajánló jutalma csak akkor jár, ha a kolléga a meghívótól (sima linknél az első megnyitásától) számított 14 napon
    // belül regisztrált. Ha a kolléga maga adta meg az ajánló e-mail-címét (link nélkül), nincs időpont: ilyenkor jár.
    let inviteId: string | null = null;
    let eligible = false;
    const token = String(input.invite ?? '').replace(/[^a-f0-9]/g, '').slice(0, 64);
    const invite = code && token ? await prisma.referralInvite.findUnique({ where: { token } }) : null;
    if (invite && invite.referrerId === referrer.id && !invite.registeredProfessionalId) {
      inviteId = invite.id;
      eligible = bonusEligible(invite.createdAt, prof.createdAt);
      await prisma.referralInvite.update({ where: { id: invite.id }, data: { registeredProfessionalId: prof.id, registeredAt: prof.createdAt } });
    } else if (code) {
      const t = Number(input.clickedAt);
      const clicked = Number.isFinite(t) && t > 0 ? new Date(Math.min(t, Date.now())) : null;
      eligible = bonusEligible(clicked, prof.createdAt);
    } else {
      eligible = true;
    }
    await prisma.professional.update({
      where: { id: prof.id },
      data: { referredById: referrer.id, referralEmail: email || null, referralInviteId: inviteId, inviteBonusEligible: eligible },
    });
  } else if (email) await prisma.professional.update({ where: { id: prof.id }, data: { referralEmail: email } });
}


/**
 * Jóváírás az ajánlónak, amikor az ajánlott szolgáltatót jóváhagyjuk. Egyszer fut ajánlásonként.
 * Ha az ajánló díjmentes időszaka még nem indult, a hossza nő; ha fut vagy fizet, a lejárat tolódik ki.
 */
export async function creditReferral(referredId: string): Promise<boolean> {
  const referred = await prisma.professional.findUnique({
    where: { id: referredId },
    select: { id: true, status: true, referredById: true, referralCreditedAt: true, inviteBonusEligible: true, companyName: true, user: { select: { name: true } } },
  });
  if (!referred?.referredById || referred.referralCreditedAt || referred.status !== 'VALIDATED') return false;
  // A 14 napon túl regisztrált kolléga után nem jár jutalom (az admin kézzel rögzített ajánlásnál az admin dönt: ott a jelző igaz).
  if (!referred.inviteBonusEligible) return false;

  // Előbb lefoglaljuk a jóváírást, hogy párhuzamos jóváhagyásnál se fusson kétszer.
  const claimed = await prisma.professional.updateMany({ where: { id: referredId, referralCreditedAt: null }, data: { referralCreditedAt: new Date() } });
  if (!claimed.count) return false;

  const referrer = await prisma.professional.findUnique({
    where: { id: referred.referredById },
    include: { subscription: true, user: { select: { email: true, name: true, market: true } } },
  });
  if (!referrer || referrer.referralMonths >= REFERRAL_MAX_MONTHS) return false;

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
        <p>Önnek <strong>egy hónapra 50% kedvezményt</strong> írtunk jóvá: egy olyan hónapban, amelyben egyébként fizetne, minden szakterületéért a díj felét fizeti. Két ajánlással így egy teljes havidíjat spórol meg. A jóváírások a díjmentes időszak után, sorban használódnak fel. Eddig összesen ${months} ilyen hónapot kapott ajánlásaiért${left > 0 ? `, további ${left} érhető el` : `, ezzel elérte a ${REFERRAL_MAX_MONTHS}-t`}.</p>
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
