import { prisma } from '@/lib/prisma';
import { clientLinkById } from '@/lib/login-tokens';
import { inviteReminders, clearOldInviteEmails } from '@/lib/referral-invites';
import { BILLING_LIVE, monthKey, monthLabel, prevMonthKey, priceText } from '@/lib/pricing';
import { CATEGORY_MAP } from '@/lib/constants';
import { SECOND_ROUND_HOURS, SECOND_ROUND_MIN_OFFERS } from '@/lib/distribution';
import { isRequestExpired } from '@/lib/deadline';
import { marketUrl } from '@/lib/markets';
import {
  DECISION_DAYS,
  REMINDER_DAYS,
  aliasFor,
  categoryLabel,
  closeRequest,
  createActionToken,
  decisionDeadlineOf,
  link,
  mailClient,
  mailProvider,
  offerCutoff,
} from '@/lib/workflow';

// Ütemezett feladatok (a szerver 5 percenként hívja, az e-mail-sorral együtt):
//  1. összesítő levél az ügyfélnek az új ajánlatokról – naponta legfeljebb háromszor
//     (9, 13 és 17 órakor, budapesti idő szerint);
//  2. döntési emlékeztetők a döntési szakasz 7., 14., 21. és 29. napján;
//  3. automatikus lezárás a döntési szakasz végén.

const DAY = 24 * 60 * 60 * 1000;
const DIGEST_HOURS = [9, 13, 17];

function budapestParts(d: Date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Budapest',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
  }).formatToParts(d);
  const m: Record<string, string> = {};
  for (const p of parts) m[p.type] = p.value;
  return { y: +m.year, mo: +m.month, d: +m.day, h: +m.hour % 24 };
}

/** A legutóbbi összesítő-időpont (9/13/17 Budapest) kezdete, ami már elmúlt; vagy null, ha ma még egy sem. */
export function lastDigestSlot(now: Date): Date | null {
  const { h } = budapestParts(now);
  const slot = [...DIGEST_HOURS].reverse().find((x) => x <= h);
  if (slot === undefined) return null;
  // A slot pontos UTC időpontja: visszalépünk órákat, amíg a budapesti óra egyezik és a perc 0.
  const start = new Date(now);
  start.setUTCMinutes(0, 0, 0);
  for (let i = 0; i < 24; i++) {
    if (budapestParts(start).h === slot) return start;
    start.setTime(start.getTime() - 60 * 60 * 1000);
  }
  return null;
}

async function sendDigests(now: Date, force = false): Promise<number> {
  const slot = force ? now : lastDigestSlot(now);
  if (!slot) return 0;
  const pending = await prisma.offer.findMany({
    where: { clientNotifiedAt: null, serviceRequest: { status: { not: 'CLOSED' } } },
    select: { id: true, serviceRequestId: true },
  });
  const byReq = new Map<string, string[]>();
  for (const o of pending) byReq.set(o.serviceRequestId, [...(byReq.get(o.serviceRequestId) ?? []), o.id]);
  let sent = 0;
  for (const [reqId, offerIds] of byReq) {
    const sr = await prisma.serviceRequest.findUnique({
      where: { id: reqId },
      include: { user: { select: { name: true, email: true, market: true } } },
    });
    if (!sr) continue;
    if (sr.lastDigestAt && sr.lastDigestAt >= slot) continue; // ebben az időpontban már ment
    // Előbb jelölünk, utána küldünk: két párhuzamos futás se küldjön duplán.
    const claimed = await prisma.serviceRequest.updateMany({
      where: { id: reqId, OR: [{ lastDigestAt: null }, { lastDigestAt: { lt: slot } }] },
      data: { lastDigestAt: now },
    });
    if (claimed.count === 0) continue;
    await prisma.offer.updateMany({ where: { id: { in: offerIds } }, data: { clientNotifiedAt: now } });
    const n = offerIds.length;
    try {
      await mailClient(sr.user, n === 1 ? 'Új ajánlat érkezett' : `${n} új ajánlat érkezett`, [
        `${n === 1 ? 'Új ajánlat érkezett' : `${n} új ajánlat érkezett`} a(z) <strong>${categoryLabel(sr.categories)}</strong> területen leadott igényére.`,
        `Az ajánlatokat a vezérlőpulton tekintheti meg és hasonlíthatja össze: ${await clientLinkById(sr.userId, sr.originMarket, { requestId: sr.id })}`,
        'Az új ajánlatokról naponta legfeljebb háromszor küldünk összesítőt.',
      ]);
      sent++;
    } catch (e) {
      console.error('Összesítő levél sikertelen:', e);
    }
  }
  return sent;
}

