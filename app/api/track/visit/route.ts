export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Lightweight, anonymous visit counter. One row per browser session
// (the client only pings once per session via sessionStorage).
export async function POST() {
  try {
    await prisma.siteVisit.create({ data: {} });
    return NextResponse.json({ ok: true });
  } catch (error) {
    // Never let analytics break page rendering.
    console.error('Visit tracking error:', error);
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
