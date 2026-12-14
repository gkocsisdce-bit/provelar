export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { providerViewForClient } from '@/lib/workflow';

// Ajánlatadás előtti előnézet: a szolgáltató névtelen profilja pontosan úgy, ahogy az ügyfél a kapcsolatfelvétel előtt látja,
// és a felsorolás, mi jelenik meg csak a kapcsolatfelvétel után.
export async function GET(request: Request) {
  const session = await auth();
  const userId = (session?.user as any)?.id;
  if (!userId) return NextResponse.json({ error: 'Bejelentkezés szükséges' }, { status: 401 });
  const requestId = new URL(request.url).searchParams.get('requestId') || 'elonezet';
  const prof = await prisma.professional.findUnique({ where: { userId }, include: { licenses: true, user: true } });
  if (!prof) return NextResponse.json({ error: 'Nincs szolgáltatói profil' }, { status: 404 });
  const anon = providerViewForClient(requestId, { status: 'SUBMITTED', professionalId: prof.id }, prof);
  const full: any = providerViewForClient(requestId, { status: 'CONTACTED', contactedAt: new Date(), professionalId: prof.id }, prof);
  const afterContact = [
    full.companyName && `Cégnév: ${full.companyName}`,
    full.name && `Név: ${full.name}`,
    full.email && `E-mail: ${full.email}`,
    full.phone && `Telefon: ${full.phone}`,
    full.website && `Weboldal: ${full.website}`,
    full.logoPath && 'Logó',
    full.servicesDescription && 'Szolgáltatások leírása',
  ].filter(Boolean);
  return NextResponse.json({ anon, afterContact });
}
