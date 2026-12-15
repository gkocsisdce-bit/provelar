import { SeoProfessionHub, professionMetadata } from '@/app/_seo/seo-pages';

export const metadata = professionMetadata('konyvvizsgalo');

export default function Page() {
  return <SeoProfessionHub profSlug="konyvvizsgalo" />;
}
