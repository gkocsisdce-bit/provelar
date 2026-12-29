import nodemailer from 'nodemailer';
import { prisma } from '@/lib/prisma';
import { BRAND_NAME } from '@/lib/brand';
import { getMarketConfig } from '@/lib/markets';
import { emailLayout } from '@/lib/email-layout';

// E-mail-küldés SMTP-n keresztül, szolgáltatófüggetlenül (Rackhost, Brevo, Mailjet, Postmark…):
// csak a környezeti változókat kell beállítani.
//
//   SMTP_HOST, SMTP_PORT (587), SMTP_USER, SMTP_PASS, SMTP_SECURE (true csak 465-ös portnál)
//   MAIL_FROM_HU = "Provelar <ertesites@provelar.hu>"   – piaconként; hiányában MAIL_FROM
//   MAIL_MAX_PER_HOUR = 150  – a levelezőszerver óránkénti korlátja alatt maradunk (0 = nincs korlát)
//   MAIL_MODE = capture      – tesztkörnyezet: semmi nem megy ki, a levelek csak az adatbázisba
//                              kerülnek, és az adminból (/admin/teszt-levelek) olvashatók
//
// Minden levél előbb a kimenő sorba (EmailOutbox) kerül, majd azonnal megpróbáljuk elküldeni.
// Ha nem sikerül, vagy elértük az óránkénti korlátot, a sor később újrapróbálja
// (processOutbox – a szerveren 5 percenként futó ütemezett feladat hívja).

const MAX_ATTEMPTS = 8;
// Újrapróbálási időközök percben: 5 perc, 15 perc, 1 óra, 3 óra, 6 óra, majd 12 óránként.
const BACKOFF_MINUTES = [5, 15, 60, 180, 360, 720, 720, 720];

let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter | null {
  if (transporter) return transporter;
  const host = process.env.SMTP_HOST;
  if (!host) return null;
  const port = Number(process.env.SMTP_PORT || 587);
  transporter = nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE === 'true' || port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  return transporter;
}

function senderFor(market: string | null | undefined): string {
  const code = getMarketConfig(market).code;
  const explicit = process.env[`MAIL_FROM_${code}`] || process.env.MAIL_FROM;
  if (explicit) return explicit;
  const host = new URL(getMarketConfig(market).url).hostname.replace(/^www\./, '');
  return `${BRAND_NAME} <ertesites@${host}>`;
}

