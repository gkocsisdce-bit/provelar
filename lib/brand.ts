// A márkanév egy helyen: a NEXT_PUBLIC_BRAND_NAME környezeti változóval felülírható.
// A magyarázó alcím piaconként a lib/markets.ts-ben van (tagline).
// Írásmód (Gábor, 2026-12-15): a szövegben mindenhol „Provelar”, a logóban PROVELAR. A szerverek
// beállításaiban még a régi „ProVelar” állhat, ezt is az új alakra fordítjuk.
const RAW_BRAND = process.env.NEXT_PUBLIC_BRAND_NAME || 'Provelar';
export const BRAND_NAME = RAW_BRAND === 'ProVelar' ? 'Provelar' : RAW_BRAND;
