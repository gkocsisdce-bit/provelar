# Teendők a nyilvános indulás előtt

Ezeket nem szabad elfelejteni, mielőtt a portál nyilvános lesz.

## Keresőoptimalizálás – GÁBOR KÉRÉSE: indulás előtt mindenképp szóba hozni!
- [ ] **Backlinkek (nagyon fontos, Gábor 2026-12-15 – indulás előtt mindenképp szóba hozni):** a Google-helyezést leginkább az dönti el, hány megbízható oldal hivatkozik ránk. Fő irány: kamarák (MKVK, MOKK/ügyvédi kamarák, adótanácsadói szervezetek), szakmai egyesületek, szaksajtó, partnerhonlapok. A tagoknak szóló „Megtalál a Provelaron” jelvényt elvetettük (érdekütközés: a szakember nem tereli a saját látogatóját egy több szakembert mutató oldalra, nyilvános profil pedig a semlegesség miatt nincs). A jelvény kódja megmaradt, a kártya rejtve (`components/badge-card.tsx`).
- [ ] Nyilvános oldalak megnyitása a jelszavas kapu mögül (kezdőlap, helyi oldalak, cikkek) a hivatalos indulás előtt, hogy a Google gyűjthesse a kort. Előfeltétel: cég, impresszum, adatvédelmi tájékoztató, EU-védjegybejelentés. Utána: Search Console + sitemap beküldése. A kapcsoló és a `/hamarosan` feliratkozó oldal elkészült (2026-12-15): `bash /opt/provelar/deploy/public-pages.sh on`. Előtte az adatvédelmi tájékoztatóba be kell írni a szakember-feliratkozást is.

## Űrlap
- [x] Könyvelői igénylap: bizonylatok száma havonta sávos választással (kész).
- [x] Könyvelői igénylap: a létszám kézzel beírt szám marad, nem sáv (Gábor, 2026-12-16); az árbevétel szabad mező.
- [ ] Az űrlap-átnézés (Claude Doc, „Ajánlatkérő űrlap: szakmai átnézés és javaslatok”) nyitott kérdéseit Gáborral eldönteni, utána átépíteni.

## Névtelenség és azonosító adatok (megbeszélendő)
- [x] Adószám: az ügyfél kifejezetten választ (Igen, megosztom / Nem osztom meg), előválasztás nélkül; a következmények a kérdés alatt (kész, Gábor jóváhagyta 2026-12-16).
- [x] (kész: ÁSZF 6. pont, regisztrációs nyilatkozat, szabály a megosztott adószám mellett, ügyféloldali bejelentés) Közvetlen megkeresés a választás előtt: kell-e tiltás, és ha igen, hogyan tudunk róla (lezáráskori kérdés az ügyfélnek), hol látja a szolgáltató a szabályt.
- [ ] NAV Online Számla adózó-lekérdezés (adószámból név, cím, érvényesség): később megbeszélni, ne vesszen el.
- [x] Fő üzenet (Gábor, 2026-12-16): „adatait csak az kapja meg, akit Ön kiválaszt” – a kezdőlapon, a helyi oldalakon és a keresőknek szóló leírásban.
- [x] (kész, 2026-12-14) Előnézet mindkét oldalon: az ajánlatkérő a küldés előtt látja, hogyan látják a kérését a szolgáltatók (szakterületenként külön); a szolgáltató az ajánlatadás előtt látja, hogyan látja az ügyfél az ajánlatát. Minden megadott adat szerepeljen, két részre bontva: „most látják” és „csak a kapcsolatfelvétel után látják”. Az előnézet maga legyen a beküldés előtti ellenőrző lépés, ne külön lépés.
- [x] Logó: ellenőrizve, a kapcsolatfelvétel előtt nem látszik.
- [ ] Azonosító mezők összehangolása mindkét oldalon: név, adószám, logó, weboldal, bemutatkozó szöveg (benne lehet a név), település + irodaméret együtt. Ami látszik, igazodjon az ügyfél, illetve a szolgáltató szándékához.

