# Vastagabb gyűrűs logó mindenhol – 2026. december 17.

- A logó vékony gyűrűje a sötét háttéren alig látszott (Gábor): mindenhol a vastagabb gyűrűs változat (főoldal, szakterületi oldalak, űrlap, belépés, regisztráció, lábléc; a fejlécben már az volt).
- **Böngészőfül-ikon** (`favicon-v5.svg`): a böngésző témájához igazodik – világos fülön sötétzöld csempe arany gyűrűvel, sötét fülön fehér csempe. Ahol ez nem működik (PNG, Apple kezdőképernyő: `favicon-v5-32.png`, `apple-touch-icon-v4.png`), a sötét változat az alap.

# Cikkek az élesen is – 2026. december 17.

- A tervezet státuszú cikkek az élesen is látszanak, amíg a nyilvános oldalak ki vannak kapcsolva (az egész oldal jelszóval védett), „tervezet” jelöléssel, keresőknek tiltva. A nyilvános mód bekapcsolásakor maguktól eltűnnek; onnan csak a validált cikkek látszanak. A sitemapbe tervezet nem kerül.

# Jelszó nélküli ajánlatkérés – 2026. december 16.

- **Telepítés előtt:** adatbázis-bővítés (`User.passwordSet`, új `LoginToken` tábla); az update.sh `prisma db push`-sal elvégzi. Opcionális új környezeti változó: `NOTIF_ID_BELEPOLINK`.
- Az ajánlatkérő űrlap végén csak név és e-mail kell (telefon opcionális), jelszó nem. A kérés a megszokott módon csak az e-mail megerősítése után megy ki; a megerősítő link egyben be is lépteti az ügyfelet, és a vezérlőpulton felajánljuk a jelszó beállítását (nem kötelező).
- **Belépőlink:** egyszer használható; csak a lenyomata kerül az adatbázisba. Kért belépőlink: 30 percig érvényes. Értesítő levelek (új ajánlat, kérdés, döntési emlékeztető) linkje: amíg a kérés nyitva van, legfeljebb 30 napig; a lezárás utáni levélé 72 óráig. Jelszavas fióknál marad a sima, lejárat nélküli link (jelszót kér). Ha az ügyfél az eszközén már be van lépve, a link nem fogy el, egyszerűen továbbvisz.
- Lejárt vagy felhasznált linknél: „Küldjük az új belépőlinket” (egy kattintás, e-mail-cím nélkül) vagy „Belépés jelszóval”; a belépőoldalon is van „Belépőlinket kérek e-mailben” gomb (minden fióknak). Az elfelejtett jelszó folyamat jelszót állít be a jelszó nélküli fióknak is.
- A szolgáltatói regisztráció nem változott (jelszóval).

# Árak, régiók, alapítói helyek – 2026. december 16.

- **Új árak** (lib/pricing): listaár könyvelő 5 900, adótanácsadó 11 900, könyvvizsgáló 18 900, ügyvéd 22 900 Ft; alapítói ár 3 900 / 7 900 / 12 900 / 14 900 Ft. Az alapítói árgarancia **2 év** (korábban 3); ÁSZF, jóváhagyó levél, regisztrációs szöveg igazítva.
- **Régiók** (lib/regions): Budapest, Pest megye, Nyugat, Dél, Kelet (vidéken 6-6 megye). Az alapítói és korai helyek régiónként, a székhely régiója szerint dőlnek el (lib/founders); összesen 152 alapítói hely. Új beállításkulcs: `launchTargetsRegions` (a régi, megyei `launchTargets` nem számít többé).
- **Regionális nyitás:** az admin Indulás fülön régiónként látszik a létszám, a küszöb és a nyitás; a régió minden megyéje együtt nyílik, a szakterületek régiónként nyithatók/zárhatók.
- **Beküldés előtti választás:** személyes kérésnél, ha az ügyfél megyéjében egy kért szakterületen nincs szakember, az ügyfél választ: a régióból kér ajánlatot (személyes, a régió megyéi, a távolság nem számít), vagy országos (online) ajánlatot kér. Új végpont: `/api/request-availability` (létszámot nem ad ki).
- Szövegek: „megyénként indul” → „régiónként indul”.
- **Szakterületi nyitóoldalak** (/konyvelo, /adotanacsado, /konyvvizsgalo, /ugyved): a „… megyénként” lista helyett üdvözlő hero („Találja meg könyvelőjét”, a szakma aranyszínnel), „Könyvelői ajánlatot kérek” gomb, alatta „Más szakértőt keres?” a másik három szakmára; utána: miben kérhet ajánlatot, hogyan működik, miben más a Provelar, helyi oldalak, gyakori kérdések. A főoldali szakterület-feliratok ezekre az oldalakra visznek.
- **Főoldali váltakozó hero:** „Találja meg [könyvelőjét / ügyvédjét / …]”, a szakma 2,5 másodpercenként vált; a „Kit keres?” gombokra kattintva rögzül, a fő gomb vele változik („Könyvelői ajánlatot kérek”, előre kitöltött űrlap), alatta link a szakterületi oldalra. A keresőknek és a képernyőolvasóknak a főcím fix szöveg; kikapcsolt animációnál nem vált.

# Javítások – 2026. december 9.

## Telepítés előtt

1. Az adatbázis-séma bővült (`User.emailVerifyAttempts`), ezért telepítéskor futtatni kell: `npx prisma db push`.
2. A `prisma/schema.prisma` fájlból kikerült a fix `/home/ubuntu/...` kimeneti útvonal, így a kód bármilyen szerveren lefordul.
3. Új környezeti változó: `ADMIN_EMAIL` (lásd `.env.example`).
4. A seed szkriptben nincs többé beégetett admin jelszó. Az admin fiókot a `SEED_ADMIN_EMAIL` és a `SEED_ADMIN_PASSWORD` változóval kell létrehozni.
   **Az élő adatbázisban lévő `abacus-defac00e@example.com` admin fiókot törölni kell**, mert a jelszava benne volt a forráskódban.
5. Ellenőrizendő: a `.env`-ből hiányzik négy, a kód által használt értesítési azonosító (`NOTIF_ID_J_MEGKERESS_RKEZETT`, `NOTIF_ID_JELSZ_VISSZALLTS`, `NOTIF_ID_AJNLATT_NEM_VLASZTOTTK`, `NOTIF_ID_SZOLGLTAT_VALIDLVA`).

## Működést blokkoló hibák

