export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { sendNotificationEmail } from '@/lib/notifications';
import { marketUrl } from '@/lib/markets';
import { BRAND_NAME } from '@/lib/brand';

// Egyszeri értesítés a jóváhagyott ügyvédeknek, akik még nem jelölték meg, milyen ügytípusokat vállalnak.
// Mindenki legfeljebb egyszer kap levelet (a már értesítettek listája az AppSetting-ben).
const SENT_KEY = 'lawyerSubAreasNoticeSent';

async function admin() {
  const session = await auth();
  return session?.user && (session.user as any).role === 'ADMIN' ? (session.user as any) : null;
}

async function sentIds(): Promise<string[]> {
  const row = await prisma.appSetting.findUnique({ where: { key: SENT_KEY } });
  try { return row ? JSON.parse(row.value) : []; } catch { return []; }
}

async function pending() {
  const sent = new Set(await sentIds());
  const lawyers = await prisma.professional.findMany({
    where: { status: 'VALIDATED', lawyerSubAreas: { isEmpty: true }, categories: { some: { category: 'LAWYER' } } },
    select: { id: true, country: true, user: { select: { email: true, name: true, market: true } } },
  });
  return { all: lawyers.length, todo: lawyers.filter((l) => !sent.has(l.id)) };
}

export async function GET() {
  if (!(await admin())) return NextResponse.json({ error: 'Nincs jogosultság' }, { status: 403 });
  const p = await pending();
  return NextResponse.json({ notSet: p.all, toNotify: p.todo.length });
}

export async function POST() {
  const me = await admin();
  if (!me) return NextResponse.json({ error: 'Nincs jogosultság' }, { status: 403 });
  const p = await pending();
  const sent = await sentIds();
  let count = 0;
  for (const l of p.todo) {
    if (!l.user?.email) continue;
    const link = marketUrl(l.user.market ?? l.country, '/szolgaltato');
    await sendNotificationEmail({
      recipientEmail: l.user.email,
      market: l.user.market ?? l.country,
      subject: `Állítsa be, milyen ügyeket vállal – ${BRAND_NAME}`,
      body: `
        <p>Kedves ${l.user.name || 'Ügyvéd Úr/Hölgy'}!</p>
        <p>Az ügyfelek mostantól konkrét ügytípust jelölnek meg (például cégalapítás, munkaügyi vita, hagyatéki ügy), és ügytípusonként néhány kérdésre is válaszolnak, így az ajánlathoz pontosabb képet kap.</p>
        <p>A profiljában megjelölheti, milyen ügytípusokat vállal. Ezután csak az ezekbe eső ajánlatkérésekről értesítjük. Amíg nem jelöl meg semmit, továbbra is minden ügyvédi ajánlatkérést megkap.</p>
        <p>Beállítás a vezérlőpulton, a „Profil szerkesztése” gombbal: <a href="${link}">${link}</a></p>
        <p>Üdvözlettel,<br/>${BRAND_NAME}</p>`,
    });
    sent.push(l.id);
    count++;
  }
  await prisma.appSetting.upsert({ where: { key: SENT_KEY }, update: { value: JSON.stringify(sent) }, create: { key: SENT_KEY, value: JSON.stringify(sent) } });
  await logAudit({ action: 'LAWYER_SUBAREAS_NOTICE', entityType: 'Professional', entityId: 'bulk', userId: me.id, details: `sent=${count}` }).catch(() => {});
  return NextResponse.json({ sent: count });
}
