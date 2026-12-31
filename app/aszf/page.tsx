import { LegalPage, V } from '@/components/legal-page';
import { OPERATOR } from '@/lib/legal';
import { seoAlternates } from '@/lib/seo';

export const metadata = {
  alternates: seoAlternates('/aszf'),
  title: 'Általános Szerződési Feltételek',
  description: 'A Provelar ajánlatkérő platform használatának feltételei ügyfelek és szolgáltatók számára.',
};

export default function TermsPage() {
  return (
    <LegalPage title="Általános Szerződési Feltételek">
      <h2>1. A szolgáltató és a dokumentum hatálya</h2>
      <p>
        Jelen Általános Szerződési Feltételek (a továbbiakban: ÁSZF) a(z) <V>{OPERATOR.name}</V> (székhely:{' '}
        <V>{OPERATOR.seat}</V>; cégjegyzékszám: <V>{OPERATOR.registry}</V>; adószám: <V>{OPERATOR.taxNumber}</V>;
        e-mail: {OPERATOR.email}; a továbbiakban: Üzemeltető) által a provelar.hu címen üzemeltetett Provelar
        platform (a továbbiakban: Platform) használatának feltételeit tartalmazza.
      </p>
      <p>
        Az ÁSZF hatálya kiterjed minden felhasználóra: az ajánlatot kérő ügyfelekre (a továbbiakban: Ügyfél), valamint
        a Platformon regisztrált könyvelőkre, adótanácsadókra, adószakértőkre, okleveles adószakértőkre, könyvvizsgálókra és ügyvédekre (a továbbiakban:
        Szolgáltató). A Platform regisztrációval történő használata az ÁSZF elfogadásának minősül.
      </p>

      <h2>2. A Platform szerepe</h2>
      <ul>
        <li>
          A Platform az elektronikus kereskedelmi szolgáltatásokról szóló 2001. évi CVIII. törvény szerinti, információs
          társadalommal összefüggő szolgáltatás: online felület, amelyen az Ügyfél ajánlatot kérhet, az igény
          szakterülete, célországa, nyelve és területi köre alapján illeszkedő Szolgáltatók ajánlatot tehetnek, és a felek
          kapcsolatba léphetnek egymással. Az Üzemeltető technikai keretet biztosít, a felek közötti szerződésnek nem része.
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
          kiemelésen alapul. A részletes szabályokat a <a href="/fuggetlenseg">Függetlenségi szabályzat</a> tartalmazza,
          amely jelen ÁSZF része.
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
        <li>
          Az Üzemeltető tulajdonosa, annak közeli hozzátartozói, valamint a hozzájuk kapcsolódó vállalkozások nem
          regisztrálhatnak Szolgáltatóként, és nem tehetnek ajánlatot a Platformon. A kizártakat az Üzemeltető a
          regisztrációnál tiltólistával ellenőrzi. <mark className="bg-amber-200 px-1 rounded">[kitöltendő: a „közeli hozzátartozó” és a
          „kapcsolódó vállalkozás” pontos meghatározása – ügyvéd]</mark>
        </li>
      </ul>
      <h3>5.2. Ajánlattétel</h3>
      <ul>
        <li>
          A Platform az ajánlatkérést azoknak a Szolgáltatóknak küldi meg, akiknek a beállításai (szakterület, amelyre
          ajánlatkérést vár, ügyfélkör, ügytípus, nyelv, online vagy személyes munka és távolság) illeszkednek hozzá. A Szolgáltató
          csak olyan ajánlatkérésre tehet ajánlatot, amelyet a Platform neki megküldött.
        </li>
        <li>
          Egy ajánlatkérés egyszerre legfeljebb 12 illeszkedő Szolgáltatóhoz jut el (ezt a számot az Üzemeltető
          szakterületenként csökkentheti, de nem emelheti). Ha ennél többen
          illeszkednek, a sorrendet a közelség, a beállítások pontos illeszkedése, a korábbi kiküldések szerinti forgó elosztás és
          az ajánlattételi aktivitás határozza meg; a sorrend díj ellenében nem befolyásolható. Ha az ajánlatkérésre 48 órán belül
          háromnál kevesebb ajánlat érkezik, a Platform egy alkalommal a sorban következő, legfeljebb 12 Szolgáltatónak is
          megküldheti.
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
      <h3>5.3. Az ajánlatok és az üzenetek láthatósága</h3>
      <ul>
        <li>
          Az ajánlat tartalmát és díját, valamint a Szolgáltató és az Ügyfél között a Platformon váltott üzeneteket csak az
          az Ügyfél látja, akinek szólnak. Az Üzemeltető munkatársai ezekhez alapértelmezetten nem férnek hozzá.
        </li>
        <li>
          Az Üzemeltető egy ajánlat teljes tartalmát kizárólag a következő esetekben nyithatja meg: (a) ha a Szolgáltató az
          adott ajánlattal kapcsolatos ügyfélszolgálati kérésében ehhez kifejezetten hozzájárul (a hozzájárulás az ügy
          lezárásáig szól és bármikor visszavonható); (b) ha a címzett Ügyfél az ajánlatot panasz vagy visszaélés miatt
          bejelenti; (c) ha erre jogszabály kötelezi.
        </li>
        <li>
          Minden megnyitás naplózásra kerül. A Szolgáltató a megnyitásokat a fiókjában látja, és az első megnyitásról
          e-mailben is értesítést kap, kivéve, ha ezt jogszabály vagy hatósági döntés tiltja. A naplót az Üzemeltető a
          hozzáférés lezárásától számított két évig őrzi.
        </li>
      </ul>
      <h3>5.4. Szolgáltatók egymás közötti ajánlatkérése</h3>
      <p>
        A Szolgáltató a Platformon más Szolgáltatótól is kérhet ajánlatot, saját szakterületén kívül is. Ilyenkor a
        kérésben megosztott, harmadik személyre (pl. saját ügyfelére) vonatkozó adatokért és azok jogszerű
        megosztásáért a kérést feladó Szolgáltató felel; csak az ajánlattételhez szükséges mértékű adatot ossza meg.
      </p>
      <h3>5.5. Díjak, díjmentes időszak</h3>
      <ul>
        <li>
          Díj szakterületenként: a Szolgáltató egy adott szakterületéért abban a naptári hónapban fizet díjat, amelyben a Platform
          az adott szakterületen legalább egy, a Szolgáltató saját beállításainak megfelelő ajánlatkérésről értesítette. Az
          ajánlatkérés nélküli hónap díjmentes. Egy szakterület díja havonta legfeljebb egyszer jár, a díj független attól, hogy a
          Szolgáltató tett-e ajánlatot, illetve kapott-e megbízást. A szakterületenkénti díjakat a Platform a regisztráció során, a választott szakterületekre, valamint a Szolgáltató felületén közli.
          Az alapító Szolgáltató a díjmentes időszaka kezdetétől számított 2 évig a csatlakozásakor érvényes alapítói díjat fizeti,
          ha tagsága ezalatt megszakítás nélkül fennáll (alapítói árgarancia); ezt követően a mindenkori díj érvényes. A korai
          csatlakozó Szolgáltató az első díjköteles hónaptól számított 6 hónapig fizeti az alapítói díjat.
        </li>
        <li>
          Díjmentes időszak: a jóváhagyott Szolgáltató díjmentes időszakot kap, amely nem a jóváhagyással, hanem az első olyan
          ajánlatkéréssel kezdődik, amelyről a Platform értesíti. A díjmentes időszak 1 hónap; az alapító Szolgáltatóknak 3 hónap.
        </li>
        <li>
          Alapító az a Szolgáltató, aki székhelye régiójában (Budapest; Pest megye; Nyugat régió: Győr-Moson-Sopron, Vas, Zala,
          Veszprém, Komárom-Esztergom és Fejér megye; Dél régió: Baranya, Somogy, Tolna, Bács-Kiskun, Csongrád-Csanád és Békés
          megye; Kelet régió: Borsod-Abaúj-Zemplén, Heves, Nógrád, Hajdú-Bihar, Szabolcs-Szatmár-Bereg és Jász-Nagykun-Szolnok
          megye), valamelyik szakterületén a Platformon közzétett regionális célszámon belül regisztrált (a sorrendet a
          regisztráció időpontja határozza meg). Az alapítói jogállás a jóváhagyáskor dől el, és utólag nem szűnik meg. Korai
          csatlakozó az a Szolgáltató, aki ugyanilyen módon az alapítók után, a regionális célszámmal azonos számú helyen belül
          regisztrált.
        </li>
        <li>
          Ajánlás: minden olyan ajánlásért, amelynek alapján az ajánlott Szolgáltatót jóváhagyjuk, az ajánló Szolgáltató egy
          félárú hónapot kap, összesen legfeljebb 12-t; feltétel, hogy az ajánlott Szolgáltató a meghívótól (meghívó link esetén
          a link első megnyitásától) számított 14 napon belül regisztráljon. Félárú hónap: olyan naptári hónap, amelyben a
          Szolgáltató egyébként díjat fizetne, és amelyben minden szakterületéért a díj 50%-át fizeti. A jóváírt félárú hónapok a
          díjmentes időszak után, a díjköteles hónapokban, sorban használódnak fel. Ajánló csak az ajánlottnál korábban
          regisztrált Szolgáltató lehet. Az ajánlott Szolgáltató a csatlakozásért külön kedvezményt nem kap.
        </li>
        <li>
          Díjfizetési kötelezettség a díjmentes időszak után, a fizetési mód megadásával (megrendelés)
          keletkezik. A díjat a Platform a megadott fizetési módra terheli: az adott szakterület hónapon belüli első ajánlatának
          elküldése előtt, egyébként a hónapot követő első napon. A Platform a hónap lezárulta után összesítőt küld a hónap
          ajánlatkéréseiről és díjairól. A díjak [kitöltendő: az üzemeltető adózási státusza – alanyi adómentesség esetén ÁFA
          nélkül].
        </li>
        <li>
          Sikertelen díjterhelés esetén 3 napos türelmi idő után a Szolgáltató a díj rendezéséig nem kap új ajánlatkérést és nem
          tehet ajánlatot. A Szolgáltató bejelentkezhet, profilját és korábbi ajánlatait megtekintheti. Adatait egy évig
          megőrizzük. A Szolgáltató a tagságát bármikor megszüntetheti; a már keletkezett díjak ettől függetlenül esedékesek.
        </li>
        <li>
          Az Üzemeltető a jelen szerződésből eredő jogait és kötelezettségeit jogutódjára (például az általa alapított gazdasági
          társaságra) átruházhatja; erről a Szolgáltatót előzetesen értesíti.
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