- **Próbaidőszak:** jóváhagyáskor a rendszer az engedély típusával kereste a szakterületenkénti keretet, ezért soha nem talált egyezést, és senki nem kapott próbaidőt. Most a szolgáltató szakterületei közül az első olyanra foglal helyet, ahol még van keret. A keret nem léphető túl párhuzamos jóváhagyásnál sem.
- **Lejárt próbaidő:** a lejárati dátumot semmi nem nézte, így a próbaidő soha nem járt le. Mostantól a dátum számít, a szolgáltató pedig a vezérlőpulton látja, ha nincs érvényes előfizetése.
- **Adminnak szánt e-mailek:** az újraküldésről és a szolgáltatói üzenetről szóló levél a szolgáltatóhoz ment. Most az adminhoz megy.
- **Új szolgáltató:** az admin eddig nem kapott értesítést. Most kap, amikor a szolgáltató megerősíti az e-mail-címét.
- **E-mail-cím kis- és nagybetűi:** a regisztráció a beírt formában mentette a címet, a megerősítés és a jelszó-visszaállítás viszont kisbetűvel keresett. Ezért aki nagybetűvel írta be a címét, nem tudta kóddal megerősíteni. Mostantól a cím kisbetűsítve tárolódik, a régi fiókok is be tudnak lépni.
- **Könyvvizsgálói eseti szolgáltatások:** a blokk egy nem létező értékhez volt kötve, ezért sosem jelent meg. Most eseti megbízásnál megjelenik.

## Biztonság

- **Adatszivárgás:** az ügyfél ajánlatlistája és a szolgáltató saját profillekérése a teljes felhasználói rekordot visszaadta, a jelszóhash-sel és a jelszó-visszaállító tokennel együtt. Ez fiókátvételre is alkalmas volt. Most csak a megjeleníthető mezők mennek ki, az elérhetőség továbbra is csak az ajánlat megnyitásakor.
- **Ajánlattétel szerveroldali ellenőrzése:** csak jóváhagyott, megerősített e-mail-című, érvényes előfizetéssel rendelkező szolgáltató adhat ajánlatot, és csak a saját szakterületére, élő (nem piszkozat) igényre, a saját igényére pedig nem.
- **Szakterület bővítése jóváhagyás után:** a jóváhagyott szolgáltató eddig ellenőrzés nélkül felvehetett új szakterületet (pl. ügyvédet) vagy engedélyt. Most az ilyen módosítás után a fiók újra admin-ellenőrzésre kerül, az admin pedig értesítést kap.
- **Megerősítő kód:** legfeljebb 5 hibás próbálkozás, utána új kódot kell kérni. Új kód legfeljebb percenként kérhető.
- **Jelszó:** regisztrációkor legalább 8 karakter (szerveroldalon is ellenőrizve).
- **Fájlfeltöltés:** csak JPG, PNG (logó, nyilvános) és PDF (nem nyilvános) tölthető fel, megtisztított fájlnévvel. A nyilvánosságról a szerver dönt, nem a böngésző. Ügyfél nem tölthet fel fájlt.
- **Külső szkript:** az oldal minden lapján betöltődött az Abacus egy szkriptje (`appllm-lib.js`). Ez kikerült.

## Apróságok

- Magyar ékezetek: a betűtípusok `latin-ext` készletet is töltenek, így az ő és az ű nem vált másik betűtípusra.
- „mukaügy” → „munkaügy” a főoldalon.
- Az elutasító e-mail a valós lehetőségekre utal (profil javítása, újraküldés, üzenet).
- A szolgáltatók által indított keresések is aktiválódnak az e-mail-megerősítéskor.

## Földrajzi párosítás (új)

- Az értesítés, a szolgáltató igénylistája és az ajánlattétel is figyelembe veszi a területet:
  - online együttműködésnél és országos keresésnél nincs szűrés;
  - megyei keresésnél az adott megyében működő, illetve ott székhellyel vagy működési településsel rendelkező szolgáltató illeszkedik;
  - települési keresésnél a település vagy a megyéje illeszkedik;
  - távolságnál az ügyfél települése és a szolgáltató székhelye vagy működési települései közötti légvonalbeli távolság számít.
- Az országosan működő szolgáltató megyei és települési keresésnél mindig illeszkedik, távolságnál a saját települései számítanak.
- Ismeretlen településnél a rendszer nem zár ki senkit.
- Adat: `lib/hu-geo.json`, 3155 település megyével és koordinátával, a GeoNames magyar irányítószám-adatbázisából (CC BY 4.0). Újragenerálás: `node scripts/build-geo.mjs HU.txt`.
- Csak ügyvédet kereső ügyfélnél a távolság kiindulópontja a Földrajz lépésben adható meg (eddig nem volt hol).
- Értesítést csak megerősített e-mail-című, érvényes előfizetéssel rendelkező szolgáltató kap.

## Márkanév

- A név egy helyen van (`lib/brand.ts`), a `NEXT_PUBLIC_BRAND_NAME` változóval állítható be (oldalcímek, fejléc, lábléc, e-mailek).

## Nem változott (döntést igényel)

- Fizetés (SimplePay/Billingo vagy Stripe), számlázás.
- Önálló márkanév (a szövegekben és az e-mailekben „Szakértő-kereső Portál” szerepel).
- Adatvédelmi tájékoztató (jelenleg helyőrző), ÁSZF, impresszum, cookie-tájékoztató.
- Kiköltözés az Abacus platformról (e-mail-küldés, fájltárolás, tárhely).

# Nemzetközi felkészítés és önálló üzemeltetés – 2026. december 9. (délután)

## Joghatóság szerinti párosítás

- Minden kérésnek pontosan egy **célországa** van (`ServiceRequest.targetCountry`); a kérés több szakterületet is célozhat, de több országot nem.
- A kérés eltárolja: a kérő piacát (`originMarket`), a nyelvét (`language`), a kérő típusát (`requesterType`: ügyfél vagy szakértő), az űrlap azonosítóját és verzióját (`formKey`) és a pénznemet (`currency`).
- A szolgáltatói profil egy országhoz tartozik (`Professional.country`), több országhoz külön profil kell. A profilon megadható, milyen nyelveken fogad kérést (`languages`), és fogad-e más országból érkező kérést (`acceptsForeignRequests`). Mindkettő szerepel a regisztrációban és a profilszerkesztőben.
- A „ki kaphatja meg” szabály egyetlen helyen van (`lib/eligibility.ts`), és ugyanezt használja az értesítés, a szolgáltató igénylistája és az ajánlattétel ellenőrzése: célország, szakterület, nyelv, külföldi kérés, terület.
- Országonkénti kapcsolók (`lib/markets.ts`): él-e az ország (`live`), fogad-e határon átnyúló kérést (`acceptsCrossBorder`). Magyarország él, határon átnyúló kérést még nem fogad.
- Az ajánlat pénzneme a célországé, a felület az összeg mellett a megfelelő jelet mutatja (Ft, €, …).
- A próbaidős keretek országonként és szakterületenként vannak.