## Fizetés és számlázás
- [ ] Fizetés (először Stripe, a SimplePay-kérelem közben indulhat) és a hosszabbítás folyamata, a „folytonos” kedvezmény kezelése.
- [ ] Számlázás: Billingo vagy Számlázz.hu összekötés (NAV-adatszolgáltatás).
- [x] **Fizetési mód (Gábor, 2026-12-16):** ajánlatot csak megadott fizetési móddal küldhet a szakember (a díjmentes időszakban sincs terhelés). Két fizetési mód lesz (Gábor, 2026-12-16): bankkártya és átutalás. Átutalásnál hó végi számla 8 napos határidővel; ajánlatot a fizetési mód és a számlázási adatok megadása után küldhet; a határidő után 3 nappal nem kap új kérést, amíg nem rendezi. A számlázó kiválasztásánál szempont: a beérkező utalások automatikus párosítása a számlákkal.

## Jogi
- [ ] ÁSZF, adatvédelmi tájékoztató, impresszum: a sárga „[kitöltendő]” részek kitöltése (a cégadatokat Gábor adja meg).
- [ ] Jogi szövegek ügyvédi átnézése. (Gábor intézi; indulás előtt ellenőrizni, kész-e.)
- [ ] Adatvédelmi tájékoztató és ÁSZF: meghívók (a meghívott e-mail-címe 14 napig, egyetlen levél a tag nevében), kétoldalú ajánlási jutalom (14 nap), a meghívó levél szövegének ügyvédi átnézése.
- [ ] Adatvédelmi tájékoztató: a portálon belüli kérdés-válasz üzenetek kezelése (megőrzés: a lezárt igény után 1 év), a kölcsönös névtelenség és a kapcsolatfelvétel leírása.
- [ ] ÁSZF: döntési szakasz (30 nap, egyszer +30), kapcsolatfelvétel (egyszerre legfeljebb 3), automatikus lezárás.
- [ ] Elérhetőség-szűrő (üzenetek, ajánlatok) gyakorlati átnézése.
- [x] Kamarai szabályok (Gábor, 2026-12-16): az ügyvédek és az adótanácsadók fizethetnek ügyfélszerzésért.