/** Elértük-e az óránkénti küldési korlátot (MAIL_MAX_PER_HOUR). */
async function hourlyLimitReached(): Promise<boolean> {
  const limit = Number(process.env.MAIL_MAX_PER_HOUR || 0);
  if (!limit) return false;
  const sent = await prisma.emailOutbox.count({
    where: { status: 'SENT', sentAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
  });
  return sent >= limit;
}

type OutboxRow = { id: string; to: string; replyTo: string | null; subject: string; html: string; market: string | null; attempts: number };

export function isMailCaptureMode(): boolean {
  return process.env.MAIL_MODE === 'capture';
}

async function deliver(row: OutboxRow): Promise<boolean> {
  if (isMailCaptureMode()) {
    // Tesztkörnyezet: nem küldjük el, csak „elküldöttnek” jelöljük, hogy a felületen olvasható legyen.
    await prisma.emailOutbox.update({ where: { id: row.id }, data: { status: 'SENT', sentAt: new Date(), attempts: row.attempts + 1, lastError: 'capture' } });
    console.log(`[teszt-levél] ${row.to}: ${row.subject}`);
    return true;
  }
  const t = getTransporter();
  const attempts = row.attempts + 1;
  try {
    if (!t) throw new Error('SMTP nincs beállítva');
    if (await hourlyLimitReached()) {
      // Nem számít sikertelen próbálkozásnak: 10 perc múlva újra.
      await prisma.emailOutbox.update({
        where: { id: row.id },
        data: { nextAttemptAt: new Date(Date.now() + 10 * 60 * 1000), lastError: 'óránkénti korlát' },
      });
      return false;
    }
    await t.sendMail({ from: senderFor(row.market), to: row.to, replyTo: row.replyTo ?? undefined, subject: row.subject, html: row.html });
    await prisma.emailOutbox.update({ where: { id: row.id }, data: { status: 'SENT', sentAt: new Date(), attempts, lastError: null } });
    return true;
  } catch (error: any) {
    const msg = String(error?.message || error).slice(0, 500);
    const failed = attempts >= MAX_ATTEMPTS;
    const wait = BACKOFF_MINUTES[Math.min(attempts - 1, BACKOFF_MINUTES.length - 1)];
    await prisma.emailOutbox
      .update({
        where: { id: row.id },
        data: {
          attempts,
          lastError: msg,
          status: failed ? 'FAILED' : 'PENDING',
          nextAttemptAt: new Date(Date.now() + wait * 60 * 1000),
        },
      })
      .catch(() => {});
    console.error(`E-mail küldése sikertelen (${attempts}. próbálkozás, ${row.to}): ${msg}`);
    return false;
  }
}

export async function sendNotificationEmail({
  subject,
  body,
  recipientEmail,
  replyTo,
  market,
}: {
  /** Régi (Abacus) értesítési azonosító – már nem használt, a meglévő hívások miatt elfogadjuk. */
  notificationId?: string;
  subject: string;
  body: string;
  recipientEmail: string;
  replyTo?: string;
  /** A címzett piaca: ebből jön a feladó domainje (pl. provelar.hu). */
  market?: string | null;
}): Promise<{ success: boolean; queued?: boolean; error?: string }> {
  if (!recipientEmail) return { success: false, error: 'no recipient' };
  body = emailLayout(body, { market });
  let row: OutboxRow;
  try {
    row = await prisma.emailOutbox.create({
      data: { to: recipientEmail, replyTo: replyTo ?? null, subject, html: body, market: market ?? null },
    });
  } catch (e: any) {
    // Ha a sorba írás nem sikerül, legalább egy közvetlen küldést megpróbálunk.
    console.error('E-mail sorba írása sikertelen, közvetlen küldés:', e?.message || e);
    if (isMailCaptureMode()) return { success: false, error: 'capture mode' };
    const t = getTransporter();
    if (!t) return { success: false, error: 'SMTP not configured' };
    try {
      await t.sendMail({ from: senderFor(market), to: recipientEmail, replyTo, subject, html: body });
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message };
    }
  }
  const ok = await deliver(row);
  return ok ? { success: true } : { success: false, queued: true };
}

/** Az esedékes, még el nem küldött levelek újrapróbálása, és a régi elküldöttek törlése. */
export async function processOutbox(limit = 50): Promise<{ sent: number; pending: number; failed: number; purged: number }> {
  const due = await prisma.emailOutbox.findMany({
    where: { status: 'PENDING', nextAttemptAt: { lte: new Date() } },
    orderBy: { nextAttemptAt: 'asc' },
    take: limit,
  });
  let sent = 0;
  for (const row of due) {
    if (await deliver(row)) sent++;
    else if (await hourlyLimitReached()) break; // korlát: a többit majd a következő futás viszi
  }
  const purged = await prisma.emailOutbox.deleteMany({
    where: { status: 'SENT', sentAt: { lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
  });
  // Megőrzési idők (adatvédelmi tájékoztató): a végleg sikertelen levelek 30 nap, a műveleti napló 2 év után törlődik.
  await prisma.emailOutbox.deleteMany({
    where: { status: 'FAILED', createdAt: { lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
  });
  await prisma.auditLog.deleteMany({
    where: { createdAt: { lt: new Date(Date.now() - 2 * 365 * 24 * 60 * 60 * 1000) } },
  });
  // A betekintési napló (függetlenségi szabályzat): a lezárt hozzáférések a lezárástól számított 2 év után törlődnek.
  await prisma.offerAccess.deleteMany({
    where: { closedAt: { lt: new Date(Date.now() - 2 * 365 * 24 * 60 * 60 * 1000) } },
  });
  const [pending, failed] = await Promise.all([
    prisma.emailOutbox.count({ where: { status: 'PENDING' } }),
    prisma.emailOutbox.count({ where: { status: 'FAILED' } }),
  ]);
  return { sent, pending, failed, purged: purged.count };
}
