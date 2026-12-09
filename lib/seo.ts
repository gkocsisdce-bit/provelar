import { hreflangAlternates, type MarketCode } from '@/lib/markets';

// Oldalankénti canonical és hreflang. A canonical relatív: a piac domainjéhez képest értendő
// (a layout metadataBase-e a piac URL-je), a hreflang abszolút URL-eket sorol fel minden élő piacra.
// Ha egy oldal piaconként más útvonalon érhető el (pl. /igeny vs. /anfrage), add meg a paths-ban.
export function seoAlternates(path: string, paths?: Partial<Record<MarketCode, string>>) {
  return { canonical: path, languages: hreflangAlternates(path, paths) };
}