## Döntések (Gábor)
- [ ] **Semlegesség és üzemeltető (PARKOLTATVA, Gábor 2026-12-14):** a puszta kijelentés kevés. Megvitatott lehetőségek: külön cég (pl. a feleség nevén, székhelyszolgáltatóval – jogilag rendben, de a kapcsolatot nem szabad elrejteni); ÁSZF-vállalás kötbérrel (az üzemeltető és kapcsolt vállalkozásai, név szerint a HTA, nem használják a tagok ajánlatait, árait, ügyféladatait); a HTA nem lehet szolgáltató a portálon (kötbérrel); technikai garancia: az adminfelületen alapból rejtett árak és elérhetőségek, minden hozzáférés naplózva, a tag a saját vezérlőpultján látja a naplót; szakmai tanácsadó testület. Döntésig nincs Stripe-fiók és nincs végleges jogi szöveg.
- [x] **Üzemeltetési forma (Gábor, 2026-12-14, döntés):** egyéni vállalkozás, valószínűleg székhelyszolgáltatással, alanyi adómentesen. A név (kinek a nevén fut) még nyitott, Gábor kitalálja. Részletek: alanyi adómentes egyéni vállalkozóként indul (2027-es értékhatár 22 M Ft, 2028-tól 24 M Ft; a terv évekig alatta marad). Szlovák vagy amerikai cég elvetve (az ÁFA fordított adózással a magyar szolgáltatóra hárulna, illetőségi és bizalmi kockázat). Nyitott: a név (semlegességi kérdés is), korlátlan felelősség (később cég). Az ÁSZF-be kell: a szerződés jogutódra (későbbi cégre) átruházható.
- [ ] Üzemeltető cég: Gábor tanácsadó cége helyett valószínűleg külön cég kell a függetlenség miatt (a portál semleges, a tanácsadó cég a szolgáltatók versenytársa lehetne). Döntés után: cégadatok a jogi szövegekbe (lib/legal.ts). Addig a zárt élesítés linkje nem adható ki valódi szolgáltatóknak.
- [ ] **FONTOS – indulás előtt részletesen átbeszélni:** „Addig nem fizet, amíg nem kapott megkeresést.” Az ingyenes időszak a szolgáltató első megkeresésének napján indul (nem a megyei nyitáskor). Eldöntve (2026-12-13): megkeresésnek az első ügyfélkérés számít, amelyről a rendszer értesítette a szolgáltatót, akkor is, ha nem adott rá ajánlatot. Tisztázandó még: alapító (6 hó) és későbbi (3 hó) időszak; folytonossági kedvezmény; ÁSZF-szöveg; mi történik, ha a szolgáltató szakterületet vagy működési területet vált.
- [x] Ingyenes időszak (2026-12-13, kódban kész a tesztoldalon): minden jóváhagyott szolgáltató kapja; az első értesített ügyfélkéréssel indul; alapítónak 6 hó, egyébként 3 hó. A régi, szakterületenkénti országos próbaidő-keret megszűnt.
- [x] Alapító (2026-12-13): a székhelye megyéjében bármelyik szakterületén a megyei célon belül regisztrált (sorrend: regisztráció időpontja); jóváhagyáskor dől el, utólag nem vész el. A regisztráció pontos ideje (másodpercre) az admin Felhasználók listán és a CSV-ben – a korai támogatók későbbi külön elismeréséhez.
- [x] Nyitási minimum és megyei cél (= alapítói helyek), sorrend könyvelő-adótanácsadó-könyvvizsgáló-ügyvéd: Budapest 9-3-3-6 / 15-9-6-15; Pest megye 5-2-1-3 / 10-6-4-10; többi megye 3-1-1-2 / 5-3-2-5. Könyvelőnél vidéken 1, Bp-en és Pest megyében a minimum harmada online, országos könyvelővel is betölthető. Admin Indulás fülön állítható, és jelzi: minimum alatt / nyitható / cél elérve.
- [x] Meghívó jutalom: +1 díjmentes hónap jóváhagyott meghívottanként, max. 12 (eldöntve 2026-12-14, lásd lent).
- [x] Előfizetési díj (2026-12-14): 5 000 Ft + ÁFA/hó, 50 000 Ft + ÁFA/év (2 hónap ajándék), egy díj minden szakterületre. Alapítói árgarancia: az alapító az induló áron marad, amíg megszakítás nélkül előfizető (a korábbi −30% helyett). Automatikus megújulás, bármikor lemondható (a kifizetett időszak végéig érvényes); éves megújulás előtt 30 nappal levél; sikertelen terhelésnél újrapróbálás, levél, 3 nap türelmi idő. Lejárat után: belép, látja a profilját és korábbi ajánlatait, de új megkeresést nem kap és ajánlatot nem ad; adatai 1 évig megmaradnak.
- [x] Levél a díjmentes időszak lejárta előtt 14 nappal (első díj + ajánlási felhívás) – kész a tesztoldalon.
- [x] **Díjmodell elve (Gábor, 2026-12-14):** „aktív hónapok” – a szolgáltató csak abban a hónapban fizet, amelyben a rendszer értesítette neki szóló (a saját beállításainak megfelelő) ajánlatkérésről; a megkeresés nélküli hónap nem fogy, az előfizetés meghosszabbodik. Az összegek még nyitottak (lásd lent).
- [x] **Díjak szakmánként (Gábor elfogadta, 2026-12-14; gyakorló szakemberek véleménye még jöhet):** könyvelő 2 900, adótanácsadó 7 900, könyvvizsgáló 11 900, ügyvéd 14 900 Ft + ÁFA aktív hónaponként. Beérett állapotra becsült aktív arány 85/50/35/40% → szakemberenként évi kb. 30/47/50/72 ezer Ft; megyei célnál havi kb. 1,43 M Ft. Fizetés módja (Gábor, 2026-12-14): utólagos havi terhelés – kártya a regisztrációkor, a hónap végén csak akkor terhelünk és számlázunk, ha abban a hónapban értesítettük neki szóló ajánlatkérésről; sikertelen terhelésnél újrapróbálás, 3 nap türelmi idő, utána nem kap új kérést, amíg nem rendezi. Terhelés időpontja (Gábor, 2026-12-14): ha a hónapban ajánlatot ad, az első ajánlat elküldése előtt terhelünk (a küldés gomb csak sikeres fizetés után aktív – egyértelmű, hogy elfogadta a teljesítést); ha kapott kérést, de nem adott ajánlatot, a hónap végén. Havonta legfeljebb egyszer; díjmentes időszakban nincs terhelés. Előre fizetett csomag induláskor nincs (később lehet). Több szakterület (Gábor, 2026-12-14): minden szakterületnek saját havidíja van, kedvezmény nélkül; a szolgáltató szakterületenként abban a hónapban fizet, amelyben arra a szakterületre értesítettük ajánlatkérésről (az adott szakterület első ajánlata előtt, vagy hónap végén). A sorrend nem számít, egy szakterület díja havonta legfeljebb egyszer. Versenysemleges: nagy irodák nem kapnak fajlagos előnyt. Fő szakterület kötelező, de csak besoroláshoz. A több területen dolgozó szolgáltató minden szakterületén önálló szolgáltatóként számít (ügyféloldali kínálat, megyei célok). Gomb előtti szöveg: „Ebben a hónapban ez az első [szakterület] ajánlata: X Ft + ÁFA most kerül terhelésre.” A díjtábla közzéteendő. Jogosultság vs. kérést vár (Gábor, 2026-12-14): a profilban külön az ellenőrzött szakterület (jogosultság, ritkán változik) és az „Ezekre várok ajánlatkérést” választás (a jogosultságok közül, bármikor állítható; csak ezekre kap kérést és csak ezekért fizethet). Létszámba csak a kérést váró szakterület számít; egyszer megnyílt megye nyitva marad; alapítói hely csak azokon a szakterületeken, amelyekre a jóváhagyáskor kérést várt (utólag nem vész el). Nyitott: alapítói árgarancia ezekre a díjakra.
- [x] *(Felváltotta a 2026-12-14-i díjdöntés.)* **Árazás háttere (korábbi jegyzet):** javaslat könyvelő 3 900 / adótanácsadó 6 900 / könyvvizsgáló 9 900 / ügyvéd 12 900 Ft + ÁFA havonta, „aktív hónapok” modellel (csak abban a hónapban fizet, amelyben értesítettük neki szóló ajánlatkérésről; a megkeresés nélküli hónap nem fogy). Számolótábla: „Provelar bevételi modell” (Claude Sheet). Könyvelőknél a konyvelok.hu 15 990 Ft/év fix díja a viszonyítási pont; az ár egyben pozicionálás is (ne legyen „könyvelőportál”). Kommunikációban csak igaz állítás: ajánlatkérésért fizet, nem nyert munkáért.
- [x] **Külső elemzések után (Gábor, 2026-12-14):** a terhelés módja marad (első ajánlat előtt, illetve hónap végén); zárt megyéből is mehet kérés, ha az ügyfél csak online együttműködést kér, és már legalább egy megye nyitva van; havi összesítő a következő hónap 1-jén a teljes hónapról (nem hónap közben); a „+2 hónap garancia” elvetve (a díjmentes időszak úgyis az első kéréssel indul); a könyvvizsgálói szezonlevél később, ha lesz tavalyi adat; lefedettségjelző és működési mutatók (admin) beépítve. Ügyfélszerzési terv: később.
- [x] **Ajánlási +1 hónap az új díjmodellben (Gábor, 2026-12-14):** „+1 díjmentes hónap” = egy olyan hónap ingyenes, amelyben egyébként fizetne, minden szakterületére (építendő).
- [x] **Díjmentességek (Gábor, 2026-12-14, beépítve):** díjmentes időszak az első kéréstől alapítónak 3 hónap, másoknak 1 hónap; ajánlás +1 díjmentes hónap (egy egyébként fizetős hónap, minden szakterületre), max. 12; szakmai cikk saját név alatt +1 díjmentes hónap, max. 3/év (a cikk funkció még építendő: beküldés, szerkesztői jóváhagyás, megjelenés; mező: Professional.articleMonths). Régi tagoknál a jóváhagyáskor rögzített díjmentes időszak marad. A díjmentes időszak után a tag továbbra is kap kérést (díjköteles), a díjfizetés a fizetési mód megadásával indul – a Stripe bekötésekor kell kezelni, mi legyen azzal, aki nem ad meg fizetési módot.
- [x] **Fizetési mód bekérése (Gábor, 2026-12-16):** az első aktív (díjmentes) hónap utáni havi összesítővel együtt számlát állítunk ki (havidíj, 100% kedvezmény, fizetendő 0 Ft), és ekkor kérjük a fizetési módot. Így már az első ingyenes aktív hónap után van fizetési adat. Nyitott: mi történik, ha nem adja meg (javaslat: ajánlatot csak megadott fizetési móddal küldhet).
- [x] **Végleges jutalmazás (Gábor, 2026-12-16, beépítve):** alap díjmentes időszak alapítónak 3, másoknak 1 hónap; jóváhagyott ajánlásonként 1 félárú hónap (max. 12, feltétel: 14 napon belüli regisztráció és jóváhagyás); cikkenként 2 félárú hónap (max. évi 3 cikk); a meghívott külön jutalmat nem kap. Teljesen díjmentes csak az alap időszak.
- [x] *(Felváltotta a 2026-12-16-i döntés.)* **(korábbi) Díjmentességek együttes kerete:** alap 3 hónap (alapító 6) az első kéréstől + ajánlás max. 12 + esetleg szakmai cikk a saját neve alatt (+1 hónap, limitálva). Kérdés: nem túl sok-e (alapítónak akár 18 hónap); javaslat: közös felső keret az összes díjmentes hónapra, az aktív (ajánlás, cikk) jutalmak előnyben a passzívval szemben.
- [x] **Díjak megjelenítése (Gábor, 2026-12-14):** nincs nyilvános díjtábla; a regisztrációban a kiválasztott szakterületek mellett látszik a díj (szakterületenként külön), és a vezérlőpulton. Az ÁSZF nem tartalmaz számokat.
- [x] **Alapítói árgarancia (Gábor, 2026-12-14):** 3 évig (javaslat: a díjmentes időszak kezdetétől, azaz az első kéréstől), ha a tagság közben megszakítás nélkül fennáll; utána a mindenkori listaár. ÁSZF 5.4 frissítve.
- [x] **Listaár és alapítói ár (Gábor, 2026-12-14, beépítve):** listaár könyvelő 4 900 (2026-12-16-tól, korábban 3 900), adótanácsadó 9 900, könyvvizsgáló 14 900, ügyvéd 18 900 Ft; alapítói ár 2 900 / 7 900 / 11 900 / 14 900 Ft, 3 évig (lib/pricing). Alapító legfeljebb a megyei célok összege: 345 szakterületi hely (115 könyvelő, 69 adótanácsadó, 46 könyvvizsgáló, 115 ügyvéd).
- [x] **Korai csatlakozók (Gábor, 2026-12-14, beépítve):** az alapítók után megyénként és szakterületenként ugyanannyi hely (a megyei céllal azonos); 1 hónap díjmentes időszak, utána az első díjköteles hónaptól 6 hónapig alapítói díj. Professional.isEarly, jóváhagyáskor dől el.
- [x] *(Felváltotta a 2026-12-14-i döntés.)* **(korábbi) Listaár és alapítói ár:** könyvelőnél lejjebb semmiképp; Gábor inkább 3 900 vagy 4 900 Ft felé gondolkodik. Javaslat: listaár mind a négy szakmánál (díjtáblában), az alapítók az induló áron maradnak (alapítói árgarancia).
- [x] *(Háttéradat.)* **Háttér a könyvelői díjhoz:** konyvelok.hu évi 15 990 Ft (alanyi mentes, ÁFA nélkül), hosszabbításkor 13 990 Ft; nálunk 85% aktív aránynál évi kb. 29 600 Ft.
- [x] **Címzettkorlát (Gábor, 2026-12-15, beépítve):** N=12 mind a négy szakmában (admin állítható); sorrend: közelség → pontos illeszkedés → forgó elosztás → aktivitás; második kör 48 óra után, ha 3-nál kevesebb ajánlat. Ezután mondható: „kevesebben versenyeznek egy kérésért”.
- [x] *(Eldöntve 2026-12-15: címzettkorlát N=12.)* **(korábbi jegyzet) Hány szolgáltató kapja meg ugyanazt a kérést (nyitott, a merev megyei létszámkorlát helyett):** bárki csatlakozhat, aki megfelel a feltételeknek (nincs várólista, nincs érkezési sorrend szerinti kizárás); egy kérés legfeljebb N (pl. 6–8) illeszkedő szolgáltatóhoz jut. Több illeszkedőnél objektív sorrend: 1. jobb illeszkedés (közelebbi székhely, pontos szakterület/ügytípus), 2. forgó elosztás (aki régebben kapott, előre kerül), 3. esetleg kis előny az ajánlatot ténylegesen adóknak (aktivitás, nem minőségi minősítés). „Miért kapta / miért nem kapta” indoklás. A hely nem vész el inaktivitás miatt (Gábor, 2026-12-14). Eldöntendő: N értéke, csak könyvelőkre vagy mind a négy szakmára, ÁSZF-szöveg. Hatás: könyvelőnként kevesebb aktív hónap.
- [x] Célközönség (Gábor, 2026-12-14): magasan képzett szakemberek (könyvvizsgálat, adó, jog; könyvelők közül az összetett cégeket kiszolgálók). Ügyfélkör szerinti párosítás kész a tesztoldalon.

