import { LegalPage, V } from '@/components/legal-page';
import { OPERATOR } from '@/lib/legal';
import { seoAlternates } from '@/lib/seo';

// Függetlenségi szabályzat (Gábor, 2026-12-29; tervezet: https://claude.ai/artifact/VaLL1Ah8buGBriYEMAzwZF).
// Egyelőre csak az ÁSZF hivatkozik rá; a láblécbe és a szakember-regisztrációba a kitöltendők után kerül.
export const metadata = {
  alternates: seoAlternates('/fuggetlenseg'),
  title: 'Függetlenségi szabályzat',
  description: 'Ki láthatja az ajánlatokat és az árakat, ki nem lehet szolgáltató, és milyen szabályok szerint jutnak el az ajánlatkérések a szolgáltatókhoz.',
};

export default function IndependencePage() {
  return (
    <LegalPage title="Függetlenségi szabályzat">
      <h2>1. A szabályzat célja</h2>
      <p>
        A Provelar egy olyan portál, amelyen az ügyfelek könyvvizsgálói, adótanácsadói, adószakértői, ügyvédi és könyvelői ajánlatokat
        kérhetnek, a szolgáltatók pedig ajánlatot adhatnak. A szolgáltatók egymás versenytársai, ezért fontos, hogy az áraik és
        ajánlataik illetéktelen kézbe ne kerüljenek, és hogy a portál senkit ne részesítsen előnyben.
      </p>
      <p>
        Ez a szabályzat leírja, ki láthatja az ajánlatokat és az árakat, ki nem lehet szolgáltató a portálon, és hogyan
        alakul ki az ajánlatok sorrendje. A szabályzat az <a href="/aszf">Általános Szerződési Feltételek</a> része; eltérés
        esetén az ÁSZF az irányadó.
      </p>
      <p>A portál üzemeltetője a(z) <V>{OPERATOR.name}</V> (a továbbiakban: üzemeltető).</p>

      <h2>2. Ki láthatja az ajánlatokat és az árakat</h2>
      <p>
        Az ajánlat tartalmát és árát csak az az ügyfél látja, akinek az ajánlat szól. Más szolgáltató, más ügyfél és a
        nyilvánosság nem fér hozzá.
      </p>
      <p>
        Az üzemeltető munkatársai az adminisztrációs felületen alapértelmezetten nem látják az ajánlatok tartalmát és árát,
        csak azokat az adatokat, amelyek a működéshez szükségesek: melyik ajánlatkérésre, mikor és ki küldött ajánlatot.
        Ugyanez vonatkozik a szolgáltató és az ügyfél között a portálon váltott kérdés-válasz üzenetekre is.
      </p>
      <p>
        A portál automatikus ellenőrzései (például annak kiszűrése, hogy az ajánlatban a kapcsolatfelvétel előtt ne
        szerepeljen telefonszám vagy e-mail-cím) gépi úton futnak, emberi betekintés nélkül. Ha az ellenőrzés kétes adatot
        talál, a rendszer a szolgáltatót kéri meg az ajánlat javítására, nem az üzemeltetőt értesíti.
      </p>

      <h2>3. Mikor nyithatja meg az üzemeltető egy ajánlat tartalmát</h2>
      <p>Az üzemeltető egy ajánlat teljes tartalmát és árát kizárólag a következő három esetben nyithatja meg:</p>
      <ol>
        <li>
          <strong>Az ajánlatot adó szolgáltató kérésére.</strong> Ha a szolgáltató az ügyfélszolgálathoz fordul egy ajánlata
          miatt, a kérésben kiválasztja az érintett ajánlatot, és külön gombnyomással kifejezetten engedélyezi, hogy az
          ügyfélszolgálat annak az egy ajánlatnak a teljes tartalmát megtekintse. Az engedély csak arra az ajánlatra és az ügy
          lezárásáig szól, és a szolgáltató bármikor visszavonhatja.
        </li>
        <li>
          <strong>A címzett ügyfél bejelentése alapján.</strong> Ha az ügyfél panaszt tesz egy neki küldött ajánlat miatt
          (például félrevezető, sértő vagy nem valódi szolgáltatótól származó ajánlat), a „Bejelentés” gombbal megmutathatja azt
          az üzemeltetőnek. Az ajánlatot adó szolgáltató értesítést kap, és előadhatja az álláspontját.
        </li>
        <li>
          <strong>Jogszabályi kötelezettség esetén.</strong> Például bírósági vagy hatósági megkeresésre.
        </li>
      </ol>
      <p>
        Minden megnyitás naplózódik (ki, mikor, melyik ajánlatot és milyen okból nyitotta meg), és az ajánlatot adó szolgáltató
        minden megtekintést lát a vezérlőpultján, az ajánlatnál. Az első megtekintésről e-mailben is értesítjük — kivéve, ha
        ezt jogszabály vagy hatósági döntés tiltja. A naplót két évig őrizzük.
      </p>

      <h2>4. Ki nem lehet szolgáltató a portálon</h2>
      <p>
        Az üzemeltető tulajdonosa, annak közeli hozzátartozói, valamint a hozzájuk kapcsolódó vállalkozások nem
        regisztrálhatnak szolgáltatóként, és nem adhatnak ajánlatot a portálon. A kizártakat a regisztrációnál tiltólistával
        ellenőrizzük.
      </p>

      <h2>5. Azonos szabályok minden szolgáltatóra</h2>
      <p>
        Az ajánlatkéréseket a rendszer minden szolgáltatóra azonos, előre rögzített szempontok szerint osztja el: a
        szolgáltató beállításai (szakterület, ügyfélkör, online vagy személyes munka, távolság), az illeszkedés pontossága és
        a szolgáltatók közötti forgó elosztás alapján.
      </p>
      <ul>
        <li>Pozíció, kiemelés vagy előrebb sorolás pénzért nem vásárolható.</li>
        <li>Az ajánlatok az ügyfél számára semleges sorrendben jelennek meg; nem számít, ki válaszolt elsőként.</li>
        <li>
          Az üzemeltető nem ajánl és nem népszerűsít egyetlen szolgáltatót sem. A korábban elküldött ajánlatok tartalma és ára
          nem befolyásolja, hogy az újabb ajánlatkérések mely szolgáltatókhoz jutnak el.
        </li>
      </ul>

      <h2>6. Módosítás és kapcsolat</h2>
      <p>
        A szabályzat módosításáról a szolgáltatókat legalább 15 nappal a hatálybalépés előtt e-mailben értesítjük. A
        szolgáltatók számára hátrányos módosítás nem érinti a már elküldött ajánlatokat.
      </p>
      <p>
        A szabályzattal kapcsolatos kérdéseit és észrevételeit a(z){' '}
        <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a> címre várjuk.
      </p>
    </LegalPage>
  );
}
