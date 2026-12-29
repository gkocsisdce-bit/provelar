import { BRAND_NAME } from '@/lib/brand';
import { marketUrl } from '@/lib/markets';
import { OPERATOR, TODO } from '@/lib/legal';

// Egységes levélkeret: sötét fejléc a logóval, arany vonal, fehér levéltörzs, halvány lábléc.
// A logó PNG, mert sok levelezőprogram nem jeleníti meg az SVG-t.

const MARKER = 'data-pv-layout';
const DARK = '#16211F';
const GOLD = '#C79F57';
const LINK = '#8A6A2F';

/** A törzsben lévő, stílus nélküli linkek visszafogott arany színt kapnak. */
function styleLinks(html: string): string {
  return html.replace(/<a (?![^>]*style=)/g, `<a style="color:${LINK};text-decoration:underline;" `);
}

export function emailLayout(inner: string, opts: { market?: string | null; footer?: string } = {}): string {
  if (inner.includes(MARKER)) return inner;
  const base = marketUrl(opts.market, '').replace(/\/$/, '');
  // Lábléc (Gábor, 2026-12-29): az üzemeltető cégneve és az info-cím; amíg a cég nincs bejegyezve, a régi lábléc marad.
  const footer =
    opts.footer ??
    (OPERATOR.name !== TODO
      ? `Ezt a levelet a(z) ${OPERATOR.name} (${OPERATOR.email}) küldte.`
      : `Ezt a levelet a(z) ${BRAND_NAME} küldte (${base.replace(/^https?:\/\//, '')}).`);
  return `<div ${MARKER}="1" style="background:#E9EAE4;padding:28px 12px;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-collapse:collapse;">
        <tr><td style="background:${DARK};padding:24px 32px;border-bottom:3px solid ${GOLD};">
          <table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:collapse;"><tr>
            <td style="vertical-align:middle;"><img src="${base}/email-logo-mark.png" width="52" height="52" alt="" style="display:block;border:0;" /></td>
            <td style="vertical-align:middle;padding-left:14px;font-family:Georgia,'Times New Roman',serif;font-size:22px;font-weight:bold;color:#F4F5EF;letter-spacing:0.5px;">${BRAND_NAME}</td>
          </tr></table>
        </td></tr>
        <tr><td style="padding:30px 32px 8px;font-size:15px;line-height:1.6;color:#1D2624;">
          ${styleLinks(inner)}
        </td></tr>
        <tr><td style="padding:22px 32px 28px;">
          <div style="border-top:1px solid #E3E1D8;padding-top:14px;font-size:12px;line-height:1.6;color:#7A817E;">${footer}</div>
        </td></tr>
      </table>
    </td></tr>
  </table>
</div>`;
}