async function decisionReminder(sr: any, dayInWindow: number, deadline: Date) {
  // Megbízni csak olyat lehet, akivel volt kapcsolatfelvétel (az elengedettet is).
  const contacted = sr.offers.filter((o: any) => !!o.contactedAt && (o.status === 'CONTACTED' || o.status === 'RELEASED'));
  const token = await createActionToken({ kind: 'CLIENT_DECISION', serviceRequestId: sr.id, userId: sr.userId, validDays: 90 });
  const base = marketUrl(sr.originMarket, `/d/${token}`);
  const choices = contacted.map((o: any) => {
    const name = o.professional?.companyName || o.professional?.user?.name || aliasFor(sr.id, o.professionalId);
    return `<a href="${base}?v=award:${o.id}">Őt bíztam meg: ${name}</a>`;
  });
  const last = dayInWindow >= REMINDER_DAYS[REMINDER_DAYS.length - 1];
  // „2026. december 31-ig” – a dátum végi pontot a rag elől elhagyjuk.
  const deadlineText = deadline.toLocaleDateString('hu-HU', { timeZone: 'Europe/Budapest', dateStyle: 'long' }).replace(/\.$/, '');
  await mailClient(sr.user, last ? 'Holnap lezárjuk az igényét' : 'Döntött már az ajánlatokról?', [
    last
      ? `A(z) <strong>${categoryLabel(sr.categories)}</strong> területen leadott igényére a döntési idő holnap (${deadlineText}.) lejár, ezután az igényt lezárjuk, és az ajánlattevőket tájékoztatjuk.`
      : `A(z) <strong>${categoryLabel(sr.categories)}</strong> területen leadott igényére ${sr.offers.length} ajánlat érkezett. A döntési idő ${deadlineText}-ig tart.`,
    ...(contacted.length === 0
      ? ['Még egyik ajánlattevővel sem lépett kapcsolatba. Ha valamelyikkel egyeztetne, a vezérlőpulton teheti meg – megbízni kapcsolatfelvétel után lehet.']
      : []),
    'Ha már döntött, egy kattintással jelezheti (belépés nem kell):',
    [...choices, `<a href="${base}?v=later">Még nem döntöttem</a>`, `<a href="${base}?v=none">Egyik ajánlatot sem választom</a>`].join('<br/>'),
    `Az ajánlatokat a vezérlőpulton is megnézheti: ${await clientLinkById(sr.userId, sr.originMarket, { requestId: sr.id })}`,
  ]);
}