## Országonként elszigetelt űrlapok

- `lib/forms/registry.ts`: minden űrlap egy ORSZÁG/TÍPUS/VERZIÓ kulcsú egység. Egy ország űrlapjának módosítása nem érinti a többi országét, és a régi igények megőrzik, melyik verzióval készültek.
- A mostani magyar űrlap `HU/ACCOUNTING/v1` és `HU/LAWYER/v1` néven, változatlanul került be. Az új országok adatvezérelt űrlappal indulnak majd.

## Engedélytípusok országonként

- `lib/credentials.ts`: engedélytípusonként a kibocsátó szerv, a nyilvántartás neve és címe, valamint az azonosító formátuma.
- Az adminfelület minden engedély mellett mutatja, melyik nyilvántartásban kell ellenőrizni, és ahol ismert, linkel rá. Itt látszik a szolgáltató országa és nyelvei is, és megnyithatók a feltöltött PDF-ek és logók.
- A nyilvántartások pontos webcímét élesítés előtt ki kell tölteni (jelenleg csak az ügyvédekét tartalmazza).

## SEO és AI-keresők

- Piaconként: `<html lang>`, metaadatok, oldalankénti canonical és hreflang (x-default-tal), sitemap és robots.txt. A vezérlőpultok és a belépési oldalak nem indexelhetők.
- schema.org strukturált adatok (Organization, WebSite, Service), valamint `llms.txt` az AI-alapú keresőknek.

## Nyelvi réteg és márka

- `lib/i18n`: szótár alapú fordítás (szerveroldalon `getServerT()`, kliensoldalon `useT()`). Az új szövegek már ebben készülnek, a meglévők akkor kerülnek át, amikor indul a második nyelv.
- Márkanév: Provelar, a fejlécben a piac magyarázó alcímével. A láblécben szerepel a GeoNames-forrásmegjelölés.

## Önálló üzemeltetés

- **E-mail:** SMTP-n keresztül, szolgáltatófüggetlenül (`SMTP_*`, `MAIL_FROM_HU`). Az Abacus-függőség megszűnt. A levelekben lévő linkek a címzett piacának domainjére mutatnak.
- **Fájlok:** a szerver saját lemezén (`UPLOAD_DIR`). A feltöltés aláírt jeggyel történik, a szerver ellenőrzi a fájl valódi típusát és méretét. A logók nyilvánosak, a PDF-eket csak a tulajdonos és az admin nyithatja meg. A profil csak a saját feltöltésére hivatkozhat. Az S3- és az Abacus-modulok törölve.
- Sikertelen fájlfeltöltés nem akasztja meg a regisztrációt.

## Telepítéskor

- Az adatbázis-séma jelentősen bővült. Új telepítésnél: `npx prisma db push`, majd `npx tsx scripts/seed.ts`. Élő adatok átvitelekor a meglévő igények és szolgáltatók automatikusan „HU” értéket kapnak.
- Új függőség: `nodemailer`. A `yarn install` frissíti a lockfájlt.

## Levelek automatikus újrapróbálása

- Minden kimenő levél egy kimenő sorba (`EmailOutbox`) kerül, és a rendszer azonnal megpróbálja elküldeni. Ha nem sikerül, újrapróbálja: 5 perc, 15 perc, 1 óra, 3 óra, 6 óra, majd 12 óránként, legfeljebb 8-szor.
- `MAIL_MAX_PER_HOUR`: a portál a levelezőszerver óránkénti korlátja alatt marad, a többi levelet később küldi el.
- Az újrapróbálást a szerveren 5 percenként egy ütemezett feladat végzi (`/api/cron/email-outbox`, `CRON_SECRET`-tel védve).
- Az elküldött leveleket 30 nap után törli a rendszer. Az admin vezérlőpultja jelzi, ha levél vár vagy végleg sikertelen.

## Kis kijelzős optimalizálás (iPhone 12 mini és kisebb)
- Alapelv: 360–375 pontos szélesség az alap, 320 ponton sem lóghat ki semmi.
- Beviteli mezők mobilon 16 px-esek (az iOS így nem nagyít rá fókuszkor).
- Kártyák és párbeszédablakok kisebb belső margója mobilon; párbeszédablak magassága a mobil böngészősávhoz igazodik (dvh).
- Ajánlatkérő űrlap: Következő/Előző gombok mobilon teljes szélességűek, egymás alatt.
- Jogi oldalak táblázatai mobilon vízszintesen görgethetők, az oldal nem lóg ki.
- Kéthasábos rácsok (kategóriák, árak, admin adatlap) keskeny kijelzőn egy hasábra váltanak.
- Táblázatok cellamargója kisebb mobilon; „Részletek” gomb keskeny kijelzőn csak ikon.
- Nagyobb érintési felületek: lábléc-linkek, belépési linkek, rádiógombok és jelölőnégyzetek feliratai.
- Hosszú magyar összetett szavak elválasztása (hyphens) mobilon.
- A főoldal akkor is megjelenik, ha az adatbázis átmenetileg nem elérhető.

## Tesztkörnyezet (staging.provelar.hu)
- Külön példány ugyanazon a szerveren: saját kód („staging” ág), adatbázis, felhasználó, port (3001).
- Kimenő levél nincs (MAIL_MODE=capture): a levelek az adminban, a /admin/teszt-levelek oldalon olvashatók.
- Jelszavas belépő oldal (PREVIEW_MODE=form), keresők elől teljesen elzárva; sárga „TESZTKÖRNYEZET” sáv.
- Kitalált tesztfiókok (admin, 2 ügyfél, 3 jóváhagyott szolgáltató, 1 jóváhagyásra váró): deploy/staging/test-accounts.json, scripts/seed-staging.ts (csak APP_ENV=staging mellett fut).
- Szkriptek: deploy/staging/install.sh, update.sh, reset.sh.
- Munkamenet: a fejlesztés a „staging” ágra megy; ha ott rendben van, átkerül a „main” ágra (éles).

