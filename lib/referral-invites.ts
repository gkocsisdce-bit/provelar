// Meghívók küldése, megnyitások mérése, emlékeztető és adattörlés (Gábor, 2026-12-16).
import { prisma } from '@/lib/prisma';
import { sendNotificationEmail } from '@/lib/notifications';
import { marketUrl } from '@/lib/markets';
import { BRAND_NAME } from '@/lib/brand';
import { ensureReferralCode, normalizeReferralCode } from '@/lib/referrals';
import {
  INVITE_BONUS_DAYS, INVITE_DAILY_LIMIT, INVITE_REMINDER_DAY, INVITE_SUBJECT,
  bonusDeadline, cleanDisplayName, cleanMessage, inviteEmailHtml, inviteLink, invitePlainText, mailtoHref,
} from '@/lib/referral-invite-text';

const DAY = 864e5;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function newToken(): string {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Az ajánló alapértelmezett megjelenő neve: cégnév, ha van, egyébként a saját neve. */
export function defaultDisplayName(p: { companyName?: string | null; user?: { name?: string | null } | null }): string {
  return cleanDisplayName(p.companyName || p.user?.name || '');
}

type Referrer = { id: string; country: string; companyName: string | null; user: { email: string; name: string | null; market: string | null } | null };

/**
 * Meghívó létrehozása. "portal": a portál küldi ki a levelet a tag nevében (válasz a taghoz megy);
 * "mailto": a tag a saját levelezőjéből küldi, mi csak a linket és a szöveget adjuk.
 */
export async function createInvite(
  ref: Referrer,
  input: { channel: 'portal' | 'mailto'; email?: unknown; displayName?: unknown; message?: unknown },
): Promise<{ ok: true; link: string; mailto?: string } | { ok: false; error: string }> {
  const displayName = cleanDisplayName(input.displayName) || defaultDisplayName(ref);
  if (!displayName) return { ok: false, error: 'Kérjük, adja meg, milyen néven jelenjen meg az ajánlásban.' };
  const message = cleanMessage(input.message);
  const email = String(input.email ?? '').trim().toLowerCase().slice(0, 200);
  if (input.channel === 'portal') {
    if (!EMAIL_RE.test(email)) return { ok: false, error: 'Kérjük, adjon meg érvényes e-mail-címet.' };
    if (ref.user?.email && email === ref.user.email.toLowerCase()) return { ok: false, error: 'Saját magának nem küldhet meghívót.' };
    const since = new Date(Date.now() - DAY);
    const sentToday = await prisma.referralInvite.count({ where: { referrerId: ref.id, channel: 'portal', createdAt: { gte: since } } });
    if (sentToday >= INVITE_DAILY_LIMIT) return { ok: false, error: `Naponta legfeljebb ${INVITE_DAILY_LIMIT} meghívót küldhet a portálról.` };
    const already = await prisma.professional.findFirst({ where: { user: { email: { equals: email, mode: 'insensitive' } } }, select: { id: true } });
    if (already) return { ok: false, error: 'Ezzel az e-mail-címmel már regisztráltak a portálon.' };
  }
  const code = await ensureReferralCode(ref.id);
  const token = newToken();
  const market = ref.user?.market ?? ref.country;
  const link = inviteLink(marketUrl(market, ''), code, token);
  await prisma.referralInvite.create({
    data: { referrerId: ref.id, token, channel: input.channel, email: email || null, displayName },
  });
  if (input.channel === 'portal') {
    await sendNotificationEmail({
      recipientEmail: email,
      replyTo: ref.user?.email ?? undefined,
      market,
      subject: `${displayName} meghívója a ${BRAND_NAME}-ra`,
      body: inviteEmailHtml(displayName, link, message || undefined),
    });
    return { ok: true, link };
  }
  return { ok: true, link, mailto: mailtoHref(email, INVITE_SUBJECT, invitePlainText(displayName, link, message || undefined)) };
}

/** A meghívó link megnyitása (a regisztrációs oldal jelzi). Visszaadja a fogadóoldal adatait. */
export async function recordOpen(codeRaw: unknown, tokenRaw: unknown, count = true): Promise<{ displayName: string; deadline: string | null } | null> {
  const code = normalizeReferralCode(codeRaw);
  if (!code) return null;
  const ref = await prisma.professional.findUnique({
    where: { referralCode: code },
    select: { id: true, status: true, companyName: true, user: { select: { name: true } } },
  });
  if (!ref || ref.status !== 'VALIDATED') return null;
  const token = String(tokenRaw ?? '').replace(/[^a-f0-9]/g, '').slice(0, 64);
  const invite = token ? await prisma.referralInvite.findUnique({ where: { token } }) : null;
  if (invite && invite.referrerId === ref.id) {
    if (count) await prisma.referralInvite.update({
      where: { id: invite.id },
      data: { opens: { increment: 1 }, ...(invite.firstOpenedAt ? {} : { firstOpenedAt: new Date() }) },
    });
    return { displayName: invite.displayName, deadline: bonusDeadline(invite.createdAt).toISOString() };
  }
  if (count) await prisma.professional.update({ where: { id: ref.id }, data: { referralLinkOpens: { increment: 1 } } });
  return { displayName: defaultDisplayName(ref), deadline: null };
}

/** A tag meghívói a vezérlőpulthoz (utolsó 50). */
export async function invitesOf(referrerId: string) {
  const rows = await prisma.referralInvite.findMany({ where: { referrerId }, orderBy: { createdAt: 'desc' }, take: 50 });
  return rows.map((r) => ({
    id: r.id, token: r.token, channel: r.channel, email: r.email, displayName: r.displayName, createdAt: r.createdAt, opened: r.opens > 0,
    registered: !!r.registeredAt, bonusUntil: bonusDeadline(r.createdAt),
  }));
}

/** Összesítő a tagról (admin és vezérlőpult). */
export async function inviteStats(referrerId: string) {
  const [sent, opened, registered, prof] = await Promise.all([
    prisma.referralInvite.count({ where: { referrerId } }),
    prisma.referralInvite.count({ where: { referrerId, opens: { gt: 0 } } }),
    prisma.professional.count({ where: { referredById: referrerId } }),
    prisma.professional.findUnique({ where: { id: referrerId }, select: { referralLinkOpens: true } }),
  ]);
  const approved = await prisma.professional.count({ where: { referredById: referrerId, referralCreditedAt: { not: null } } });
  const inviteOpens = await prisma.referralInvite.aggregate({ where: { referrerId }, _sum: { opens: true } });
  return { sent, opened, linkOpens: (prof?.referralLinkOpens ?? 0) + (inviteOpens._sum.opens ?? 0), registered, approved };
}

/** Napi: a meghívó egy levelet kap a 7 napja meghívott, még nem regisztrált kollégákról (mindegyikről egyszer). */
export async function inviteReminders(now: Date): Promise<number> {
  const due = await prisma.referralInvite.findMany({
    where: {
      registeredAt: null, reminderSentAt: null, email: { not: null },
      createdAt: { lte: new Date(now.getTime() - INVITE_REMINDER_DAY * DAY), gt: new Date(now.getTime() - INVITE_BONUS_DAYS * DAY) },
    },
    orderBy: { createdAt: 'asc' },
  });
  const byRef = new Map<string, typeof due>();
  for (const d of due) byRef.set(d.referrerId, [...(byRef.get(d.referrerId) ?? []), d]);
  let sent = 0;
  for (const [referrerId, list] of byRef) {
    const ref = await prisma.professional.findUnique({
      where: { id: referrerId },
      select: { country: true, referralCode: true, user: { select: { email: true, name: true, market: true } } },
    });
    if (ref?.user?.email && ref.referralCode) {
      const market = ref.user.market ?? ref.country;
      const items = list.map((i) => {
        const link = inviteLink(marketUrl(market, ''), ref.referralCode!, i.token);
        const href = mailtoHref(i.email!, INVITE_SUBJECT, invitePlainText(i.displayName, link));
        const until = bonusDeadline(i.createdAt).toLocaleDateString('hu-HU');
        return `<li>${i.email!.replace(/[<>&"]/g, '')} – ${until}-ig regisztrálhat úgy, hogy Önnek jutalom járjon. <a href="${href}">Emlékeztető írása a saját levelezőjéből</a></li>`;
      }).join('');
      await sendNotificationEmail({
        recipientEmail: ref.user.email,
        market,
        subject: `Meghívott kollégái még nem regisztráltak – ${BRAND_NAME}`,
        body: `
          <p>Kedves ${ref.user.name || 'Szolgáltató'}!</p>
          <p>Az alábbi meghívottjai még nem regisztráltak. Nekik mi nem küldünk emlékeztetőt, de Ön egy rövid levéllel szólhat nekik:</p>
          <ul>${items}</ul>
          <p>Ha a meghívótól számított ${INVITE_BONUS_DAYS} napon belül regisztrálnak, és jóváhagyjuk őket, minden ajánlás fél havidíjat ér Önnek: két ajánlással egy teljes havidíjat spórol meg.</p>
          <p>Üdvözlettel,<br/>${BRAND_NAME}</p>
        `,
      }).catch((e) => console.error('invite reminder failed:', e));
      sent++;
    }
    await prisma.referralInvite.updateMany({ where: { id: { in: list.map((i) => i.id) } }, data: { reminderSentAt: now } });
  }
  return sent;
}

/** Napi: a 14 napnál régebbi meghívókból töröljük a címzett e-mail-címét (csak a statisztika marad). */
export async function clearOldInviteEmails(now: Date): Promise<number> {
  const r = await prisma.referralInvite.updateMany({
    where: { email: { not: null }, createdAt: { lt: new Date(now.getTime() - INVITE_BONUS_DAYS * DAY) } },
    data: { email: null, emailClearedAt: now },
  });
  return r.count;
}
