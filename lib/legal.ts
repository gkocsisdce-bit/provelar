// A jogi oldalak (impresszum, ÁSZF, adatvédelmi tájékoztató) közös adatai egy helyen.
// A még ismeretlen adatok TODO jelöléssel jelennek meg az oldalon, hogy ne maradjanak észrevétlenül.

export const TODO = '[kitöltendő]';

export const OPERATOR = {
  /** A portál üzemeltetője (szolgáltató / adatkezelő) – cégnév. */
  name: TODO,
  seat: TODO,
  registry: TODO, // cégjegyzékszám vagy nyilvántartási szám
  registryCourt: TODO, // pl. Fővárosi Törvényszék Cégbírósága
  taxNumber: TODO,
  euVatNumber: TODO, // közösségi adószám
  representative: TODO,
  email: 'info@provelar.hu',
  privacyEmail: 'adatvedelem@provelar.hu',
  phone: TODO,
  website: 'https://provelar.hu',
};

/** Tárhelyszolgáltató és egyéb adatfeldolgozók. */
export const HOSTING = {
  name: 'Hetzner Online GmbH',
  address: 'Industriestr. 25, 91710 Gunzenhausen, Németország',
  email: 'info@hetzner.com',
  web: 'https://www.hetzner.com',
  serverLocation: 'Nürnberg, Németország (Európai Unió)',
};

export const MAIL_PROVIDER = {
  name: 'Rackhost Zrt.',
  address: '6722 Szeged, Tisza Lajos krt. 41.',
  web: 'https://www.rackhost.hu',
};

/** A dokumentumok hatálybalépésének dátuma (módosításkor frissítendő). */
export const LEGAL_EFFECTIVE_DATE = TODO;
export const LEGAL_VERSION = 'tervezet – 2026. december';
