import { LegalPage, V } from '@/components/legal-page';
import { OPERATOR, HOSTING, MAIL_PROVIDER } from '@/lib/legal';
import { seoAlternates } from '@/lib/seo';

export const metadata = {
  alternates: seoAlternates('/adatvedelem'),
  title: 'Adatvédelmi tájékoztató',
  description: 'Hogyan kezeli a Provelar az ügyfelek és a szolgáltatók személyes adatait.',
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Adatvédelmi tájékoztató">
      <p>
        Ez a tájékoztató az Európai Parlament és a Tanács (EU) 2016/679 rendelete (általános adatvédelmi rendelet,
        GDPR) és az információs önrendelkezési jogról és az információszabadságról szóló 2011. évi CXII. törvény
        alapján bemutatja, hogyan kezeljük a Provelar platform (provelar.hu) használata során megadott személyes
        adatokat.
      </p>

      <h2>1. Az adatkezelő</h2>
      <table>
        <tbody>
          <tr><th>Név</th><td><V>{OPERATOR.name}</V></td></tr>
          <tr><th>Székhely</th><td><V>{OPERATOR.seat}</V></td></tr>
          <tr><th>Cégjegyzékszám</th><td><V>{OPERATOR.registry}</V></td></tr>
          <tr><th>Adatvédelmi kérdések</th><td><a href={`mailto:${OPERATOR.privacyEmail}`}>{OPERATOR.privacyEmail}</a></td></tr>
        </tbody>
      </table>

      <h2>2. Milyen adatokat, milyen célból és jogalapon kezelünk?</h2>
      <table>
        <thead>
          <tr><th>Adatkör</th><th>Cél</th><th>Jogalap</th><th>Megőrzés</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>Fiók: név, e-mail-cím, telefonszám (ha megadja), jelszó (csak egyirányú titkosítással, visszafejthetetlen formában)</td>
            <td>regisztráció, belépés, kapcsolattartás, értesítések küldése</td>
            <td>szerződés teljesítése (GDPR 6. cikk (1) b)</td>
            <td>a fiók törléséig</td>
          </tr>
          <tr>
            <td>Ajánlatkérés: az igény leírása és adatai (pl. cégforma, tevékenység, település, határidő), nyelv, célország</td>
            <td>az igény továbbítása az illeszkedő szolgáltatóknak, ajánlatok fogadása</td>
            <td>szerződés teljesítése (GDPR 6. cikk (1) b)</td>
            <td>a fiók törléséig</td>
          </tr>
          <tr>
            <td>Szolgáltatói profil: cégnév, székhely, adószám, engedélyek és azonosítóik, felelős személyek neve, működési terület, nyelvek, bemutatkozás, logó, bemutatkozó PDF</td>
            <td>a jogosultság ellenőrzése, a profil működtetése, párosítás</td>
            <td>szerződés teljesítése (GDPR 6. cikk (1) b); az engedélyek ellenőrzése: jogos érdek (6. cikk (1) f) – a platform megbízhatósága</td>
            <td>a fiók törléséig</td>
          </tr>
          <tr>
            <td>Ajánlatok: díj, feltételek, üzenetek; az ajánlat megnyitásának és elfogadásának ideje</td>
            <td>az ajánlatkérési folyamat lebonyolítása</td>
            <td>szerződés teljesítése (GDPR 6. cikk (1) b)</td>
            <td>a fiók törléséig</td>
          </tr>
          <tr>
            <td>Értesítés az indulásról: e-mail-cím, megye, (ha megadja) a keresett szakterületek, a feliratkozás ideje</td>
            <td>egyszeri értesítés arról, hogy az Ön megyéjében elindult az ajánlatkérés; a megyénkénti indulás tervezése (összesített számok)</td>
            <td>hozzájárulás (GDPR 6. cikk (1) a); bármikor visszavonható a levelekben található leiratkozó linkkel</td>
            <td>az értesítés elküldése után 30 nap, leiratkozáskor azonnali törlés</td>
          </tr>
          <tr>
            <td>Számlázási adatok (előfizetés esetén)</td>
            <td>számla kiállítása, megőrzése</td>
            <td>jogi kötelezettség (GDPR 6. cikk (1) c; a számvitelről szóló 2000. évi C. törvény 169. §)</td>
            <td>8 év</td>
          </tr>
          <tr>
            <td>Kimenő e-mailek tartalma és kézbesítési állapota</td>
            <td>a levelek megbízható kézbesítése, újrapróbálás</td>
            <td>jogos érdek (GDPR 6. cikk (1) f)</td>
            <td>elküldés után 30 nap</td>
          </tr>
          <tr>
            <td>Műveleti napló (ki, mikor, milyen műveletet végzett, pl. jóváhagyás)</td>
            <td>visszaélések megelőzése, utólagos ellenőrizhetőség</td>
            <td>jogos érdek (GDPR 6. cikk (1) f)</td>
            <td>2 év</td>
          </tr>
          <tr>
            <td>Forráskövetés: honnan érkezett a látogató az oldalra (a kereső vagy a hivatkozó weboldal neve, kampányjelölés), ha ajánlatot kér vagy szolgáltatóként regisztrál</td>
            <td>annak mérése, melyik csatornán találnak ránk az ügyfelek és a szolgáltatók</td>
            <td>jogos érdek (GDPR 6. cikk (1) f); a böngészőben csak a munkamenet végéig tároljuk, azonosítót és IP-címet nem rögzítünk</td>
            <td>az ajánlatkéréssel, illetve a szolgáltatói fiókkal együtt</td>
          </tr>
          <tr>
            <td>Kollégameghívó: a meghívott kolléga e-mail-címe (ha a szolgáltató megadja), a meghívó ideje és állapota (megnyitotta, regisztrált)</td>
            <td>az ajánlás nyomon követése és a kedvezmény jóváírása a meghívó szolgáltatónak</td>
            <td>jogos érdek (GDPR 6. cikk (1) f); a meghívót a szolgáltató a saját levelezőjéből küldi, a portál a kollégának nem ír</td>
            <td>14 nap, utána az e-mail-cím törlődik</td>
          </tr>
          <tr>
            <td>Betekintési napló: ki, mikor és milyen okból (a szolgáltató kérése, az ügyfél bejelentése vagy jogszabályi
            kötelezettség) nyitott meg egy ajánlatot; a kérés vagy bejelentés szövege</td>
            <td>annak ellenőrizhetősége, hogy az ajánlatokhoz csak a Függetlenségi szabályzatban meghatározott esetekben
            férnek hozzá; panaszok kivizsgálása</td>
            <td>jogos érdek (GDPR 6. cikk (1) f)</td>
            <td>a hozzáférés lezárásától számított 2 év</td>
          </tr>
          <tr>
            <td>Tiltólista: azok adószáma, adóazonosító jele vagy e-mail-címe, akik a Függetlenségi szabályzat szerint nem
            lehetnek szolgáltatók (az üzemeltető tulajdonosa, közeli hozzátartozói és a hozzájuk kapcsolódó vállalkozások)</td>
            <td>a kizárás ellenőrzése a regisztrációnál</td>
            <td>jogos érdek (GDPR 6. cikk (1) f) – a platform semlegessége</td>
            <td>amíg a kizárás fennáll</td>
          </tr>
          <tr>
            <td>Webszerver-napló (IP-cím, időpont, megnyitott cím, böngésző típusa)</td>
            <td>biztonság, támadások kivédése, hibakeresés</td>
            <td>jogos érdek (GDPR 6. cikk (1) f)</td>
            <td>legfeljebb 14 nap</td>
          </tr>
          <tr>
            <td>Alkalmazásnapló (hibaüzenetek, esetenként a címzett e-mail-címe)</td>
            <td>hibakeresés, a működés ellenőrzése</td>
            <td>jogos érdek (GDPR 6. cikk (1) f)</td>
            <td>legfeljebb 14 nap</td>
          </tr>
          <tr>
            <td>Mentések (a fenti adatok másolata)</td>
            <td>adatvesztés elleni védelem</td>
            <td>jogos érdek (GDPR 6. cikk (1) f)</td>
            <td>legfeljebb 14 nap</td>
          </tr>
        </tbody>
      </table>
      <p>
        A jogos érdeken alapuló adatkezeléssel szemben Ön tiltakozhat; ilyenkor megvizsgáljuk, hogy az adatkezelés
        folytatását igazolják-e kényszerítő erejű jogos okok.
      </p>

      <h2>3. Kik ismerhetik meg az adatokat?</h2>
      <h3>3.1. Szolgáltatók és ügyfelek egymás között</h3>
      <ul>
        <li>
          Az ajánlatkérés tartalmát és a kérő nevét azok a jóváhagyott szolgáltatók látják, akiknek a szakterülete,
          országa, nyelve és működési területe illeszkedik az igényhez.
        </li>
        <li>
          Az ügyfél elérhetősége (e-mail-cím, telefonszám) csak annak a szolgáltatónak jut el, akinek az ajánlatát
          az ügyfél elfogadja.
        </li>
        <li>
          A szolgáltató elérhetőségét az ügyfél akkor látja, amikor az ajánlatát megnyitja. A szolgáltató
          nyilvános bemutatkozó adatai (cégnév, logó, bemutatkozás) az ajánlat mellett jelennek meg.
        </li>
        <li>
          Az ajánlat elfogadása után az ügyfél és a szolgáltató önálló adatkezelőként kezeli egymás adatait.
        </li>
      </ul>
      <h3>3.2. Adatfeldolgozók</h3>
      <table>
        <thead><tr><th>Adatfeldolgozó</th><th>Feladat</th><th>Adatok helye</th></tr></thead>
        <tbody>
          <tr>
            <td>{HOSTING.name}, {HOSTING.address}</td>
            <td>szerver és tárhely (a portál, az adatbázis és a feltöltött fájlok)</td>
            <td>{HOSTING.serverLocation}</td>
          </tr>
          <tr>
            <td>{MAIL_PROVIDER.name}, {MAIL_PROVIDER.address}</td>
            <td>e-mailek küldése és fogadása</td>
            <td>Magyarország (Európai Unió)</td>
          </tr>
        </tbody>
      </table>
      <p>Személyes adatot az Európai Unión kívülre nem továbbítunk, és nem adunk el, nem használunk reklámcélra.</p>

      <h2>4. Sütik és a böngészőben tárolt adatok</h2>
      <p>A portál csak a működéshez feltétlenül szükséges eszközöket használja, ezért ezekhez nem kérünk hozzájárulást:</p>
      <ul>
        <li><strong>Munkamenet-süti:</strong> a bejelentkezés fenntartásához; kijelentkezéskor vagy lejáratkor törlődik.</li>
        <li><strong>Biztonsági sütik</strong> (CSRF-token, visszatérési cím): a bejelentkezés védelméhez és a belépés utáni visszairányításhoz.</li>
        <li>
          <strong>Az ajánlatkérő űrlap piszkozata</strong> a böngésző saját tárhelyén (localStorage), hogy a
          kitöltés ne vesszen el; beküldéskor törlődik, jelszót soha nem tartalmaz.
        </li>
        <li>
          <strong>Látogatásszámláló jelző</strong> a böngésző munkamenet-tárhelyén (sessionStorage): csak azt jelzi,
          hogy az adott munkamenetben a látogatást már megszámoltuk; a számláló semmilyen személyes adatot nem tárol.
        </li>
      </ul>
      <p>Elemző, reklám- vagy közösségimédia-sütit nem használunk.</p>

      <h2>5. Adatbiztonság</h2>
      <ul>
        <li>a kapcsolat titkosított (HTTPS), a jelszavakat visszafejthetetlen formában tároljuk;</li>
        <li>a bemutatkozó PDF-eket csak a feltöltő szolgáltató és az adminisztrátor nyithatja meg;</li>
        <li>a szerver tűzfallal védett, a mentések naponta készülnek;</li>
        <li>az adatokhoz csak a feladatuk ellátásához szükséges mértékben férnek hozzá az arra jogosultak.</li>
      </ul>

      <h2>6. Az Ön jogai</h2>
      <p>Ön jogosult:</p>
      <ul>
        <li>tájékoztatást és másolatot kérni a kezelt adatairól (hozzáférés);</li>
        <li>kérni a pontatlan adatok helyesbítését;</li>
        <li>kérni adatai törlését, illetve az adatkezelés korlátozását;</li>
        <li>tiltakozni a jogos érdeken alapuló adatkezelés ellen;</li>
        <li>kérni adatai géppel olvasható formában történő kiadását (adathordozhatóság).</li>
      </ul>
      <p>
        Kérelmét a(z) <a href={`mailto:${OPERATOR.privacyEmail}`}>{OPERATOR.privacyEmail}</a> címre küldheti; legkésőbb
        egy hónapon belül válaszolunk. Ha úgy véli, hogy adatai kezelése jogsértő, panaszt tehet a Nemzeti
        Adatvédelmi és Információszabadság Hatóságnál (1055 Budapest, Falk Miksa utca 9–11.; naih.hu), vagy
        bírósághoz fordulhat.
      </p>

      <h2>7. A tájékoztató módosítása</h2>
      <p>
        A tájékoztatót a jogszabályok vagy a szolgáltatás változása esetén módosíthatjuk; a lényeges változásokról
        a regisztrált felhasználókat e-mailben értesítjük.
      </p>
    </LegalPage>
  );
}
