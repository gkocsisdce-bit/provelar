import { LegalPage, V } from '@/components/legal-page';
import { OPERATOR } from '@/lib/legal';
import { seoAlternates } from '@/lib/seo';

export const metadata = {
  alternates: seoAlternates('/aszf'),
  title: 'Általános Szerződési Feltételek',
  description: 'A ProVelar ajánlatkérő platform használatának feltételei ügyfelek és szolgáltatók számára.',
};

export default function TermsPage() {
  return (
    <LegalPage title="Általános Szerződési Feltételek">
      <h2>1. A szolgáltató és a dokumentum hatálya</h2>
      <p>
        Jelen Általános Szerződési Feltételek (a továbbiakban: ÁSZF) a(z) <V>{OPERATOR.name}</V> (székhely:{' '}
        <V>{OPERATOR.seat}</V>; cégjegyzékszám: <V>{OPERATOR.registry}</V>; adószám: <V>{OPERATOR.taxNumber}</V>;
        e-mail: {OPERATOR.email}; a továbbiakban: Üzemeltető) által a provelar.hu címen üzemeltetett ProVelar
        platform (a továbbiakban: Platform) használatának feltételeit tartalmazza.
      </p>
      <p>
        Az ÁSZF hatálya kiterjed minden felhasználóra: az ajánlatot kérő ügyfelekre (a továbbiakban: Ügyfél), valamint
        a Platformon regisztrált könyvelőkre, adótanácsadókra, könyvvizsgálókra és ügyvédekre (a továbbiakban:
        Szolgáltató). A Platform regisztrációval történő használata az ÁSZF elfogadásának minősül.
      </p>

      <h2>2. A Platform szerepe</h2>
      <ul>
        <li>
          A Platform közvetítő felület: lehetővé teszi, hogy az Ügyfél leírja igényét, és azt a Platform az igény
          szakterülete, célországa, nyelve és területi köre alapján illeszkedő Szolgáltatóknak továbbítsa, akik
          ajánlatot tehetnek rá.
        </li>
        <li>
          Az Üzemeltető maga nem nyújt könyvelési, adótanácsadási, könyvvizsgálói vagy jogi szolgáltatást, a
          Platformon megjelenő tartalom nem minősül szakmai tanácsadásnak.
        </li>
        <li>
          Az Ügyfél és a Szolgáltató közötti szerződés kizárólag kettejük között jön létre, az ajánlat elfogadását
          követően, közvetlen egyeztetés útján. Az Üzemeltető ennek a szerződésnek nem részese, a szolgáltatás
          teljesítéséért, díjazásáért és minőségéért nem felel.
        </li>
        <li>
          A Platform semleges: a Szolgáltatók között nem tesz különbséget, az ajánlatok sorrendje nem fizetett
          kiemelésen alapul.
        </li>
      </ul>

      <h2>3. Regisztráció és fiók</h2>
      <ul>
        <li>A Platform használatához regisztráció és az e-mail-cím megerősítése szükséges.</li>
        <li>
          A felhasználó köteles valós adatokat megadni, és belépési adatait bizalmasan kezelni. A fiókjával végzett
          műveletekért a felhasználó felel.
        </li>
        <li>
          A felhasználó fiókja törlését bármikor kérheti a(z) {OPERATOR.email} címen. A törlés a jogszabály alapján
          kötelezően megőrzendő adatokat nem érinti.
        </li>
      </ul>

      <h2>4. Ügyfelekre vonatkozó feltételek</h2>
      <ul>
        <li>Az ajánlatkérés és az ajánlatok fogadása az Ügyfél számára díjmentes.</li>
        <li>
          Egy ajánlatkérés egy célországra vonatkozik; több szakterületet is érinthet. Az Ügyfél az igény lényegét
          írja le; személyazonosító okmányok számát, bankszámlaszámot vagy egyéb különösen érzékeny adatot az
          ajánlattétel szakaszában ne adjon meg.
        </li>
        <li>
          Az Ügyfél elérhetősége csak annak a Szolgáltatónak jut el, akinek az ajánlatát elfogadja. Az ajánlatot tevő
          Szolgáltatók az igény tartalmát és a kérő nevét látják.
        </li>
        <li>Az Ügyfél nem köteles egyik ajánlatot sem elfogadni.</li>
      </ul>

      <h2>5. Szolgáltatókra vonatkozó feltételek</h2>
      <h3>5.1. Jogosultság és ellenőrzés</h3>
      <ul>
        <li>
          Szolgáltatóként csak az regisztrálhat, aki a megjelölt szakterületen a regisztráció országában érvényes
          engedéllyel, kamarai tagsággal vagy nyilvántartásba vétellel rendelkezik. Egy szolgáltatói profil egy
          országhoz tartozik.
        </li>
        <li>
          Az Üzemeltető a megadott engedélyadatokat a nyilvános szakmai nyilvántartások alapján ellenőrzi, és csak
          ezt követően hagyja jóvá a profilt. Az ellenőrzés nem minősül a Szolgáltató szakmai tevékenységéért vállalt
          felelősségnek vagy garanciának.
        </li>
        <li>
          A Szolgáltató köteles haladéktalanul jelezni, ha engedélye megszűnik, felfüggesztésre kerül vagy
          módosul. Szakterület vagy engedély módosítása esetén a profil újbóli ellenőrzésre kerül.
        </li>
        <li>Az Üzemeltető az engedélyek érvényességét időszakosan újraellenőrizheti.</li>
      </ul>
      <h3>5.2. Ajánlattétel</h3>
      <ul>
        <li>
          A Szolgáltató csak olyan igényre tehet ajánlatot, amely szakterületének, országának, a profilján
          megjelölt nyelveknek és működési területének megfelel.
        </li>
        <li>
          Az ajánlat tartalmáért (díj, teljesítési feltételek) a Szolgáltató felel. Az ajánlat pénzneme a
          célország pénzneme.
        </li>
        <li>
          A Szolgáltató a szakmájára vonatkozó jogszabályok és szakmai-etikai szabályok (ideértve a
          titoktartási kötelezettséget és az ügyfélszerzésre vonatkozó kamarai szabályokat) betartásáért maga
          felel.
        </li>
      </ul>
      <h3>5.3. Szolgáltatók egymás közötti ajánlatkérése</h3>
      <p>
        A Szolgáltató a Platformon más Szolgáltatótól is kérhet ajánlatot, saját szakterületén kívül is. Ilyenkor a
        kérésben megosztott, harmadik személyre (pl. saját ügyfelére) vonatkozó adatokért és azok jogszerű
        megosztásáért a kérést feladó Szolgáltató felel; csak az ajánlattételhez szükséges mértékű adatot ossza meg.
      </p>
      <h3>5.4. Díjak, díjmentes időszak</h3>
      <ul>
        <li>
          Az ajánlattételhez érvényes előfizetés vagy díjmentes időszak szükséges. A jóváhagyott Szolgáltató díjmentes
          időszakot kap, amely nem a jóváhagyással, hanem az első olyan ajánlatkéréssel kezdődik, amelyről a Platform
          értesíti. A díjmentes időszak 3 hónap; az alapító Szolgáltatóknak 6 hónap.
        </li>
        <li>
          Alapító az a Szolgáltató, aki székhelye megyéjében, valamelyik szakterületén a Platformon közzétett megyei
          célszámon belül regisztrált (a sorrendet a regisztráció időpontja határozza meg). Az alapítói jogállás a
          jóváhagyáskor dől el, és utólag nem szűnik meg.
        </li>
        <li>
          Ajánlás: minden olyan ajánlásért, amelynek alapján az ajánlott Szolgáltatót jóváhagyjuk, az ajánló Szolgáltató
          +1 hónap díjmentes használatot kap, összesen legfeljebb 12 hónapot. Ha az ajánló már előfizető, az előfizetése
          hosszabbodik meg. Ajánló csak az ajánlottnál korábban regisztrált Szolgáltató lehet.
        </li>
        <li>
          Az előfizetési díj havonta 5 000 Ft + ÁFA vagy évente 50 000 Ft + ÁFA, egy díj minden szakterületre. Az alapító
          Szolgáltató az induló díjat fizeti mindaddig, amíg előfizetése megszakítás nélkül fennáll (alapítói árgarancia).
        </li>
        <li>
          A díjmentes időszak lejárta után díjfizetési kötelezettség csak a Szolgáltató kifejezett megrendelése alapján
          keletkezik. A megrendelt előfizetés a választott időszak végén automatikusan megújul, amíg a Szolgáltató le nem
          mondja; a lemondás a már kifizetett időszak végén lép hatályba. Éves előfizetés megújulása előtt legalább 30 nappal
          értesítést küldünk. Sikertelen díjterhelés esetén 3 napos türelmi idő után az előfizetés szünetel.
        </li>
        <li>
          Lejárt vagy szüneteltetett előfizetés mellett a Szolgáltató bejelentkezhet, profilját és korábbi ajánlatait
          megtekintheti, új ajánlatkérést azonban nem kap és ajánlatot nem tehet. Adatait egy évig megőrizzük, így
          előfizetését folytathatja.
        </li>
      </ul>

      <h2>6. Tiltott magatartások</h2>
      <ul>
        <li>valótlan adatok, más személy vagy engedély adatainak megadása;</li>
        <li>a Platform megkerülésére irányuló tömeges megkeresés, kéretlen reklám küldése a felhasználóknak;</li>
        <li>
          az ajánlatkérő közvetlen megkeresése (telefonon, e-mailben vagy más módon) a Platformon kívül, mielőtt az
          ajánlatkérő a Platformon kapcsolatba lépett volna a Szolgáltatóval, akkor is, ha az ajánlatkérő megosztotta az
          adószámát; az ajánlatkérő kérdéseit a Platform üzenetküldőjében lehet feltenni;</li>
        <li>jogsértő, megtévesztő vagy mások jó hírnevét sértő tartalom közzététele;</li>
        <li>a Platform működésének megzavarása, jogosulatlan hozzáférés kísérlete.</li>
      </ul>
      <p>
        Ezek esetén az Üzemeltető a fiókot figyelmeztetés után, súlyos esetben azonnal felfüggesztheti vagy
        megszüntetheti.
      </p>

      <h2>7. Felelősség</h2>
      <ul>
        <li>
          Az Üzemeltető a Platform folyamatos és hibamentes működésére törekszik, de nem felel a karbantartásból,
          külső szolgáltatók (pl. tárhely, levelezés) hibájából vagy vis maiorból eredő kiesésért.
        </li>
        <li>
          Az Üzemeltető nem felel az Ügyfél és a Szolgáltató közötti szerződés teljesítéséért, a Szolgáltató
          szakmai munkájáért, valamint a felhasználók által megadott adatok valóságáért.
        </li>
        <li>
          A felelősség korlátozása nem vonatkozik a szándékosan, súlyos gondatlansággal okozott, valamint az
          emberi életet, testi épséget vagy egészséget megsértő szerződésszegésért való felelősségre.
        </li>
      </ul>

      <h2>8. Szellemi tulajdon</h2>
      <p>
        A Platform szoftvere, megjelenése és tartalma az Üzemeltető (illetve jogosultjai) szellemi tulajdona. A
        felhasználók által feltöltött tartalmak (pl. logó, bemutatkozás) jogosultja a feltöltő; a feltöltéssel a
        felhasználó hozzájárul, hogy az Üzemeltető azokat a Platform működtetéséhez szükséges mértékben megjelenítse.
      </p>

      <h2>9. Adatvédelem</h2>
      <p>
        A személyes adatok kezelését az <a href="/adatvedelem">Adatvédelmi tájékoztató</a> részletezi.
      </p>

      <h2>10. Panaszkezelés és jogviták</h2>
      <ul>
        <li>
          Panaszát a(z) {OPERATOR.email} címen jelezheti; az Üzemeltető 30 napon belül írásban válaszol.
        </li>
        <li>
          Fogyasztónak minősülő Ügyfél a lakóhelye vagy tartózkodási helye szerint illetékes békéltető testülethez
          is fordulhat.
        </li>
        <li>Az ÁSZF-re a magyar jog az irányadó.</li>
      </ul>

      <h2>11. Az ÁSZF módosítása</h2>
      <p>
        Az Üzemeltető az ÁSZF-et jogosult egyoldalúan módosítani. A módosításról a hatálybalépés előtt legalább 15
        nappal e-mailben és a Platformon értesíti a regisztrált felhasználókat. A módosítás hatálybalépését követő
        használat a módosított ÁSZF elfogadásának minősül; aki nem fogadja el, fiókja törlését kérheti.
      </p>
    </LegalPage>
  );
}
