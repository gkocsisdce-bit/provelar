import { notFound } from 'next/navigation';
import { SeoShell, SeoLocationPage, locationMetadata } from '@/app/_seo/seo-pages';
import { seoLocation } from '@/lib/seo-pages';

// Helyi aloldal: a nyitási állapot élő adat, ezért minden kérésre frissen készül.
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ hely: string }> }) {
  const { hely } = await params;
  return locationMetadata('konyvvizsgalo', hely);
}

export default async function Page({ params }: { params: Promise<{ hely: string }> }) {
  const { hely } = await params;
  if (!seoLocation(hely)) notFound();
  return <SeoShell><SeoLocationPage profSlug="konyvvizsgalo" locSlug={hely} /></SeoShell>;
}
