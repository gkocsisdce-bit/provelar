// Magyar szótár. Új felületi szöveg ide kerül kulccsal, és a komponens t('kulcs')-csal hivatkozik rá.
// A régi, még beégetett magyar szövegek fokozatosan kerülnek át (amikor egy második nyelv indul).
export const hu = {
  'brand.tagline': 'könyvelő, adótanácsadó, könyvvizsgáló, ügyvéd egy helyen',
  'request.comingSoon': 'Ebben az országban a keresés hamarosan indul.',
  'languages.title': 'Milyen nyelveken fogad megkeresést?',
  'languages.help': 'Csak olyan megkeresést kap, amely ezek egyikén íródott. Jelölje be azokat a nyelveket, amelyeken szakmai ügyet vállalni tud.',
  'languages.foreign': 'Más országból érkező megkereséseket is fogadok',
  'languages.foreignHelp': 'Például ha egy külföldi ügyfél vagy szakértő magyarországi ügyben keres szakembert. A határon átnyúló megkeresések később indulnak; a beállítás addig is elmenthető.',
  'footer.rights': 'Minden jog fenntartva.',
  'footer.geonames': 'Településadatok: GeoNames (CC BY 4.0)',
} as const;

export type MessageKey = keyof typeof hu;
export type Messages = Record<MessageKey, string>;