## Kapcsolatfelvétel, döntési szakasz, kérdés-válasz (tesztkörnyezetben)
- Kölcsönös névtelenség: az ügyfél az ajánlattevőt álnéven („Ajánlattevő 7F3K”) és ellenőrzött engedélyeivel látja; név és elérhetőség csak kapcsolatfelvétel vagy megbízás után cserélődik, mindkét irányban.
- Kapcsolatfelvétel: egyszerre legfeljebb 3 ajánlattevővel; elengedéssel hely szabadul fel. Megbízás kapcsolatfelvétel nélkül is lehetséges.
- Döntési szakasz: az ajánlattételi határidő után 30 nap, egyszer +30 nap. Emlékeztetők a 7., 14., 21. és 29. napon, egykattintásos választással (megerősítő oldallal). A végén automatikus lezárás.
- Lezárás választás nélkül gombbal is. A szolgáltatók tényszerű, semleges levelet kapnak; akikkel az ügyfél kapcsolatban volt, „Kapott megbízást?” kérdést is.
- Az 5 perces várakozás megszűnt. Helyette: semleges ajánlat-sorrend (ár szerint rendezhető), és az ügyfél naponta legfeljebb háromszor (9, 13, 17 óra) kap összesítő levelet az új ajánlatokról.
- Ajánlat szerkesztése, amíg az ügyfél meg nem nyitotta.
- Kérdés-válasz: ajánlattevőnként privát szál, ajánlat előtt is; egyszerre egy nyitott kérdés; csatolmány nincs (magyarázattal); elérhetőség-szűrő a kapcsolatfelvétel előtt (üzenetben és ajánlatban is).
- Igény kiegészítése: minden ajánlattevő látja, a kérdező kiléte nélkül.
- Tesztkörnyezet: /admin/teszt-eszkozok (idő előretekerése), ütemezett feladatok időzítője.

## Pontosítások (2026-12-10 délután)
- Kapcsolatfelvétel: igényenként összesen 3 (piaconként állítható: CONTACT_LIMIT_HU); az elengedés nem ad vissza helyet. Egy korábban elengedett ajánlattevőhöz visszatérni nem fogyaszt újat.
- Az ügyfélnél hangsúlyos tájékoztató („még X ingyenes kapcsolatfelvétel”) és megerősítő kérdés minden kapcsolatfelvétel előtt.
- Megbízni csak kapcsolatfelvétel után lehet (az elengedettet is).
- A szolgáltató a kapcsolatfelvételkor levélben és a vezérlőpulton is megtudja: bekerült a legfeljebb 3 fős szűkebb körbe.
- Ajánlat módosíthatósága: „Elküldve. Amíg az ügyfél nem nyitja meg, módosíthatja.”; a kiegészítés után mindenki egyszer módosíthat (a már megnyitott ajánlat is), az ügyfél ezt „A kiegészítés után módosítva” jelzéssel látja.
- Kérdés-válasz: az ügyfél válaszmezője alatt tájékoztató és „Kiegészítést írok” gomb.
- Tesztkörnyezet önfrissítése 5 percenként (deploy/staging/autoupdate.sh), alacsony prioritású építéssel.

