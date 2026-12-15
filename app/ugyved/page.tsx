import { SeoProfessionHub, professionMetadata } from '@/app/_seo/seo-pages';

export const metadata = professionMetadata('ugyved');

export default function Page() {
  return <SeoProfessionHub profSlug="ugyved" />;
}
