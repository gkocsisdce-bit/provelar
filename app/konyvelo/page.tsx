import { SeoShell, SeoProfessionHub, professionMetadata } from '@/app/_seo/seo-pages';

export const metadata = professionMetadata('konyvelo');

export default function Page() {
  return <SeoShell><SeoProfessionHub profSlug="konyvelo" /></SeoShell>;
}