async function runDecisionPhase(now: Date): Promise<{ reminders: number; closed: number }> {
  // Nyitott igények, amelyeknek az ajánlattételi szakasza már lejárt.
  const open = await prisma.serviceRequest.findMany({
    where: { status: { in: ['ACTIVE', 'EXTENDED', 'EXPIRED'] }, deadline: { not: null } },
    include: {
      user: { select: { name: true, email: true, market: true } },
      offers: { include: { professional: { select: { companyName: true, user: { select: { name: true } } } } } },
    },
  });
  let reminders = 0;
  let closed = 0;
  for (const sr of open) {
    const cutoff = offerCutoff(sr);
    if (!cutoff || now < cutoff) continue;
    const deadline = decisionDeadlineOf(sr)!;
    if (!sr.decisionDeadline) {
      await prisma.serviceRequest.update({ where: { id: sr.id }, data: { decisionDeadline: deadline } });
    }
    if (now >= deadline) {
      const res = await closeRequest(sr.id, 'AUTO_TIMEOUT');
      if (res.ok) closed++;
      continue;
    }
    if (sr.offers.length === 0) continue; // nincs miről dönteni – emlékeztető nem kell
    const windowStart = deadline.getTime() - DECISION_DAYS * DAY;
    const dayInWindow = Math.floor((now.getTime() - windowStart) / DAY);
    const due = REMINDER_DAYS.filter((d) => dayInWindow >= d).length; // hány emlékeztető esedékes eddig
    if (due > sr.reminderStage) {
      // Csak a legutóbbi esedékest küldjük (ha a szerver állt, nem küldünk egyszerre többet).
      const claimed = await prisma.serviceRequest.updateMany({
        where: { id: sr.id, reminderStage: sr.reminderStage },
        data: { reminderStage: due },
      });
      if (claimed.count === 0) continue;
      try {
        await decisionReminder(sr, dayInWindow, deadline);
        reminders++;
      } catch (e) {
        console.error('Döntési emlékeztető sikertelen:', e);
      }
    }
  }
  return { reminders, closed };
}

// Felelősségbiztosítás lejárata: emlékeztető 30 és 3 nappal előtte, majd a lejárat napján.
async function insuranceReminders(now: Date): Promise<number> {
  const soon = new Date(now.getTime() + 30 * DAY);
  const profs = await prisma.professional.findMany({
    where: { hasInsurance: true, insuranceExpiry: { not: null, lte: soon }, insuranceReminderStage: { lt: 3 } },
    include: { user: { select: { name: true, email: true, market: true } }, categories: true },
  });
  let sent = 0;
  for (const p of profs) {
    const exp = p.insuranceExpiry!;
    const days = Math.ceil((exp.getTime() - now.getTime()) / DAY);
    const stage = days <= 0 ? 3 : days <= 3 ? 2 : 1;
    if (stage <= p.insuranceReminderStage) continue;
    const claimed = await prisma.professional.updateMany({
      where: { id: p.id, insuranceReminderStage: p.insuranceReminderStage },
      data: { insuranceReminderStage: stage },
    });
    if (claimed.count === 0) continue;
    const required = p.categories.some((c) => c.category === 'AUDITOR' || c.category === 'LAWYER');
    const dateText = exp.toLocaleDateString('hu-HU', { timeZone: 'Europe/Budapest', dateStyle: 'long' }).replace(/\.$/, '');
    try {
      await mailProvider(p, stage === 3 ? 'Lejárt a felelősségbiztosítása' : 'Hamarosan lejár a felelősségbiztosítása', [
        stage === 3
          ? `A profiljában megadott szakmai felelősségbiztosítás lejárt (lejárat: ${dateText}.).`
          : `A profiljában megadott szakmai felelősségbiztosítás hamarosan lejár (lejárat: ${dateText}.).`,
        required
          ? 'Könyvvizsgálói és ügyvédi igényre csak érvényes kötvénnyel adhat ajánlatot. Kérjük, a megújítás után frissítse a kötvény adatait a profiljában.'
          : 'Kérjük, a megújítás után frissítse a kötvény adatait a profiljában, hogy az ügyfelek továbbra is lássák.',
        `Profil szerkesztése: ${link(p.user?.market ?? p.country, '/szolgaltato')}`,
      ]);
      sent++;
    } catch (e) {
      console.error('Biztosítási emlékeztető sikertelen:', e);
    }
  }
  return sent;
}