## Logó (indulás előtt eldönteni)
- [x] **Logó frissítve (Gábor, 2026-12-15):** alap = nagyobb rés a P és a V között; minden változatból vastagabb gyűrűs („-bold”) is készült (deploy/design/logo-build.py, előnézet: deploy/design/logo-valtozatok-*.png). Kis méretben (fejléc, ikonok, e-mail) a vastag változat. Korábbi jegyzet: **Nagyobb rés a P és a V között** (Gábor, 2026-12-14): a korábbi, sötét hátterű logóváltozaton nagyobb a rés; a mostanin a két forma szinte összeér. Javaslat: P balra-le, V jobbra-fel, a résre merőlegesen 15 egységgel (a 704-es nézetben). Előnézet: deploy/design/logo-res-osszehasonlitas.png; eljárás: deploy/design/logo-widen-gap.py. Ha jóváhagyja: logo.svg, logo-light.svg, logo-mark(-light).svg, favicon-v3.svg/.ico/32 png, apple-touch-icon, email-logo-mark.png.

## Indulási kapu (kész, élesítésre vár)
- [x] Megyénkénti indulás, feliratkozás, meghívó link, admin Indulás fül, élő illesztési jelzés, admin-riasztás.
- [ ] Admin-riasztás teljes próbája egy valódi beküldéssel a tesztoldalon.

