import { SeoShell, SeoProfessionHub, professionMetadata } from '@/app/_seo/seo-pages';

export const metadata = professionMetadata('adotanacsado');

export default function Page() {
  return <SeoShell><SeoProfessionHub profSlug="adotanacsado" /></SeoShell>;
}