// „Kapott megbízást?” emlékeztető a szolgáltatónak a kapcsolatfelvétel után 5 nappal, ha még nyitott
// az igény és nem jelzett. A válasz („igen”) esetén az ügyfél egy kattintással megerősítheti.
export const PROVIDER_OUTCOME_REMINDER_DAYS = 5;
async function providerOutcomeReminders(now: Date) {
  const due = await prisma.offer.findMany({
    where: {
      contactedAt: { lt: new Date(now.getTime() - PROVIDER_OUTCOME_REMINDER_DAYS * DAY) },
      providerOutcome: null,
      providerOutcomeReminderAt: null,
      status: { in: ['CONTACTED', 'RELEASED'] },
      serviceRequest: { status: { not: 'CLOSED' } },
    },
    include: {
      serviceRequest: { select: { id: true, categories: true, originMarket: true } },
      professional: { include: { user: { select: { name: true, email: true, market: true } } } },
    },
    take: 200,
  });
  let sent = 0;
  for (const o of due) {
    // Előbb jelöljük, hogy hiba esetén se menjen ki kétszer.
    const marked = await prisma.offer.updateMany({ where: { id: o.id, providerOutcomeReminderAt: null }, data: { providerOutcomeReminderAt: now } });
    if (!marked.count) continue;
    try {
      const t = await createActionToken({ kind: 'PROVIDER_OUTCOME', serviceRequestId: o.serviceRequestId, offerId: o.id, userId: o.professional.userId });
      const base = marketUrl(o.professional.user?.market ?? o.serviceRequest.originMarket, `/d/${t}`);
      await mailProvider(o.professional, 'Kapott megbízást?', [
        `Néhány napja kapcsolatba lépett Önnel egy ügyfél a(z) <strong>${categoryLabel(o.serviceRequest.categories)}</strong> területen leadott igénye alapján.`,
        `Kapott tőle megbízást? <a href="${base}?v=yes">Igen</a> · <a href="${base}?v=no">Még nem / nem</a>`,
        'A válasza segít, hogy a portál pontosan lássa, mennyi munkát hoz Önnek. Ha „igen”-t jelez, az ügyfelet megkérjük, hogy egy kattintással erősítse meg.',
      ]);
      sent++;
    } catch (e) {
      console.error('Szolgáltatói megbízás-emlékeztető sikertelen:', e);
    }
  }
  return sent;
}

// Díjmentes időszak vége előtt 14 nappal: mikor esedékes az első díj, és az ajánlási lehetőség (félárú hónap ajánlásonként).
async function trialEndNotices(now: Date): Promise<number> {
  const subs = await prisma.subscription.findMany({
    where: { status: 'TRIAL', trialEndNoticeAt: null, trialEnd: { gt: now, lte: new Date(now.getTime() + 14 * DAY) } },
    include: { professional: { include: { user: { select: { email: true, name: true, market: true } } } } },
  });
  let n = 0;
  for (const sub of subs) {
    const claimed = await prisma.subscription.updateMany({ where: { id: sub.id, trialEndNoticeAt: null }, data: { trialEndNoticeAt: now } });
    if (!claimed.count) continue;
    const prof: any = sub.professional;
    const end = (sub.trialEnd as Date).toLocaleDateString('hu-HU', { timeZone: 'Europe/Budapest', year: 'numeric', month: 'long', day: 'numeric' }).replace(/\.$/, '');
    let code = prof.referralCode as string | null;
    try {
      const { ensureReferralCode } = await import('@/lib/referrals');
      code = await ensureReferralCode(prof.id);
    } catch {
      /* a levél kód nélkül is elmegy */
    }
    const market = prof.user?.market ?? prof.country ?? 'HU';
    const left = Math.max(0, 12 - (prof.referralMonths ?? 0));
    await mailProvider(prof, 'Hamarosan lejár a díjmentes időszaka', [
      `Díjmentes időszaka hamarosan lejár. Utolsó díjmentes nap: ${end}. Ezután díjat csak azokban a hónapokban fizet, amelyekben ajánlatkérést kap, és csak azokért a szakterületeiért, amelyekre kérést kapott. A díjtáblát és a havi összesítőt a vezérlőpulton látja: ${link(market, '/szolgaltato')}`,
      left > 0
        ? `Ha ajánlja a portált kollégáinak, minden jóváhagyott ajánlás fél havidíjat ér: két ajánlással egy teljes havidíjat megspórol (még ${left} ilyen hónap érhető el).${code ? ` Meghívó linkje: ${marketUrl(market, `/szolgaltato-regisztracio?ajanlo=${code}`)}` : ''}`
        : 'Köszönjük, hogy ajánlásaival már a teljes 12 hónapot megszerezte.',
    ]).catch((e) => console.error('trial end notice failed:', e));
    n++;
  }
  return n;
}

