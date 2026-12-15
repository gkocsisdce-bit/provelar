import { SeoProfessionHub, professionMetadata } from '@/app/_seo/seo-pages';

export const metadata = professionMetadata('konyvelo');

export default function Page() {
  return <SeoProfessionHub profSlug="konyvelo" />;
}
