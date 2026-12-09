// A márkanév egy helyen: a NEXT_PUBLIC_BRAND_NAME környezeti változóval felülírható.
// A magyarázó alcím piaconként a lib/markets.ts-ben van (tagline).
export const BRAND_NAME = process.env.NEXT_PUBLIC_BRAND_NAME || 'ProVelar';