## Üzemeltetés
- [ ] A tesztoldal változásainak élesítése (update.sh).
- [ ] Előnézeti jelszó kikapcsolása az éles oldalon (deploy/preview.sh off).
- [ ] SSH: kulcsos belépés, jelszavas belépés tiltása.
- [ ] DMARC szigorítása (quarantine), nem küldő domainek SPF/DMARC védelme.

## Toborzás (a tanulmány alapján)
- [ ] Meghívó link a szolgáltatóknak (ajánlási rendszer), alapító jelölés.
- [ ] Forráskövetés (honnan jött a regisztráló / ajánlatkérő), SEO-oldalsablonok.
- [ ] Hideg megkeresések szövegeinek ügyvédi átnézése (természetes személynek hozzájárulás kell).

## Toborzás: OPTEN Piactérkép céglista (Gábor, 2026-12-16)
Szűrés: TEÁOR 6920 + 6910 (főtevékenység), cégforma kft./rt./bt. + Ügyvédi irodák. Az egyéni vállalkozó könyvelőkről (kb. 15 500) és az egyéni ügyvédekről („Egyéb önálló vállalkozó”, kb. 7 600) nincs kapcsolati adat → őket kamarák, egyesületek, meghívók érik el.
| Szűrés | Cég | Telefon | E-mail | Prémium / cég | Prémium összesen | Egyedi lista összesen |
| --- | --- | --- | --- | --- | --- | --- |
| Budapest, Győr, Debrecen (városok) | 9 998 | 4 773 | 8 621 | 46 Ft | 455 038 Ft | 141 972 Ft |
| Pest, Győr-Moson-Sopron, Hajdú-Bihar | 4 405 | 1 587 | 3 812 | 55 Ft | 241 451 Ft | 66 075 Ft |
| Budapest, Pest, Győr-Moson-Sopron | 12 783 | 5 680 | 10 922 | 42 Ft | 535 826 Ft | 161 066 Ft |
| Budapest, Győr-Moson-Sopron, Hajdú-Bihar | 10 526 | 4 976 | 9 097 | 41 Ft | 436 672 Ft | 132 628 Ft |
(Árak + áfa. Megyei bontás országosan: lásd a beszélgetést / Opten élő számláló.)
- [ ] Előfeltétel: a cég (adatkezelő, vevő) és az ügyvéd által átnézett megkeresési szöveg; adatvédelmi tájékoztatóban a vásárolt lista (forrás, cél, megőrzés).
- [ ] Javaslat: először kísérleti lista (Győr-Moson-Sopron + Hajdú-Bihar, kb. 1 430 cég), csak kapcsolati adattal rendelkezők; ha bevált, Budapest + Pest (nagy lista, kisebb egységár).
- [ ] Megnézni: az „Egyedi céglista” beállításaiban benne hagyható-e a telefon és az e-mail (13–15 Ft/cég).
- [ ] Jogi kérdés: a Magyar Ügyvédi Kamara nyilvános névjegyzéke használható-e megkeresésre (egyéni ügyvédek).

