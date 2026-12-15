// Helyi tények a helyi aloldalakhoz (Gábor jóváhagyta, 2026-12-15).
// Források: KSH STADAT 9.1.2.1 (regisztrált vállalkozások és ebből társas vállalkozások, 2025.12.31.);
// birosag.hu (törvényszékek elnevezése és székhelye); nav.gov.hu (igazgatóságok; 2026.10.01-től »megyei« elnevezés).
// A „vállalkozás” a KSH szerint az egyéni vállalkozókat, őstermelőket és szüneteltetőket is tartalmazza, ezért nem „működik”, hanem „szerepel a nyilvántartásban”.
// Frissítés: évente, a KSH új adatával.

export type LocalFacts = { enterprises: number; ksh: string; nav: string; law: string; audit: string };

export const LOCAL_FACTS: Record<string, LocalFacts> = {
  'budapest': {
    enterprises: 409423,
    ksh: "Budapesten 2025 végén 409 423 vállalkozás szerepelt a nyilvántartásban, amelyből 185 632 társas vállalkozás (például kft., bt., zrt., nyrt.) – KSH-adat.",
    nav: "Adóügyekben a székhely kerülete szerint a NAV Észak-, Dél- vagy Kelet-budapesti Adó- és Vámigazgatósága jár el.",
    law: "A budapesti cégek bejegyzése és változásai a Fővárosi Törvényszék Cégbíróságán zajlanak, és a törvényszéki hatáskörbe tartozó perekben is ez a bíróság jár el első fokon.",
    audit: "A budapesti cégek átalakulását, tőkeemelését és egyéb változásait a Fővárosi Törvényszék Cégbírósága jegyzi be.",
  },
  'pest-megye': {
    enterprises: 243973,
    ksh: "Pest megyében 2025 végén 243 973 vállalkozás szerepelt a nyilvántartásban, amelyből 83 378 társas vállalkozás (például kft., bt., zrt., nyrt.) – KSH-adat.",
    nav: "A megye adóigazgatósága, a NAV Pest Megyei Adó- és Vámigazgatósága Budapesten, a XIII. kerületben működik.",
    law: "A Pest megyei ügyekben a Budapest Környéki Törvényszék jár el, és ennek cégbírósága jegyzi be a megye cégeit. A törvényszék székhelye Budapesten van.",
    audit: "A Pest megyei cégek átalakulását, tőkeemelését és egyéb változásait a Budapest Környéki Törvényszék Cégbírósága jegyzi be Budapesten.",
  },
  'kecskemet': {
    enterprises: 100037,
    ksh: "Bács-Kiskun megyében 2025 végén 100 037 vállalkozás szerepelt a nyilvántartásban, amelyből 18 691 társas vállalkozás (például kft., bt., zrt., nyrt.) – KSH-adat.",
    nav: "Adóügyekben a kecskeméti székhelyű NAV Bács-Kiskun Megyei Adó- és Vámigazgatósága az illetékes.",
    law: "A Bács-Kiskun megyei cégek bejegyzése a Kecskeméti Törvényszék Cégbíróságán zajlik, és a törvényszéki hatáskörbe tartozó perekben is ez a bíróság jár el első fokon.",
    audit: "A Bács-Kiskun megyei cégek átalakulását, tőkeemelését és egyéb változásait a Kecskeméti Törvényszék Cégbírósága jegyzi be.",
  },
  'pecs': {
    enterprises: 62199,
    ksh: "Baranya megyében 2025 végén 62 199 vállalkozás szerepelt a nyilvántartásban, amelyből 14 316 társas vállalkozás (például kft., bt., zrt., nyrt.) – KSH-adat.",
    nav: "Adóügyekben a pécsi székhelyű NAV Baranya Megyei Adó- és Vámigazgatósága az illetékes.",
    law: "A Baranya megyei cégek bejegyzése a Pécsi Törvényszék Cégbíróságán zajlik, és a törvényszéki hatáskörbe tartozó perekben is ez a bíróság jár el első fokon.",
    audit: "A Baranya megyei cégek átalakulását, tőkeemelését és egyéb változásait a Pécsi Törvényszék Cégbírósága jegyzi be.",
  },
  'bekescsaba': {
    enterprises: 61992,
    ksh: "Békés megyében 2025 végén 61 992 vállalkozás szerepelt a nyilvántartásban, amelyből 7 879 társas vállalkozás (például kft., bt., zrt., nyrt.) – KSH-adat.",
    nav: "Adóügyekben a békéscsabai székhelyű NAV Békés Megyei Adó- és Vámigazgatósága az illetékes.",
    law: "Békés megyében a törvényszék nem a megyeszékhelyen, hanem Gyulán működik: a cégek bejegyzése és a törvényszéki hatáskörbe tartozó perek is a Gyulai Törvényszékhez tartoznak.",
    audit: "A Békés megyei cégek átalakulását, tőkeemelését és egyéb változásait a Gyulai Törvényszék Cégbírósága jegyzi be, amely nem a megyeszékhelyen, hanem Gyulán működik.",
  },
  'miskolc': {
    enterprises: 75186,
    ksh: "Borsod-Abaúj-Zemplén megyében 2025 végén 75 186 vállalkozás szerepelt a nyilvántartásban, amelyből 17 035 társas vállalkozás (például kft., bt., zrt., nyrt.) – KSH-adat.",
    nav: "Adóügyekben a miskolci székhelyű NAV Borsod-Abaúj-Zemplén Megyei Adó- és Vámigazgatósága az illetékes.",
    law: "A Borsod-Abaúj-Zemplén megyei cégek bejegyzése a Miskolci Törvényszék Cégbíróságán zajlik, és a törvényszéki hatáskörbe tartozó perekben is ez a bíróság jár el első fokon.",
    audit: "A Borsod-Abaúj-Zemplén megyei cégek átalakulását, tőkeemelését és egyéb változásait a Miskolci Törvényszék Cégbírósága jegyzi be.",
  },
  'szeged': {
    enterprises: 78146,
    ksh: "Csongrád-Csanád megyében 2025 végén 78 146 vállalkozás szerepelt a nyilvántartásban, amelyből 15 373 társas vállalkozás (például kft., bt., zrt., nyrt.) – KSH-adat.",
    nav: "Adóügyekben a szegedi székhelyű NAV Csongrád-Csanád Megyei Adó- és Vámigazgatósága az illetékes.",
    law: "A Csongrád-Csanád megyei cégek bejegyzése a Szegedi Törvényszék Cégbíróságán zajlik, és a törvényszéki hatáskörbe tartozó perekben is ez a bíróság jár el első fokon.",
    audit: "A Csongrád-Csanád megyei cégek átalakulását, tőkeemelését és egyéb változásait a Szegedi Törvényszék Cégbírósága jegyzi be.",
  },
  'szekesfehervar': {
    enterprises: 67112,
    ksh: "Fejér megyében 2025 végén 67 112 vállalkozás szerepelt a nyilvántartásban, amelyből 15 964 társas vállalkozás (például kft., bt., zrt., nyrt.) – KSH-adat.",
    nav: "Adóügyekben a székesfehérvári székhelyű NAV Fejér Megyei Adó- és Vámigazgatósága az illetékes.",
    law: "A Fejér megyei cégek bejegyzése a Székesfehérvári Törvényszék Cégbíróságán zajlik, és a törvényszéki hatáskörbe tartozó perekben is ez a bíróság jár el első fokon.",
    audit: "A Fejér megyei cégek átalakulását, tőkeemelését és egyéb változásait a Székesfehérvári Törvényszék Cégbírósága jegyzi be.",
  },
  'gyor': {
    enterprises: 81350,
    ksh: "Győr-Moson-Sopron megyében 2025 végén 81 350 vállalkozás szerepelt a nyilvántartásban, amelyből 19 057 társas vállalkozás (például kft., bt., zrt., nyrt.) – KSH-adat.",
    nav: "Adóügyekben a győri székhelyű NAV Győr-Moson-Sopron Megyei Adó- és Vámigazgatósága az illetékes.",
    law: "A Győr-Moson-Sopron megyei cégek bejegyzése a Győri Törvényszék Cégbíróságán zajlik, és a törvényszéki hatáskörbe tartozó perekben is ez a bíróság jár el első fokon.",
    audit: "A Győr-Moson-Sopron megyei cégek átalakulását, tőkeemelését és egyéb változásait a Győri Törvényszék Cégbírósága jegyzi be.",
  },
  'debrecen': {
    enterprises: 99525,
    ksh: "Hajdú-Bihar megyében 2025 végén 99 525 vállalkozás szerepelt a nyilvántartásban, amelyből 18 077 társas vállalkozás (például kft., bt., zrt., nyrt.) – KSH-adat.",
    nav: "Adóügyekben a debreceni székhelyű NAV Hajdú-Bihar Megyei Adó- és Vámigazgatósága az illetékes.",
    law: "A Hajdú-Bihar megyei cégek bejegyzése a Debreceni Törvényszék Cégbíróságán zajlik, és a törvényszéki hatáskörbe tartozó perekben is ez a bíróság jár el első fokon.",
    audit: "A Hajdú-Bihar megyei cégek átalakulását, tőkeemelését és egyéb változásait a Debreceni Törvényszék Cégbírósága jegyzi be.",
  },
  'eger': {
    enterprises: 46838,
    ksh: "Heves megyében 2025 végén 46 838 vállalkozás szerepelt a nyilvántartásban, amelyből 8 628 társas vállalkozás (például kft., bt., zrt., nyrt.) – KSH-adat.",
    nav: "Adóügyekben a NAV Heves Megyei Adó- és Vámigazgatósága az illetékes.",
    law: "A Heves megyei cégek bejegyzése az Egri Törvényszék Cégbíróságán zajlik, és a törvényszéki hatáskörbe tartozó perekben is ez a bíróság jár el első fokon.",
    audit: "A Heves megyei cégek átalakulását, tőkeemelését és egyéb változásait az Egri Törvényszék Cégbírósága jegyzi be.",
  },
  'szolnok': {
    enterprises: 53597,
    ksh: "Jász-Nagykun-Szolnok megyében 2025 végén 53 597 vállalkozás szerepelt a nyilvántartásban, amelyből 9 529 társas vállalkozás (például kft., bt., zrt., nyrt.) – KSH-adat.",
    nav: "Adóügyekben a szolnoki székhelyű NAV Jász-Nagykun-Szolnok Megyei Adó- és Vámigazgatósága az illetékes.",
    law: "A Jász-Nagykun-Szolnok megyei cégek bejegyzése a Szolnoki Törvényszék Cégbíróságán zajlik, és a törvényszéki hatáskörbe tartozó perekben is ez a bíróság jár el első fokon.",
    audit: "A Jász-Nagykun-Szolnok megyei cégek átalakulását, tőkeemelését és egyéb változásait a Szolnoki Törvényszék Cégbírósága jegyzi be.",
  },
  'tatabanya': {
    enterprises: 44290,
    ksh: "Komárom-Esztergom megyében 2025 végén 44 290 vállalkozás szerepelt a nyilvántartásban, amelyből 11 595 társas vállalkozás (például kft., bt., zrt., nyrt.) – KSH-adat.",
    nav: "Adóügyekben a tatabányai székhelyű NAV Komárom-Esztergom Megyei Adó- és Vámigazgatósága az illetékes.",
    law: "A Komárom-Esztergom megyei cégek bejegyzése a Tatabányai Törvényszék Cégbíróságán zajlik, és a törvényszéki hatáskörbe tartozó perekben is ez a bíróság jár el első fokon.",
    audit: "A Komárom-Esztergom megyei cégek átalakulását, tőkeemelését és egyéb változásait a Tatabányai Törvényszék Cégbírósága jegyzi be.",
  },
  'salgotarjan': {
    enterprises: 24054,
    ksh: "Nógrád megyében 2025 végén 24 054 vállalkozás szerepelt a nyilvántartásban, amelyből 4 897 társas vállalkozás (például kft., bt., zrt., nyrt.) – KSH-adat.",
    nav: "Adóügyekben a salgótarjáni székhelyű NAV Nógrád Megyei Adó- és Vámigazgatósága az illetékes.",
    law: "Nógrád megyében a törvényszék nem a megyeszékhelyen, hanem Balassagyarmaton működik: a cégek bejegyzése és a törvényszéki hatáskörbe tartozó perek is a Balassagyarmati Törvényszékhez tartoznak.",
    audit: "A Nógrád megyei cégek átalakulását, tőkeemelését és egyéb változásait a Balassagyarmati Törvényszék Cégbírósága jegyzi be, amely nem a megyeszékhelyen, hanem Balassagyarmaton működik.",
  },
  'kaposvar': {
    enterprises: 57584,
    ksh: "Somogy megyében 2025 végén 57 584 vállalkozás szerepelt a nyilvántartásban, amelyből 10 639 társas vállalkozás (például kft., bt., zrt., nyrt.) – KSH-adat.",
    nav: "Adóügyekben a NAV Somogy Megyei Adó- és Vámigazgatósága az illetékes.",
    law: "A Somogy megyei cégek bejegyzése a Kaposvári Törvényszék Cégbíróságán zajlik, és a törvényszéki hatáskörbe tartozó perekben is ez a bíróság jár el első fokon.",
    audit: "A Somogy megyei cégek átalakulását, tőkeemelését és egyéb változásait a Kaposvári Törvényszék Cégbírósága jegyzi be.",
  },
  'nyiregyhaza': {
    enterprises: 107728,
    ksh: "Szabolcs-Szatmár-Bereg megyében 2025 végén 107 728 vállalkozás szerepelt a nyilvántartásban, amelyből 14 816 társas vállalkozás (például kft., bt., zrt., nyrt.) – KSH-adat.",
    nav: "Adóügyekben a nyíregyházi székhelyű NAV Szabolcs-Szatmár-Bereg Megyei Adó- és Vámigazgatósága az illetékes.",
    law: "A Szabolcs-Szatmár-Bereg megyei cégek bejegyzése a Nyíregyházi Törvényszék Cégbíróságán zajlik, és a törvényszéki hatáskörbe tartozó perekben is ez a bíróság jár el első fokon.",
    audit: "A Szabolcs-Szatmár-Bereg megyei cégek átalakulását, tőkeemelését és egyéb változásait a Nyíregyházi Törvényszék Cégbírósága jegyzi be.",
  },
  'szekszard': {
    enterprises: 36411,
    ksh: "Tolna megyében 2025 végén 36 411 vállalkozás szerepelt a nyilvántartásban, amelyből 6 964 társas vállalkozás (például kft., bt., zrt., nyrt.) – KSH-adat.",
    nav: "Adóügyekben a szekszárdi székhelyű NAV Tolna Megyei Adó- és Vámigazgatósága az illetékes.",
    law: "A Tolna megyei cégek bejegyzése a Szekszárdi Törvényszék Cégbíróságán zajlik, és a törvényszéki hatáskörbe tartozó perekben is ez a bíróság jár el első fokon.",
    audit: "A Tolna megyei cégek átalakulását, tőkeemelését és egyéb változásait a Szekszárdi Törvényszék Cégbírósága jegyzi be.",
  },
  'szombathely': {
    enterprises: 43023,
    ksh: "Vas megyében 2025 végén 43 023 vállalkozás szerepelt a nyilvántartásban, amelyből 8 229 társas vállalkozás (például kft., bt., zrt., nyrt.) – KSH-adat.",
    nav: "Adóügyekben a NAV Vas Megyei Adó- és Vámigazgatósága az illetékes.",
    law: "A Vas megyei cégek bejegyzése a Szombathelyi Törvényszék Cégbíróságán zajlik, és a törvényszéki hatáskörbe tartozó perekben is ez a bíróság jár el első fokon.",
    audit: "A Vas megyei cégek átalakulását, tőkeemelését és egyéb változásait a Szombathelyi Törvényszék Cégbírósága jegyzi be.",
  },
  'veszprem': {
    enterprises: 59039,
    ksh: "Veszprém megyében 2025 végén 59 039 vállalkozás szerepelt a nyilvántartásban, amelyből 12 653 társas vállalkozás (például kft., bt., zrt., nyrt.) – KSH-adat.",
    nav: "Adóügyekben a veszprémi székhelyű NAV Veszprém Megyei Adó- és Vámigazgatósága az illetékes.",
    law: "A Veszprém megyei cégek bejegyzése a Veszprémi Törvényszék Cégbíróságán zajlik, és a törvényszéki hatáskörbe tartozó perekben is ez a bíróság jár el első fokon.",
    audit: "A Veszprém megyei cégek átalakulását, tőkeemelését és egyéb változásait a Veszprémi Törvényszék Cégbírósága jegyzi be.",
  },
  'zalaegerszeg': {
    enterprises: 51615,
    ksh: "Zala megyében 2025 végén 51 615 vállalkozás szerepelt a nyilvántartásban, amelyből 10 041 társas vállalkozás (például kft., bt., zrt., nyrt.) – KSH-adat.",
    nav: "Adóügyekben a zalaegerszegi székhelyű NAV Zala Megyei Adó- és Vámigazgatósága az illetékes.",
    law: "A Zala megyei cégek bejegyzése a Zalaegerszegi Törvényszék Cégbíróságán zajlik, és a törvényszéki hatáskörbe tartozó perekben is ez a bíróság jár el első fokon.",
    audit: "A Zala megyei cégek átalakulását, tőkeemelését és egyéb változásait a Zalaegerszegi Törvényszék Cégbírósága jegyzi be.",
  },
};

/** A szakterülethez illő helyi mondatok. */
export function localSentences(profSlug: string, locSlug: string): string[] {
  const f = LOCAL_FACTS[locSlug];
  if (!f) return [];
  switch (profSlug) {
    case 'ugyved': return [f.law];
    case 'konyvvizsgalo': return [f.ksh, f.audit];
    default: return [f.ksh, f.nav];
  }
}
