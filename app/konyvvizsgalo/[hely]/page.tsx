import { SeoLocationPage, locationMetadata } from '@/app/_seo/seo-pages';

// Helyi aloldal: a nyitási állapot élő adat, ezért minden kérésre frissen készül.
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ hely: string }> }) {
  const { hely } = await params;
  return locationMetadata('konyvvizsgalo', hely);
}

export default async function Page({ params }: { params: Promise<{ hely: string }> }) {
  const { hely } = await params;
  return <SeoLocationPage profSlug="konyvvizsgalo" locSlug={hely} />;
}
