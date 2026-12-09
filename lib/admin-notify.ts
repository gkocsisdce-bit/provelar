import { prisma } from '@/lib/prisma';

// Az adminnak szánt értesítések címzettjei: az ADMIN_EMAIL környezeti változó
// (vesszővel több cím is megadható), ennek hiányában az összes ADMIN szerepkörű felhasználó.
export async function getAdminEmails(): Promise<string[]> {
  const fromEnv = (process.env.ADMIN_EMAIL || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (fromEnv.length) return fromEnv;
  const admins = await prisma.user.findMany({ where: { role: 'ADMIN' }, select: { email: true } });
  return admins.map((a) => a.email).filter(Boolean);
}
