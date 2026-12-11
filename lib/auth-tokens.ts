import crypto from 'crypto';
import { BRAND_NAME } from '@/lib/brand';
import { marketUrl } from '@/lib/markets';

export function generateCode(): string {
  // 6 jegyű numerikus kód
  return String(crypto.randomInt(0, 1000000)).padStart(6, '0');
}

export function generateToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

// A levelekben szereplő hivatkozások a felhasználó piacának domainjére mutatnak (pl. https://provelar.hu).
export function appBaseUrl(market?: string | null): string {
  return marketUrl(market, '').replace(/\/$/, '');
}

const BRAND = BRAND_NAME;
const PRIMARY = '#152324';

function shell(inner: string): string {
  return `
  <div style="background:#f3f4f6;padding:32px 0;font-family:Arial,Helvetica,sans-serif;">
    <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
      <div style="background:${PRIMARY};padding:20px 32px;">
        <span style="color:#ffffff;font-size:18px;font-weight:bold;">${BRAND}</span>
      </div>
      <div style="padding:32px;color:#111827;">
        ${inner}
      </div>
      <div style="padding:16px 32px;background:#f9fafb;color:#9ca3af;font-size:12px;text-align:center;">
        Ezt az emailt a(z) ${BRAND} küldte. Ha nem Ön kezdeményezte, hagyja figyelmen kívül.
      </div>
    </div>
  </div>`;
}

export function buildVerificationEmail(code: string, magicLink: string): string {
  return shell(`
    <h2 style="margin:0 0 8px;font-size:20px;">Erősítse meg az email címét</h2>
    <p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.5;">
      Köszönjük a regisztrációt! A fiók aktiválásához erősítse meg email címét az alábbi kóddal, vagy a megerősítő gombbal.
    </p>
    <p style="margin:0 0 8px;color:#6b7280;font-size:13px;">Megerősítő kód:</p>
    <div style="font-size:32px;font-weight:bold;letter-spacing:8px;color:${PRIMARY};background:#F4F5EF;border-radius:8px;padding:16px;text-align:center;margin:0 0 24px;">${code}</div>
    <div style="text-align:center;color:#9ca3af;font-size:13px;margin:0 0 24px;">— vagy —</div>
    <div style="text-align:center;margin:0 0 8px;">
      <a href="${magicLink}" style="display:inline-block;background:#111827;color:#ffffff;text-decoration:none;padding:14px 28px;border-radius:8px;font-size:15px;font-weight:bold;">Megerősítés egy kattintással</a>
    </div>
    <p style="margin:16px 0 0;color:#9ca3af;font-size:12px;">A kód és a link 24 órán át érvényes.</p>
  `);
}

export function buildResetEmail(resetLink: string): string {
  return shell(`
    <h2 style="margin:0 0 8px;font-size:20px;">Jelszó visszaállítása</h2>
    <p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.5;">
      Jelszó-visszaállítási kérelmet kaptunk a fiókjához. Az új jelszó beállításához kattintson az alábbi gombra.
    </p>
    <div style="text-align:center;margin:0 0 8px;">
      <a href="${resetLink}" style="display:inline-block;background:${PRIMARY};color:#ffffff;text-decoration:none;padding:14px 28px;border-radius:8px;font-size:15px;font-weight:bold;">Új jelszó beállítása</a>
    </div>
    <p style="margin:16px 0 0;color:#9ca3af;font-size:12px;">A link 1 órán át érvényes. Ha nem Ön kérte, hagyja figyelmen kívül ezt az emailt.</p>
  `);
}

export function buildPasswordChangedEmail(when: string, forgotLink: string, contactEmail: string): string {
  return shell(`
    <h2 style="margin:0 0 8px;font-size:20px;">Jelszava megváltozott</h2>
    <p style="margin:0 0 16px;color:#374151;font-size:14px;line-height:1.5;">
      Értesítjük, hogy ${BRAND}-fiókja jelszavát ${when} megváltoztatták. A korábbi jelszó már nem érvényes.
    </p>
    <p style="margin:0 0 16px;color:#374151;font-size:14px;line-height:1.5;">
      Ha Ön változtatta meg, nincs további teendője.
    </p>
    <p style="margin:0 0 24px;color:#374151;font-size:14px;line-height:1.5;">
      <strong>Ha nem Ön kezdeményezte</strong>, valaki hozzáférhetett a fiókjához vagy az e-mail-fiókjához. Kérjük, haladéktalanul:
    </p>
    <ol style="margin:0 0 24px;padding-left:20px;color:#374151;font-size:14px;line-height:1.6;">
      <li>állítson be új jelszót az alábbi gombbal,</li>
      <li>változtassa meg az e-mail-fiókja jelszavát is,</li>
      <li>és jelezze nekünk: <a href="mailto:${contactEmail}" style="color:${PRIMARY};">${contactEmail}</a>.</li>
    </ol>
    <div style="text-align:center;margin:0 0 8px;">
      <a href="${forgotLink}" style="display:inline-block;background:${PRIMARY};color:#ffffff;text-decoration:none;padding:14px 28px;border-radius:8px;font-size:15px;font-weight:bold;">Új jelszó beállítása</a>
    </div>
  `);
}
