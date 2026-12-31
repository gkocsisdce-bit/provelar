// Meghívók (Gábor, 2026-12-16): szövegek és szabályok, adatbázis nélkül (tesztelhető).
import { BRAND_NAME } from '@/lib/brand';

export const INVITE_BONUS_DAYS = 14; // ennyi napon belül kell regisztrálnia a meghívottnak, hogy az ajánló jutalmat kapjon
export const INVITE_REMINDER_DAY = 7; // a meghívó ennyi nap után egy levelet kap a még nem regisztrált meghívottakról
export const INVITE_DAILY_LIMIT = 10; // portálról küldhető meghívók naponta, tagonként
const DAY = 864e5;

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function cleanDisplayName(v: unknown): string {
  return String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
}

export function cleanMessage(v: unknown): string {
  return String(v ?? '').replace(/\r/g, '').trim().slice(0, 600);
}

export function inviteLink(base: string, code: string, token?: string | null): string {
  const root = base.replace(/\/$/, '');
  return `${root}/szolgaltato-regisztracio?ajanlo=${encodeURIComponent(code)}${token ? `&m=${encodeURIComponent(token)}` : ''}`;
}

/** Jár-e az ajánlónak jutalom: a meghívott a meghívótól (vagy a link első megnyitásától) számított 14 napon belül regisztrált. */
export function bonusEligible(startedAt: Date | null | undefined, registeredAt: Date): boolean {
  if (!startedAt) return false;
  const diff = registeredAt.getTime() - startedAt.getTime();
  return diff >= -60_000 && diff <= INVITE_BONUS_DAYS * DAY;
}

export function bonusDeadline(startedAt: Date): Date {
  return new Date(startedAt.getTime() + INVITE_BONUS_DAYS * DAY);
}

export const INVITE_SUBJECT = `Meghívó a ${BRAND_NAME}-ra`;

/** A meghívó szövege (a saját levelezőből küldött változat is ezt kapja, egyszerű szövegként). */
export function invitePlainText(displayName: string, link: string, message?: string): string {
  return [
    message ? `${message}\n` : '',
    `Ajánló: ${displayName}`,
    '',
    `A ${BRAND_NAME} ellenőrzött könyvelőket, adótanácsadókat, könyvvizsgálókat és ügyvédeket köt össze az ajánlatot kérő ügyfelekkel.`,
    'A szolgáltató csak azokért a hónapokért fizet, amelyekben neki szóló ajánlatkérést kap. Az alapítói helyek száma régiónként korlátozott.',
    `Regisztráció: ${link}`,
  ].filter((l, i) => i !== 0 || l).join('\n');
}

/** A portálról küldött meghívó levél törzse (HTML). */
export function inviteEmailHtml(displayName: string, link: string, message?: string): string {
  const msg = message ? `<p style="white-space:pre-line;border-left:3px solid #C0923E;padding-left:12px;">${esc(message)}</p>` : '';
  return `
    <p><strong>Ajánló: ${esc(displayName)}</strong></p>
    ${msg}
    <p>A ${BRAND_NAME} ellenőrzött könyvelőket, adótanácsadókat, könyvvizsgálókat és ügyvédeket köt össze az ajánlatot kérő ügyfelekkel.
    A szolgáltató csak azokért a hónapokért fizet, amelyekben neki szóló ajánlatkérést kap.</p>
    <p>Az alapítói helyek száma régiónként és szakterületenként korlátozott: aki most csatlakozik, kedvezményes alapítói díjat fizet.</p>
    <p><a href="${esc(link)}" style="display:inline-block;background:#152324;color:#F4F5EF;padding:10px 18px;border-radius:6px;text-decoration:none;">Regisztráció</a></p>
    <p style="color:#6b7280;font-size:12px;margin-top:24px;">Ezt a levelet ${esc(displayName)} kérésére küldtük. Az Ön e-mail-címét csak az ajánlás nyomon követésére,
    legfeljebb ${INVITE_BONUS_DAYS} napig őrizzük, utána töröljük; további levelet nem küldünk Önnek.</p>
  `;
}

export function mailtoHref(to: string, subject: string, body: string): string {
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