## Indulás után: tagok cikkei és lektorálás (Gábor, 2026-12-16)
- [ ] Cikkbeküldés a tagoknak; a megjelenés után a szerző 2 félárú hónapot kap (max. évi 3 cikk).
- [ ] Önvalidáló lektorálás: a beküldött cikk a szakterület 10 véletlenszerűen kiválasztott szolgáltatójához megy, **vakon** (a szerző neve nélkül).
  Válaszok: „Szakmailag rendben” / „Javítandó” (kötelező megjegyzéssel) / „Nem az én területem” (nem számít).
  3 „rendben” → megjelenhet; 2 „javítandó” → vissza a szerzőhöz a megjegyzésekkel.
  Ha 3 munkanapon belül nincs meg a 3 válasz, újabb 10 szolgáltató kapja meg.
- [ ] Rövid szerkesztői (admin) ellenőrzés a megjelenés előtt: nem reklám, nem szól versenytársról, nyelvi szabályok (content/cikkek/_README.md). Később elhagyható, ha bevált.
- [ ] Lektori elismerés: 2 határidőn belüli lektorálás = 1 félárú hónap, évente legfeljebb 3 ilyen hónap. A lektorálás nem befolyásolhatja a párosítást (semlegesség).
- [ ] A meglévő szerkesztőségi tervezetek is mehetnek ezen a lektoráláson át, amint vannak tagok.

