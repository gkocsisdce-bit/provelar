// Engedélytípusok országonként: mit kér a regisztráció, és honnan ellenőrizhető.
//
// Minden ország saját listát kap. Egy bejegyzés leírja:
//  - melyik szakterület(ek)re jogosít,
//  - ki adja ki (kibocsátó szerv) és melyik nyilvántartásban szerepel,
//  - hol ellenőrizhető (nyilvántartás címe) – az admin ezt a linket látja jóváhagyáskor,
//  - milyen formátumú az azonosító (a regisztráció már beíráskor jelzi az elírást).
//
// A nyilvántartások címeit élesítés előtt ellenőrizni kell; ahol `registerUrl` üres, ott az admin
// a nyilvántartás neve alapján keres. Új ország: új kulcs a CREDENTIALS objektumban.

export type CredentialType = {
  value: string;
  label: string;
  categories: string[];
  issuer: string;
  registerName: string;
  registerUrl?: string;
  /** Az azonosító elvárt formája (ha ismert). Csak figyelmeztet, nem tilt. */
  numberPattern?: RegExp;
  numberHint?: string;
  /** A nyilvántartás letölthető (pl. Excel), így az ellenőrzés később automatizálható; kamarai tagságnál egyenként kell keresni. */
  downloadableRegister?: boolean;
};

export const CREDENTIALS: Record<string, CredentialType[]> = {
  HU: [
    {
      value: 'MKVK',
      label: 'Magyar Könyvvizsgálói Kamarai tag',
      categories: ['AUDITOR', 'TAX_ADVISOR', 'ACCOUNTANT'],
      issuer: 'Magyar Könyvvizsgálói Kamara',
      registerName: 'Kamarai tag könyvvizsgálók és könyvvizsgáló cégek nyilvántartása',
      numberHint: 'kamarai tagsági szám',
    },
    {
      value: 'MERLEG',
      label: 'Mérlegképes könyvelő',
      categories: ['ACCOUNTANT'],
      issuer: 'Pénzügyminisztérium',
      registerName: 'Könyvviteli szolgáltatást végzők nyilvántartása',
      numberHint: 'nyilvántartási szám',
      downloadableRegister: true,
    },
    {
      value: 'ADOTANACSADO',
      label: 'Adótanácsadó',
      categories: ['TAX_ADVISOR'],
      issuer: 'Pénzügyminisztérium',
      registerName: 'Adótanácsadók, adószakértők és okleveles adószakértők nyilvántartása',
      numberHint: 'nyilvántartási szám',
      downloadableRegister: true,
    },
    {
      value: 'ADOSZAKERTO',
      label: 'Adószakértő',
      categories: ['TAX_ADVISOR'],
      issuer: 'Pénzügyminisztérium',
      registerName: 'Adótanácsadók, adószakértők és okleveles adószakértők nyilvántartása',
      numberHint: 'nyilvántartási szám',
      downloadableRegister: true,
    },
    {
      value: 'OKLEV_ADO',
      label: 'Okleveles adószakértő',
      categories: ['TAX_ADVISOR'],
      issuer: 'Pénzügyminisztérium',
      registerName: 'Adótanácsadók, adószakértők és okleveles adószakértők nyilvántartása',
      numberHint: 'nyilvántartási szám',
      downloadableRegister: true,
    },
    {
      value: 'UGYVEDI',
      label: 'Magyar Ügyvédi Kamarai tag',
      categories: ['LAWYER'],
      issuer: 'Magyar Ügyvédi Kamara (területi kamarák)',
      registerName: 'Ügyvédi kamarai nyilvántartás',
      // Az Európai Bizottság ügyvédkeresője a nemzeti kamarák nyilvántartásából keres.
      registerUrl: 'https://webgate.ec.europa.eu/fal/index.html?lang=hu',
      numberHint: 'kamarai azonosító szám',
    },
  ],
};

export function credentialTypesFor(country: string | null | undefined): CredentialType[] {
  return CREDENTIALS[country || 'HU'] ?? [];
}

export function findCredentialType(country: string | null | undefined, value: string): CredentialType | undefined {
  return credentialTypesFor(country).find((c) => c.value === value);
}