/**
 * Havi összesítő a szolgáltatóknak (Gábor, 2026-12-14): a hónap lezárulta után, a következő hónap első napján, a teljes
 * hónap valós adatai alapján – mely szakterületeire kapott ajánlatkérést, mi volt díjmentes, mennyi a díj. Nem a hónap
 * közben, mert ott még változhat. Csak az kap levelet, akinek volt díjtétele (kérést kapott). A hónap végi terhelés
 * (aki kapott kérést, de nem adott ajánlatot) ugyanekkor történik majd, amikor a fizetés be van kötve.
 */
async function monthlySummaries(now: Date): Promise<number> {
  const month = prevMonthKey(monthKey(now));
  const KEY = 'monthlySummaryDone';
  const row = await prisma.appSetting.findUnique({ where: { key: KEY } });
  if (row?.value && row.value >= month) return 0;
  // Egyszerre csak egy futás vállalja (5 percenként hív az időzítő).
  const claim = row
    ? await prisma.appSetting.updateMany({ where: { key: KEY, value: row.value }, data: { value: month } })
    : await prisma.appSetting.create({ data: { key: KEY, value: month } }).then(() => ({ count: 1 })).catch(() => ({ count: 0 }));
  if (!claim.count) return 0;
  const charges = await prisma.monthlyCharge.findMany({
    where: { month },
    include: { professional: { include: { user: { select: { email: true, name: true, market: true } } } } },
    orderBy: { category: 'asc' },
  });
  const byProf = new Map<string, typeof charges>();
  for (const c of charges) byProf.set(c.professionalId, [...(byProf.get(c.professionalId) ?? []), c]);
  let n = 0;
  for (const list of byProf.values()) {
    const prof: any = list[0].professional;
    const market = prof.user?.market ?? prof.country ?? 'HU';
    const lines = list.map((c) => {
      const area = CATEGORY_MAP[c.category] ?? c.category;
      if (c.status === 'FREE') return `• ${area}: kapott ajánlatkérést – ${c.freeReason === 'CREDIT' ? 'jóváírt díjmentes hónap' : 'díjmentes időszakban'}, nem fizet.`;
      const halfNote = c.freeReason === 'HALF' ? ' (50% kedvezmény ajánlásért)' : '';
      if (c.status === 'PAID') return `• ${area}: kapott ajánlatkérést – ${priceText(c.priceNet)}${halfNote}, már kifizetve (ajánlatadáskor).`;
      if (c.freeReason === 'HALF') return `• ${area}: kapott ajánlatkérést – ${priceText(c.priceNet)}${halfNote}.`;
      if (c.status === 'PAID') return `• ${area}: kapott ajánlatkérést – ${priceText(c.priceNet)}, már kifizetve (ajánlatadáskor).`;
      return `• ${area}: kapott ajánlatkérést – ${priceText(c.priceNet)}.`;
    });
    const due = list.filter((c) => c.status === 'DUE').reduce((a, c) => a + c.priceNet, 0);
    await mailProvider(prof, `Havi összesítő – ${monthLabel(month)}`, [
      `${monthLabel(month)} hónapban az alábbi szakterületeire kapott ajánlatkérést:`,
      lines.join('<br/>'),
      'Azokért a szakterületeiért, amelyekre ebben a hónapban nem kapott kérést, nem fizet.',
      due > 0
        ? (BILLING_LIVE
            ? `Fizetendő a hónapra: ${priceText(due)}. Ezt a megadott fizetési módjára most terheljük.`
            : `Fizetendő a hónapra: ${priceText(due)}. A terhelésről külön értesítjük.`)
        : 'Ebben a hónapban nincs fizetendő díja.',
      `Részletek a vezérlőpulton, minden kérésnél a „Miért kaptam?” alatt: ${link(market, '/szolgaltato')}`,
    ]).catch((e) => console.error('monthly summary failed:', e));
    n++;
  }
  return n;
}