## Bevételi lehetőségek (később)
- [ ] Az ügyfél 3 ingyenes kapcsolatfelvételén felül fizetős csomag: „+2 kapcsolatfelvétel 1 990 Ft”, kérésenként egyszer vehető, így legfeljebb 5 kapcsolatfelvétel lehet egy kérésnél (Gábor döntése; korábban +3/2 990 Ft volt, de az a 3 ingyeneset kevésnek mutatná; cél: a túlzott válogatás kordában tartása, a szolgáltatók idejének védelme, komoly ügyfelek). Bruttó/nettó a ÁFA-helyzettől függ. Csak akkor építjük ki, ha a csendes mérés (admin Statisztika) szerint sokan ütköznek a korlátba, vagy évi több ezer a kérés; B2C-szabályok (tájékoztatás, elállás digitális szolgáltatásnál), számlázás, ÁSZF.
- [ ] „Partneri ajánlatok” menüpont: biztosítók (és más partnerek) napidíjért tehetik fel kedvezményes ajánlataikat. Adat nem kerül át a partnerhez; a szolgáltató maga lép kapcsolatba. Hirdetésként jelölni; ügyvédi átnézés (reklámszabályok, biztosításközvetítés).
- [ ] Partneri ajánlatok levelei: új ajánlatnál értesítés a releváns (vagy minden) szakterületnek; a lejárat előtt 1 nappal emlékeztető, ha még nem nézte meg. Bármilyen partner lehet (biztosítás, kedvezményes szakmai továbbképzés stb.).
- [ ] Ehhez: külön, nem kötelező hozzájárulás a regisztrációban és a profilban; minden levélben leiratkozási link; heti levélkorlát, hogy ne legyen tolakodó.

## Jó ötletek (nyitott, nem sürgős)
- Szakterületenként mutatni az ellenőrzött szolgáltatók számát (pl. „12 ellenőrzött könyvvizsgáló”), ha már értelmes a szám. Indulásnál alacsony számmal nem tesszük ki. (Gábor, 2026-12-14)
- Partnerség az azta.ai megoldással (https://azta.ai/hu – adó- és jogi tanácsadói AI-asszisztens, Azta Kft.; célközönsége könyvelők, adótanácsadók, ügyvédek), ha már kellő számú szolgáltatónk van. (Gábor, 2026-12-14.) Lehetséges formák: tagi kedvezmény az azta.ai-ra; kölcsönös ajánlás (az ő felhasználóik a mi célszolgáltatóink); integráció csak a tag külön hozzájárulásával, ügyféladat átadása nélkül.
- Magyar háttér jelzése: „gyakorló adótanácsadó alapította”, EU-s adattárolás, üzemeltető cég a láblécben (cégadatok után). Szövegtervet előbb megmutatni.
