export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createLoginToken, loginLinkUrl, safePath, tokenOwner, LOGIN_LINK_MINUTES } from '@/lib/login-tokens';
import { sendNotificationEmail } from '@/lib/notifications';
import { BRAND_NAME } from '@/lib/brand';
import { logAudit } from '@/lib/audit';

// „Belépés e-mailes linkkel” (Gábor, 2026-12-16). Mindig ugyanazt válaszolja, hogy ne derüljön ki, létezik-e a fiók.
const hits = new Map<string, number[]>();
function limited(key: string, max: number) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < 15 * 60_000);
  list.push(now);
  hits.set(key, list);
  return list.length > max;
}

export async function POST(request: Request) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'ismeretlen';
  const body = await request.json().catch(() => ({}));
  // Lejárt linkről egy kattintással: a régi token azonosítja a fiókot, az e-mail-címet nem kell beírni.
  const fromToken = typeof body?.token === 'string' && body.token ? await tokenOwner(body.token) : null;
  const email = fromToken ? fromToken.email.toLowerCase() : typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const ok = NextResponse.json({ success: true });
  if (!email || limited(`ip:${ip}`, 10) || limited(`em:${email}`, 3)) return ok;
  const user = fromToken ?? (await prisma.user.findFirst({ where: { email: { equals: email, mode: 'insensitive' } } }));
  if (!user || user.status === 'SUSPENDED') return ok;
  const dest = user.role === 'PROFESSIONAL' ? '/szolgaltato' : user.role === 'ADMIN' ? '/admin' : safePath(body?.to);
  const url = loginLinkUrl(user.market, await createLoginToken(user.id), dest);
  await sendNotificationEmail({
    notificationId: process.env.NOTIF_ID_BELEPOLINK || '',
    recipientEmail: user.email,
    subject: `Belépőlink – ${BRAND_NAME}`,
    body: `<p>Belépőlinket kért a ${BRAND_NAME} fiókjához.</p>
      <p><a href="${url}" style="display:inline-block;background:#C79F57;color:#1E2A27;padding:10px 20px;border-radius:6px;text-decoration:none;">Belépek</a></p>
      <p style="color:#666;font-size:13px;">A link egyszer használható, és ${LOGIN_LINK_MINUTES} percig érvényes. Ha nem Ön kérte, nincs teendője: a link mások számára nem jelent hozzáférést, amíg nem kapják meg ezt a levelet.</p>`,
  }).catch((e) => console.error('login-link mail failed:', e));
  await logAudit({ action: 'LOGIN_LINK_SENT', entityType: 'User', entityId: user.id }).catch(() => {});
  return ok;
}
