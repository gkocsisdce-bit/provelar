import type { MetadataRoute } from 'next';
import { BRAND_NAME } from '@/lib/brand';

// Webalkalmazás-leíró: telefonon a „Hozzáadás a kezdőképernyőhöz” ezt az ikont és nevet használja.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: BRAND_NAME,
    short_name: BRAND_NAME,
    start_url: '/',
    display: 'standalone',
    background_color: '#F4F5EF',
    theme_color: '#152324',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
