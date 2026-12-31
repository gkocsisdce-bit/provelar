import { LegalPage, V } from '@/components/legal-page';
import { OPERATOR, HOSTING } from '@/lib/legal';
import { seoAlternates } from '@/lib/seo';

export const metadata = {
  alternates: seoAlternates('/impresszum'),
  title: 'Impresszum',
  description: 'A Provelar üzemeltetőjének és tárhelyszolgáltatójának adatai.',
};

export default function ImprintPage() {
  return (
    <LegalPage title="Impresszum">
      <p>
        Az elektronikus kereskedelmi szolgáltatások, valamint az információs társadalommal összefüggő szolgáltatások
        egyes kérdéseiről szóló 2001. évi CVIII. törvény alapján közzétett adatok.
      </p>

      <h2>Az üzemeltető (szolgáltató)</h2>
      <table>
        <tbody>
          <tr><th>Név</th><td><V>{OPERATOR.name}</V></td></tr>
          <tr><th>Székhely</th><td><V>{OPERATOR.seat}</V></td></tr>
          <tr><th>Cégjegyzékszám / nyilvántartási szám</th><td><V>{OPERATOR.registry}</V></td></tr>
          <tr><th>Nyilvántartó bíróság / hatóság</th><td><V>{OPERATOR.registryCourt}</V></td></tr>
          <tr><th>Adószám</th><td><V>{OPERATOR.taxNumber}</V></td></tr>
          <tr><th>Közösségi adószám</th><td><V>{OPERATOR.euVatNumber}</V></td></tr>
          <tr><th>Képviselő</th><td><V>{OPERATOR.representative}</V></td></tr>
          <tr><th>E-mail</th><td><a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a></td></tr>
          <tr><th>Telefon</th><td><V>{OPERATOR.phone}</V></td></tr>
          <tr><th>Weboldal</th><td>{OPERATOR.website}</td></tr>
        </tbody>
      </table>

      <h2>Tárhelyszolgáltató</h2>
      <table>
        <tbody>
          <tr><th>Név</th><td>{HOSTING.name}</td></tr>
          <tr><th>Cím</th><td>{HOSTING.address}</td></tr>
          <tr><th>E-mail</th><td>{HOSTING.email}</td></tr>
          <tr><th>Weboldal</th><td>{HOSTING.web}</td></tr>
        </tbody>
      </table>

      <h2>A szolgáltatás jellege</h2>
      <p>
        A Provelar független, online ajánlatkérő platform. Az ügyfelek ajánlatot kérhetnek könyvelőktől,
        adótanácsadóktól, adószakértőktől, okleveles adószakértőktől, könyvvizsgálóktól és ügyvédektől. A platform üzemeltetője maga nem nyújt könyvelési,
        adótanácsadási, könyvvizsgálói vagy jogi szolgáltatást, és nem részese az ügyfél és a szolgáltató között
        létrejövő szerződésnek. Részletek az <a href="/aszf">Általános Szerződési Feltételekben</a>.
      </p>

      <h2>Panaszkezelés, vitarendezés</h2>
      <p>
        Panaszát a <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a> címre küldheti. Fogyasztói jogvita
        esetén a lakóhelye vagy tartózkodási helye szerint illetékes békéltető testülethez is fordulhat.
      </p>

      <h2>Adatforrások</h2>
      <p>A településadatok forrása: GeoNames (<a href="https://www.geonames.org" target="_blank" rel="noopener noreferrer">geonames.org</a>), Creative Commons Nevezd meg! 4.0 licenc (<a href="https://creativecommons.org/licenses/by/4.0/deed.hu" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>) alatt.</p>
    </LegalPage>
  );
}