## Arculat: petrol – törtfehér – arany
- Színek: petrol (#152324) fő szín, arany (#C79F57) csak kiemelésre, törtfehér alap, fehér kártyák vékony kerettel; árnyék nélkül, kis lekerekítéssel.
- Betűk: Source Serif 4 a címekhez, Inter a szöveghez (magyar ékezetekkel).
- Sötét fejléc és lábléc világos logóval (public/logo-mark-light.svg).
- Új nyitóoldal: álló (nem animált) sötét nyitókép egy fő gombbal; szakterületek 2×2 vonalas rácsban; „Hogyan működik” az új folyamattal; mintanézet (névtelen ajánlat és strukturált igény); bizalom; külön sötét szekció a szakértőknek.
- Visszaállítás: app/_components/home-content.tsx → PROVIDER_IN_HERO = true esetén a „Szakértő vagyok” újra a nyitóképben áll, két oszlopban.

## Névtelen szakmai profil, felelősségbiztosítás, strukturált ajánlat, összehasonlítás
- Szolgáltatói profil (regisztrációban külön lépés, profilszerkesztőben is): gyakorlat (év), csapatméret, fókuszterületek, ügyfélkör, iparágak, bemutatkozás (elérhetőség nélkül). Az ügyfél ezeket név nélkül, az ajánlat mellett látja.
- Szakmai felelősségbiztosítás: könyvvizsgálónál és ügyvédnél kötelező (biztosító, kötvényszám, összeghatárok, lejárat); máshol megadható. Az ügyfél csak a meglétét és az összeghatárt látja. Emlékeztető 30 és 3 nappal a lejárat előtt, valamint lejáratkor; lejárt kötvénnyel könyvvizsgálói és ügyvédi igényre nem adható ajánlat.
- Hiányos profillal nem adható ajánlat; a vezérlőpult jelzi.
- Strukturált ajánlat: mit tartalmaz, mit nem, végeredmény, vállalt határidő, az ár feltételezései, további megjegyzés (összesen legalább 200 karakter; elérhetőség-szűrő minden mezőn).
- Ajánlatok összehasonlítása: asztali gépen táblázat, telefonon kártyák; megnyitáskor olvasottnak jelöli az ajánlatokat.
- Nyitóoldal: füles minta négy szakterülettel (pénzügyi átvilágítás, ingatlan apport, üzletrész-adásvétel, könyvelőváltás); telefonon nézetváltóval.

## Új logó (magasabb P-szár)
- A felhasználó PPT-ben készített új logója alapján újrarajzolt vektoros (SVG) logó: jel, világos változat, teljes logó, favicon.
- Az ikonok (192, 512, Apple, 32 px) és a megosztási kép (og-image) újragenerálva.

## Jelszavak, értesítés, felhasználólista
- Jelszószabályok (legalább 12 karakter, kis- és nagybetű, szám, nincs szóköz az elején/végén) élő zöld/piros jelzéssel; megerősítő mező egyezés-jelzéssel; szemecske; Caps Lock-figyelmeztetés. Ügyfél- és szolgáltatói regisztráció, jelszó-visszaállítás; belépésnél szemecske és Caps Lock. A szerver is ellenőrzi. Meglévő jelszavak érvényesek maradnak.
- Jelszó-visszaállítás: érvénytelen/régebbi link azonnal látszik; sikeres csere után külön oldal, kiléptetés; értesítő levél a jelszó megváltozásáról.
- Admin: „Felhasználók” fül – név/cég, típus, előfizetés, e-mail, szakterületek, regisztráció, legutóbb itt járt; keresés, szűrés, Excel (CSV) letöltés.

## Megyénkénti indulás
- Ügyfél: amíg nem minden megye nyitott, az ajánlatkérés elején megadja a megyéjét. Nyitott megyében jön az űrlap, zárt megyében feliratkozhat az indulási értesítésre (hozzájárulással, visszaigazoló levéllel, leiratkozással). A szerver is ellenőrzi.
- Meghívó link: zárt megyéből is lehet ajánlatot kérni (kontrollált tesztelés). Az admin bármikor újat készíthet.
- Szolgáltató: a regisztrációs oldalon és a vezérlőpulton tájékoztató a megyénkénti indulásról és a saját működési területének állapotáról; megnyitáskor automatikus levél.
- Admin, „Indulás” fül: megyénként a szolgáltatók száma szakterületenként és a váró ügyfelek; egy kattintásos megnyitás (megyénként vagy országosan) értesítéssel; visszazárás; feliratkozók listája és CSV.
- Adatvédelmi tájékoztató: új sor a feliratkozásról. Az értesítés után 30 nappal a cím törlődik.
- Élő jelzés az igénylapon (területi lépés és határidő lépés): ha a megadott körzetben és szakterületen nincs vagy kevés szolgáltató érhető el, figyelmeztetés és javaslat (körzet bővítése, online). Csak sávot mutat, pontos számot nem.
- Admin-riasztás e-mailben, ha egy kérés egyetlen szolgáltatóhoz sem jutott el.
- Admin Indulás fül: „Megyei” (székhely vagy működési terület a megyében) és „Csak országos” szolgáltatók külön.

## Megbízás-visszajelzések és a kapcsolatfelvételi korlát mérése
- Kapcsolatfelvételkor az ügyfél is levelet kap az ajánlattevő elérhetőségével és egy egykattintásos „Őt bíztam meg” linkkel.
- Szolgáltató: „Kapott megbízást ettől az ügyféltől?” Igen/Nem a vezérlőpulton közvetlenül a kapcsolatfelvétel után; emlékeztető levél 5 nap múlva, ha nem jelzett. „Igen” esetén az ügyfél egy kattintással megerősíti (és ezzel lezárul az igény) vagy cáfolja.
- A lezáráskori „Kapott megbízást?” kérdés nem megy ki annak, aki már jelzett.
- Admin, Statisztika: kapcsolatfelvételi korlát mérése szakterületenként (elfogyott a 3, korlátba ütközött, és ezek kimenete), megbízási arány (ügyfél vagy szolgáltató jelzése alapján). Az ügyfél ebből semmit nem lát.

## 2026-12-13 – Bejelentkezés javítása
- A belépő ablak, az ajánlatkérő űrlap belépése/regisztrációja és a szolgáltatói regisztráció a belépés sikerét a munkamenetből ellenőrzi. Korábban a szerver relatív átirányítási címe miatt a kliens hibát dobott: rossz jelszónál „Hiba történt a bejelentkezés során” jelent meg a „Hibás email cím vagy jelszó” helyett, jó jelszónál is hibaüzenet jöhetett, és a szolgáltatói regisztráció a belépésnél megszakadhatott.

## 2026-12-13 – Ingyenes időszak, alapítók, nyitási küszöbök
- Az ingyenes időszak az első értesített ügyfélkéréssel indul (alapító 6, egyébként 3 hónap); az értesítő levél ezt jelzi. Jóváhagyáskor minden szolgáltató megkapja, a régi országos keret megszűnt.
- Alapító jelölés jóváhagyáskor (székhely megyéje, megyei célon belül, regisztrációs sorrend).
- Admin Indulás fül: szakterületenként van / minimum / cél, színes jelzés, állítható küszöbök.
- Admin Felhasználók: alapító jelvény, regisztráció másodpercre pontosan (CSV-ben is), ingyenes időszak állapota.
- Portál-állapotjelző (gauge) a főoldalon, az ajánlatkérésnél és a szolgáltatói oldalakon; szolgáltatói idővonal.

## 2026-12-13 – Ajánlási rendszer, alapítói helyek a regisztrációnál
- Saját meghívó link a szolgáltatói vezérlőpulton (kártya a díjmentes hónapokkal); a link kódját a böngésző 30 napig megjegyzi.
- Regisztrációnál opcionális „Ajánló kolléga” e-mail-cím; pontos egyezésnél automatikus párosítás, egyébként admin javaslatlista. Ajánló csak korábban regisztrált szolgáltató lehet.
- Jóváhagyott ajánlásonként +1 hónap az ajánlónak (még nem indult díjmentes időszaknál a hossza nő, egyébként a lejárat tolódik), összesen legfeljebb 12 hónap; értesítő levél.
- Regisztráció 2. lépés: alapítói kedvezmény magyarázata és a székhely megyéjére szabott szabad helyek.

## 2026-12-14 – Ügyfélkör szerinti párosítás
- A kérés ügyfélköre (magánszemély, mikro, KKV, nagyvállalat, nonprofit) az űrlap válaszaiból; ha egyértelmű, csak az a szolgáltató kapja meg, aki ezt az ügyfélkört bejelölte a profiljában. Ismeretlen ügyfélkörnél nincs szűrés. A profilban magyarázat.

## 2026-12-14 – Ügyvédi kérdésfa (v4) és ügytípus-szűrés
- Új ügyvédi kérdésfa: 14 terület, 54 ügytípus, ügytípusonként saját kérdések (lib/lawyer-tree-data.ts, a „Ugyvedi kerdesfa tervezet v4” táblázatból generálva; forrás: /home/claude/urlap/lawyer_tree.py, generátor: gen_ts.py).
- A korábbi általános „Melyik oldalon áll?” és a területenkénti kiegészítő kérdések helyett az ügytípus saját kérdései; a közös kérdések (ellenérdekű fél, határidő, ügyérték, nyelv) maradtak.
- Ügyvéd a profiljában megjelölheti, milyen ügytípusokat vállal; csak ezekbe eső kéréseket kap. Üres = minden (a meglévő ügyvédeknél is).
- Új mező: Professional.lawyerSubAreas. A régi kérések jogterület/alterület értékei olvashatók maradnak.

## 2026-12-14 – Árazási minimum, gyors/részletes ajánlatkérés, lemorzsolódás-mérés
- Könyvvizsgálat, könyvelés, adó: kötelező/opcionális kérdések Gábor döntései szerint (Excel). Bankszámlák száma helyett devizás tranzakciók.
- Az ügyfél a szakterület kiválasztása után választ: gyors (csak az árazáshoz szükséges kérdések) vagy részletes. Gyorsnál a „Pontosabb ajánlatért” blokkok és az ügyvédi nem kötelező kérdések nem jelennek meg.
- A szolgáltató a részletes kérésen „Részletes kérés” jelölést lát (ServiceRequest.detailed). A gyors kérés nem kap jelölést.
- Névtelen lépésmérés (FormStepEvent): admin → Statisztika → „meddig jutnak el a kitöltők”, gyors/részletes bontásban.

## 2026-12-14 – Párosítás és díjalap újratervezése (Gábor döntései)
- **Elérés:** a régi működési terület (országos / megyék / városok) helyett két beállítás: „Online, országosan” (igen/nem) és „Személyesen, a székhelytől légvonalban X km” (0 = nem vállal). Meglévő szolgáltatóknál alapból online igen, személyes 30 km; a vezérlőpulton figyelmeztetés, amíg nem erősítik meg (Professional.reachConfirmedAt).
- **Ügyfélűrlap:** online vagy személyes; személyesnél kötelező a település (listából) és a legnagyobb távolság (10 / 20 / 30 / 50 km / nem számít). Megyék és városok választása megszűnt.
- **Szigorú szabály (lib/geo reachOf):** online kérés → aki vállal online munkát; személyes kérés → csak a légvonalbeli távolság (települések középpontja), az ügyfél és a szolgáltató korlátja is; megyék nem számítanak; ismeretlen településnél nem küldünk. A régi megyés kérésnél a székhely megyéje dönt (az „országos” szolgáltató nem csúszik át).
- **„Ezekre várok ajánlatkérést”:** szakterületenkénti kapcsoló (ProfessionalCategory.acceptingRequests). Csak a bekapcsolt szakterületre jön kérés, csak ez számít a megyei létszámba és az alapítói helybe (jóváhagyáskor).
- **Kiküldési napló (RequestDelivery):** az értesítéskor rögzítjük, kihez és miért jutott el a kérés (szakterület, online/személyes, távolság, korlátok). A szolgáltató ez alapján látja és ajánlhatja a kérést; a későbbi beállításváltás nem írja át. Régi kéréseknél (napló előtt) a korábbi szabály.
- **„Miért kaptam?”:** a kérés kártyáján és az ajánlatküldő ablakban, „Beállítások módosítása” gombbal.
- **Havi díjtételek (MonthlyCharge):** szakterületenként, abban a hónapban, amelyben arra kérés jutott el; havonta egyszer; díjmentes időszakban FREE. Díjak: könyvelő 2 900, adótanácsadó 7 900, könyvvizsgáló 11 900, ügyvéd 14 900 Ft + ÁFA (lib/pricing.ts). A vezérlőpulton „Ebben a hónapban” összesítő; az ajánlat küldése gomb előtt konkrét összeg, ha díj jár.
- **Még nincs bekötve:** a tényleges terhelés (Stripe/SimplePay) és a számlázás; a gomb fizetés nélkül is működik. Ezek a fizetési szolgáltató kiválasztása után jönnek.
- **Javított hiba:** az új kérés értesítésénél az ügyvédi ügytípus-szűrés nem érvényesült (a párosítás nem kapta meg a kérés ügytípusait); megerősítés utáni aktiválásnál az ügyfélkör sem. Most a teljes mentett kérés megy a párosításba.
- **Tesztek:** `npm test` (scripts/test-matching.ts) – köztük az Ajka 20 km / Csomád eset.

## 2026-12-14 – Külső elemzések nyomán
- **Online kérés zárt megyéből:** a megyei kapunál, ha az ügyfél megyéje még zárt, felajánljuk az online ajánlatkérést (a személyes opció ekkor nem választható); a szerver is engedi.
- **Havi összesítő:** a következő hónap 1-jén a teljes előző hónapról (mely szakterületekre kapott kérést, mi volt díjmentes, mennyi a díj). AppSetting `monthlySummaryDone` védi a kétszeri küldéstől.
- **Lefedettségjelző** a szolgáltatói vezérlőpulton: az elmúlt 30 napban a környékéről (online, vagy személyes 50 km-en / a saját körzetén belül) hány kérés érkezett a szakterületein, ebből hány jutott el hozzá, és ami nem, annak oka.
- **Működési mutatók** az admin Statisztika fülön: havonta, szakmánként kérés, kiküldés, aktív szolgáltatók és arány, kérés → ajánlat, ajánlat → kapcsolat, megbízás, megtartás.
- **ÁFA:** az üzemeltető alanyi adómentes, a díjszövegekből kikerült a „+ ÁFA” (lib/pricing OPERATOR_VAT_EXEMPT).

## 2026-12-14 – Díjmentességek új szabályai
- Díjmentes időszak az első értesített kéréstől: alapítónak 3 hónap (korábban 6), másoknak 1 hónap (korábban 3). Régi tagoknál a jóváhagyáskor rögzített hossz marad.
- A díjmentes időszak után a tag továbbra is kap kérést (díjköteles); a „lejárt előfizetés” a régi modellből megszűnt (lib/subscription).
- „+1 díjmentes hónap” az ajánlásért (max. 12): egy olyan hónap, amelyben egyébként fizetne – minden szakterületére díjmentes, sorban használódik fel (Professional.freeMonths, MonthlyCharge.freeReason). Előkészítve a szakmai cikkért járó hónapokhoz is (Professional.articleMonths).
- ÁSZF 5.4 átírva az aktív hónapos díjmodellre (ügyvédi átnézésre), benne a jogutódra átruházás.

## 2026-12-15 – Címzettkorlát kérésenként, „Miben más a Provelar?”
- Egy kérés legfeljebb N illeszkedő szolgáltatóhoz jut el (alap 12, szakmánként az admin Statisztika fülön állítható; AppSetting `deliveryCaps`). Sorrend: közelség (személyesnél km-sávok, online-nál azonos megye), pontos illeszkedés (ügyfélkör, ügytípus kifejezetten bejelölve), forgó elosztás (aki régebben kapott), aktivitás (ajánlatadási arány 90 nap) – lib/distribution.ts. Díj, alapítói státusz nem számít.
- Második kör: ha 48 órán belül 3-nál kevesebb ajánlat jött, a sorban következő N is megkapja, egyszer (ServiceRequest.secondRoundAt, ütemezett feladat).
- Lefedettségjelző: új ok „forgó elosztás”. ÁSZF 5.2 kiegészítve.
- Kezdőlap (szakértőknek) és regisztráció 1. lépés: „Miben más a Provelar?” – nem tömeges kiküldés, nem közvetítő, csak akkor fizet, ha kap kérést, a saját árán ajánl.

## 2026-12-15 – Logó
- Alap: nagyobb rés a P és a V között (logo.svg, logo-light.svg, logo-mark.svg, logo-mark-light.svg).
- Vastagabb gyűrűs változat mindegyikből (*-bold.svg): a gyűrű mért vastagságprofilja 1,8-szorosra növelve, az elvékonyodó végek és a rések megtartásával.
- Kis méretben a vastag változat: fejléc, alkalmazásikonok (icon-192/512, apple-touch-icon-v3), e-mail-logó. Böngészőfül-ikon: favicon-v4 (új név a gyorsítótár miatt), og-image újragenerálva.
- Generátor: deploy/design/logo-build.py (forrás: deploy/design/src/).

## 2026-12-15 – Szakmánkénti nyitás (Gábor döntése)
- Nyitott megyén belül szakterületenként dől el, hogy lehet-e ajánlatot kérni (LaunchCounty.closedCategories, új oszlop).
- Megyei megnyitáskor a minimum alatti szakterületek automatikusan zárva maradnak; az adminban a táblázatban szakterületenként egy kattintással nyithatók/zárhatók. Az országos megnyitás mindent megnyit.
- Szakterület megnyitásakor értesítést kapnak az ott feliratkozottak, akik ezt a szakterületet jelölték, és az érintett szolgáltatók. Megyei megnyitáskor csak azok a feliratkozók kapnak levelet, akiknek a választott szakterülete (vagy ha nem választottak, bármelyik) nyitva van.
- Ügyfél: a zárt szakterület az űrlapon „hamarosan indul” jelzéssel nem választható; ha máshol nyitva van, online együttműködéssel kérhető (ilyenkor az egész kérés online megy). Feliratkozás a zárt szakterületekre az űrlapról.
- Szerveroldali ellenőrzés ugyanerre (lib/launch-cats.ts, tesztekkel).

## 2026-12-15 – Kezdőlap: „Miben más a Provelar?” az ügyfeleknek
- Új blokk a „Miért megbízható?” alatt: díjmentes az ügyfélnek, nem tömeges kiküldés, közvetlen szerződés felár nélkül, nincs megvásárolható első hely.
- Az „Átlátható döntés” szövegéből kikerült a semleges sorrend (most az új blokkban szerepel).
- A „Szakértőknek” rész négy pontja fölött vékony arany vonal.

## 2026-12-15 – Nyitási csík
- A szolgáltatói regisztráció szakasza 12%-ról 30%-ra szélesedett, és mindig tele van (a regisztráció nyitva).
- A második szakasz azoknak a megyéknek az arányában töltődik, ahol legalább egy szakterület nyitva van; minden ilyen megyével tele.

## 2026-12-15 – Nyitókép szakterület-sor; „Valódi esély minden ajánlattal”
- Nyitókép: kattintható szakterület-sor (KÖNYVELŐ | ADÓTANÁCSADÓ | KÖNYVVIZSGÁLÓ | ÜGYVÉD); az űrlap ?szakterulet= paraméterrel előre bejelölve nyílik. A cím mobilon nem választódik el.
- Szakértői „Miben más” blokk: a „Nem tömeges kiküldés” pont helyett „Valódi esély minden ajánlattal” (Gábor szövege).
- Admin: a meghívó link szakterületenként külön (négy link, mindegyik saját másolás gombbal); az „Új linkek” mind a négyet cseréli.

## 2026-12-15 – Helyi aloldalak (SEO)
- 80 aloldal: 4 szakterület × (Budapest, Pest megye, 18 megyeszékhely), pl. /konyvelo/szeged; szakterületenként áttekintő (/konyvelo) és egy közös /szakertok oldal (láblécben: „Szakértők megyénként”).
- Oldalanként: cím és bevezető, szolgáltatások, a megye további települései, hogyan működik, „Miben más” (ügyfél), szakterületenkénti kérdés-válaszok (FAQPage jelöléssel), belső linkek.
- A gomb a megye és a szakterület nyitási állapota szerint: „Ajánlatot kérek” / „Online ajánlatot kérek” / „Értesítést kérek”. A link előre kitölti a szakterületet és a megyét (?szakterulet=…&megye=…).
- Sitemap bővítve. A kérdés-válaszok Gábor szakmai átnézésére várnak (lib/seo-pages.ts).

## 2026-12-15 – Fejléc vibrálás javítása
- A görgetéskor összemenő fejléc egyetlen küszöbnél (24 px) oda-vissza váltott, mert a 16 px-es méretváltozás visszalökte a görgetést. Most hiszterézissel: 40 px felett megy össze, 8 px alatt nő vissza.

## 2026-12-15 – Helyi tudnivalók a helyi aloldalakon
- Minden helyi aloldalon új „Helyi tudnivalók” blokk: a megye nyilvántartott vállalkozásainak és ebből a társas vállalkozásoknak a száma (KSH, 2025.12.31.), az illetékes NAV-igazgatóság, illetve az ügyvédi és könyvvizsgálói oldalakon a törvényszék és a cégbíróság. A szövegek a `lib/seo-local.ts`-ben vannak (Gábor jóváhagyta). A 2026.10.01-i névváltozás szerint „megye” szerepel, „vármegye” nem.
- Élő portáladat: ha legalább 3 ellenőrzött szakember fogad kérést a megyéből, az oldal kiírja a számukat és hogy közülük hányan helyiek (`lib/seo-live.ts`).

## 2026-12-15 – Szakmai cikkek rovat
- `/cikkek` lista és `/cikkek/<slug>` cikkoldalak. A cikkek a `content/cikkek/*.md` fájlokban vannak (leírás: `content/cikkek/_README.md`).
- Szerző: „Provelar szerkesztőség” (tag által írt cikknél a tag neve). Article JSON-LD, ajánlatkérő doboz, kapcsolódó cikkek.
- A „tervezet” státuszú cikk csak a tesztkörnyezetben látszik (sárga csíkkal, noindex); élesben és a sitemapben csak a „validalt” jelenik meg.
- Láblécben „Szakmai cikkek”; a helyi aloldalak alján „Olvasnivaló” a szakterület cikkeivel.
- Első 11 cikk tervezetként, validálásra; utána további 28 jóváhagyott téma tervezetként (2026-12-15).
- Gábor átírta és validálta: „Mikor kell adótanácsadó, és mikor elég a könyvelő?” (élesben is megjelenik). Cikkoldal: „Olvasási idő: X perc”, új ajánlatkérő-doboz szöveg, pontosított jogi megjegyzés.
- A cikkterv mind a 75 témája megírva tervezetként (2026-12-15), a 2027-es szabályok szerint.

## 2026-12-15 – Nyilvános oldalak kapcsolója és feliratkozó oldal (alapból KIKAPCSOLVA)
- Új kapcsoló: `bash /opt/provelar/deploy/public-pages.sh on|off` (környezeti változó: `PUBLIC_PAGES=on`). Bekapcsolva a jelszavas védelem mellett is szabadon elérhető a kezdőlap, a helyi oldalak, a cikkek, a `/szakertok`, az ÁSZF, az adatvédelmi tájékoztató és az impresszum, így a Google már az indulás előtt bejárhatja őket. Minden más (ajánlatkérés, vezérlőpultok, admin) jelszó mögött marad.
- Bekapcsolt állapotban az ajánlatkérés, a szolgáltatói regisztráció és a belépés helyett a látogató a `/hamarosan` feliratkozó oldalra jut. A csapat a `/__elonezet` oldalon léphet be, utána minden a megszokott módon működik.
- `/hamarosan`: két fül – „Ajánlatot kérnék” (a meglévő megyei értesítési lista) és „Szakemberként csatlakoznék” (új: értesítés a szolgáltatói regisztráció megnyitásáról). Adatbázis: `Waitlist.role` (`ugyfel` | `szakember`); a megyenyitási levelet csak az ügyfél-feliratkozók kapják. Az admin Indulás fülén és a CSV-ben új „Ki” oszlop.
- Telepítéskor: `npx prisma db push` (az update.sh elvégzi).

## 2026-12-15 – „Megtalál a Provelaron” jelvény
- A szolgáltatói vezérlőpulton új kártya: világos és sötét jelvény, előnézet, másolható HTML-kód. A link a szakember szakterületének helyi oldalára mutat (pl. `/konyvelo/szeged`, a székhely megyéje alapján; több szakterületnél választható).
- Jelvényfájlok: `public/jelveny-vilagos.svg`, `public/jelveny-sotet.svg` – a jelszavas védelem mellett is elérhetők, mert más honlapok töltik be őket.

## 2026-12-15 – Egységes márkanév: Provelar
- A szövegekben mindenhol „Provelar” (eddig „ProVelar”), a logóban marad a PROVELAR. A jelvény felirata: „Megtalál a Provelaron”.
- A szerverek beállításaiban szereplő régi `NEXT_PUBLIC_BRAND_NAME=ProVelar` értéket a kód automatikusan az új alakra fordítja, ezért ott nem kell módosítani.

- A jelvény kártyája Gábor döntése alapján rejtve a vezérlőpulton (érdekütközés miatt elvetett ötlet); a kód és a képek megmaradtak.

## 2026-12-15 – Könyvvizsgálói ajánlatkérés: szolgáltatásnevek
- Megbízás típusa könyvvizsgálónál: „Éves beszámoló könyvvizsgálata (folyamatos)”, „Konszolidált beszámoló könyvvizsgálata (folyamatos)”, „Eseti megbízás”, „Nem tudom még”.
- Új eseti szolgáltatások: tőkeemelés/tőkeleszállítás/közbenső mérleg, devizára vagy IFRS-re történő átállás, fenntarthatósági (ESG-) jelentés hitelesítése; a pályázati tétel „Pályázati elszámolás, EU-s támogatás auditja” lett. A konszolidált beszámoló a folyamatos megbízások közé került.
- A szakemberek fókuszterületei közé is bekerült a deviza/IFRS-átállás, a tőkeváltozás és az ESG-hitelesítés.

## 2026-12-16 – Könyvelői listaár
- A könyvelői listaár 4 900 Ft + ÁFA aktív hónaponként (korábban 3 900 Ft). Az alapítói ár marad 2 900 Ft.

## 2026-12-16 – Meghívók: küldés a portálról, kétoldalú jutalom, mérés
- Vezérlőpult, „Ajánlja kollégáinak”: meghívó küldése a portálról (a tag nevében, a válasz hozzá érkezik; egyetlen levél; naponta legfeljebb 10) vagy megnyitás a saját levelezőben; a link másolása marad. Megjelenő név: alapból a cégnév, átírható. Személyes üzenet adható.
- Kétoldalú jutalom: ha a meghívott a meghívótól (sima linknél az első megnyitástól) számított 14 napon belül regisztrál, a jóváhagyáskor ő is +1 díjmentes hónapot kap (Professional.inviteBonusMonths), az ajánló keretétől függetlenül. A jóváhagyó levél megemlíti, és felhívja a figyelmet az ajánlásra.
- Fogadóoldal: a regisztráció tetején „Ajánló: <név>” és a jutalom határideje.
- Mérés: meghívó elküldése (ReferralInvite), link megnyitása (meghívónként és a sima linknél), regisztráció, jóváhagyás. Admin, Felhasználók: „Meghívó: küldve · megnyitás · regisztrált · jóváhagyva”, CSV-ben is.
- Emlékeztető: 7 nap után a meghívó egy levelet kap a még nem regisztrált meghívottjairól, mindegyikhez „Emlékeztető írása a saját levelezőjéből” linkkel. A meghívottnak mi nem küldünk második levelet.
- Adatvédelem: a meghívott e-mail-címét 14 nap után töröljük (csak a statisztika marad).
- Telepítéskor: `npx prisma db push` (az update.sh elvégzi).

## 2026-12-16 – Végleges jutalmazási szabály (Gábor)
- Díjmentes alap időszak az első ajánlatkéréstől: alapítónak 3, másoknak 1 hónap – mindenkinek egyformán.
- Ajánlás: jóváhagyott kollégánként 1 hónap 50% kedvezménnyel (minden szakterületre abban a hónapban), összesen legfeljebb 12. Feltétel: a kolléga a meghívótól (sima linknél az első megnyitástól) számított 14 napon belül regisztrál, és jóváhagyjuk. Kommunikáció: „minden jóváhagyott ajánlás fél havidíjat ér – két ajánlással egy teljes havidíjat megspórol”.
- Cikk: cikkenként 2 félárú hónap (articleMonths +2), legfeljebb évi 3 cikk – a cikkbeküldés még építendő.
- A meghívott a csatlakozásért külön jutalmat nem kap (a korábbi kétoldalú +1 hónap kivezetve). A meghívó levélben és a fogadóoldalon helyette: az alapítói helyek korlátozott száma.
- Kód: MonthlyCharge.freeReason = 'HALF' (a priceNet már a felezett díj), Professional.halfMonths a felhasznált félárú hónapok. ÁSZF ajánlási pontja frissítve.