/**
 * Második kör (Gábor, 2026-12-15): ha egy kérésre a kiküldés után 48 órán belül 3-nál kevesebb ajánlat érkezett, a sorban
 * következő N illeszkedő szolgáltató is megkapja. Kérésenként egyszer; csak a kiküldési naplóval rendelkező kéréseknél.
 */
async function secondRounds(now: Date): Promise<number> {
  const cutoff = new Date(now.getTime() - SECOND_ROUND_HOURS * 60 * 60 * 1000);
  const reqs = await prisma.serviceRequest.findMany({
    where: {
      status: { in: ['ACTIVE', 'EXTENDED'] },
      secondRoundAt: null,
      createdAt: { lte: cutoff, gte: new Date(now.getTime() - 14 * DAY) },
      deliveries: { some: {} },
    },
    include: { _count: { select: { offers: true } } },
  });
  let n = 0;
  for (const r of reqs) {
    if ((r as any)._count.offers >= SECOND_ROUND_MIN_OFFERS) continue;
    if (isRequestExpired((r as any).deadline, (r as any).extendedDeadline)) continue;
    const claimed = await prisma.serviceRequest.updateMany({ where: { id: r.id, secondRoundAt: null }, data: { secondRoundAt: now } });
    if (!claimed.count) continue;
    const { _count, ...req } = r as any;
    const { notifyMatchingProfessionals } = await import('@/lib/matching');
    await notifyMatchingProfessionals([{ ...req, categories: req.categories ?? [] }], r.userId, { round: 2 }).catch((e) => console.error('second round failed:', e));
    n++;
  }
  return n;
}

export async function processWorkflow(now = new Date(), opts: { forceDigest?: boolean } = {}) {
  const digests = await sendDigests(now, !!opts.forceDigest);
  const { reminders, closed } = await runDecisionPhase(now);
  const insurance = await insuranceReminders(now);
  const outcomeReminders = await providerOutcomeReminders(now);
  const trialNotices = await trialEndNotices(now);
  const second = await secondRounds(now).catch((e) => { console.error('secondRounds:', e); return 0; });
  const monthly = await monthlySummaries(now).catch((e) => { console.error('monthlySummaries:', e); return 0; });
  const inviteReminderMails = await inviteReminders(now).catch((e) => { console.error('inviteReminders:', e); return 0; });
  // Meghívók: a címzett e-mail-címét 14 nap után töröljük (adatvédelmi tájékoztató!).
  await clearOldInviteEmails(now).catch((e) => console.error('clearOldInviteEmails:', e));
  // Megőrzés: a lezárt igények kérdés-válasz üzenetei 1 év után törlődnek (adatvédelmi tájékoztató!).
  await prisma.requestMessage.deleteMany({
    where: { serviceRequest: { status: 'CLOSED', closedAt: { lt: new Date(now.getTime() - 365 * DAY) } } },
  });
  // Lejárt egykattintásos linkek törlése.
  await prisma.actionToken.deleteMany({ where: { expiresAt: { lt: new Date(now.getTime() - 30 * DAY) } } });
  // Indulási feliratkozók: az értesítés után 30 nappal töröljük a címet (adatvédelmi tájékoztató!).
  await prisma.waitlist.deleteMany({ where: { notifiedAt: { lt: new Date(now.getTime() - 30 * DAY) } } });
  return { digests, reminders, closed, insurance, outcomeReminders, trialNotices, monthly, second, inviteReminderMails };
}
