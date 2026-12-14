// Ügyvédi kérdésfa (Gábor jóváhagyása, 2026-12-14, „Ugyvedi kerdesfa tervezet v4”).
// GENERÁLT FÁJL a kérdésfa-táblázatból: kézzel ne szerkeszd, hanem a táblázatot, és generáld újra.
// Főterület → alterület(ek) → alterületenkénti kérdések. A kérdések válaszai a kérés `details` mezőjében,
// `lq_` kezdetű kulcsokon tárolódnak; az alterület-kulcsok az ügyvédi szűrés alapjai.

export type LawyerQuestion = { id: string; label: string; type: 'one' | 'multi' | 'date' | 'text'; opts: [string, string][]; required: boolean };
export type LawyerSub = { key: string; label: string; questions: LawyerQuestion[] };
export type LawyerArea = { key: string; label: string; desc: string; subs: LawyerSub[] };

export const LAWYER_TREE: LawyerArea[] = [
 {
  "key": "REAL_ESTATE",
  "label": "Ingatlan",
  "desc": "Ingatlanügyek: vétel, eladás, bérlet, építés, viták.",
  "subs": [
   {
    "key": "ingatlan_vetele_eladasa_ajan",
    "label": "Ingatlan vétele, eladása, ajándékozása",
    "questions": [
     {
      "id": "lq_ingatlan_vetele_eladasa_ajan_1",
      "label": "Ön vevő vagy eladó?",
      "type": "one",
      "opts": [
       [
        "vevo",
        "Vevő"
       ],
       [
        "elado",
        "Eladó"
       ],
       [
        "ajandekozo_vagy_mega",
        "Ajándékozó vagy megajándékozott"
       ],
       [
        "mas_helyett_intezem",
        "Más helyett intézem (családtag, meghatalmazás alapján)"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_ingatlan_vetele_eladasa_ajan_2",
      "label": "Milyen ingatlanról van szó?",
      "type": "one",
      "opts": [
       [
        "lakas",
        "Lakás"
       ],
       [
        "haz",
        "Ház"
       ],
       [
        "telek",
        "Telek"
       ],
       [
        "termofold",
        "Termőföld"
       ],
       [
        "uzleti_ingatlan",
        "Üzleti ingatlan"
       ],
       [
        "egyeb",
        "Egyéb"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_ingatlan_vetele_eladasa_ajan_3",
      "label": "Hol tart az ügylet?",
      "type": "one",
      "opts": [
       [
        "meg_csak_tajekozodom",
        "Még csak tájékozódom"
       ],
       [
        "megegyeztunk_foglalo",
        "Megegyeztünk, foglaló még nincs"
       ],
       [
        "foglalo_vagy_eloszer",
        "Foglaló vagy előszerződés már van"
       ],
       [
        "van_szerzodesterveze",
        "Van szerződéstervezet, át kell nézni"
       ],
       [
        "alairtuk_de_vita_let",
        "Aláírtuk, de vita lett belőle"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_ingatlan_vetele_eladasa_ajan_4",
      "label": "Mi szerepel a tulajdoni lapon?",
      "type": "multi",
      "opts": [
       [
        "bejegyzett_jelzalog",
        "Bejegyzett jelzálog (bankhitel)"
       ],
       [
        "vegrehajtasi_jog_vag",
        "Végrehajtási jog vagy tilalom"
       ],
       [
        "haszonelvezet",
        "Haszonélvezet"
       ],
       [
        "elovasarlasi_vagy_vi",
        "Elővásárlási vagy visszavásárlási jog"
       ],
       [
        "tobb_tulajdonos_oszt",
        "Több tulajdonos, osztatlanul"
       ],
       [
        "tiszta_nincs_bejegyz",
        "Tiszta, nincs bejegyzés"
       ],
       [
        "nem_neztem_meg",
        "Nem néztem meg"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_ingatlan_vetele_eladasa_ajan_5",
      "label": "Egyéb körülmények",
      "type": "multi",
      "opts": [
       [
        "bankhitelbol_fizetik",
        "Bankhitelből fizetik a vételárat"
       ],
       [
        "kulfoldi_a_vevo_vagy",
        "Külföldi a vevő vagy az eladó"
       ],
       [
        "egyik_sem",
        "Egyik sem"
       ]
      ],
      "required": false
     }
    ]
   },
   {
    "key": "berlet_hasznalat_haszonelvez",
    "label": "Bérlet, használat, haszonélvezet",
    "questions": [
     {
      "id": "lq_berlet_hasznalat_haszonelvez_1",
      "label": "Mi az Ön helyzete?",
      "type": "one",
      "opts": [
       [
        "en_adom_ki_az_ingatl",
        "Én adom ki az ingatlant"
       ],
       [
        "en_berlem_vagy_haszn",
        "Én bérlem vagy használom"
       ],
       [
        "haszonelvezo_vagyok",
        "Haszonélvező vagyok, vagy haszonélvezet terheli"
       ],
       [
        "mas_helyett_intezem",
        "Más helyett intézem (családtag, meghatalmazás alapján)"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_berlet_hasznalat_haszonelvez_2",
      "label": "Miben kér segítséget?",
      "type": "one",
      "opts": [
       [
        "uj_szerzodes",
        "Új szerződés"
       ],
       [
        "nem_fizetnek_vagy_ne",
        "Nem fizetnek (vagy nem tudok fizetni)"
       ],
       [
        "lejart_vagy_felmondt",
        "Lejárt vagy felmondták, de nem költözik ki"
       ],
       [
        "visszajar_e_a_kaucio",
        "Visszajár-e a kaució, ki fizeti a rezsit"
       ],
       [
        "ki_javitja_ki_fizeti",
        "Ki javítja, ki fizeti a károkat"
       ],
       [
        "haszonelvezet_alapit",
        "Haszonélvezet alapítása vagy megszüntetése"
       ],
       [
        "egyeb",
        "Egyéb"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_berlet_hasznalat_haszonelvez_3",
      "label": "Milyen ingatlanról van szó?",
      "type": "one",
      "opts": [
       [
        "lakas_vagy_haz",
        "Lakás vagy ház"
       ],
       [
        "uzlethelyiseg_iroda",
        "Üzlethelyiség, iroda"
       ],
       [
        "raktar_ipari_ingatla",
        "Raktár, ipari ingatlan"
       ],
       [
        "egyeb",
        "Egyéb"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_berlet_hasznalat_haszonelvez_4",
      "label": "Hol tart az ügy?",
      "type": "one",
      "opts": [
       [
        "meg_nincs_vita_szerz",
        "Még nincs vita, szerződés kell"
       ],
       [
        "egyeztetunk",
        "Egyeztetünk"
       ],
       [
        "irasban_felszolitott",
        "Írásban felszólítottunk vagy felmondtunk"
       ],
       [
        "birosag_vagy_kozjegy",
        "Bíróság vagy közjegyző előtt van"
       ],
       [
        "kilakoltatas_vagy_ve",
        "Kilakoltatás vagy végrehajtás előtt áll"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "tarsashaz_kozos_tulajdon",
    "label": "Társasház, közös tulajdon",
    "questions": [
     {
      "id": "lq_tarsashaz_kozos_tulajdon_1",
      "label": "Mi az Ön helyzete?",
      "type": "one",
      "opts": [
       [
        "tulajdonostars",
        "Tulajdonostárs"
       ],
       [
        "kozos_kepviselo_vagy",
        "Közös képviselő vagy intézőbizottság"
       ],
       [
        "tarsashazkezelo_ceg",
        "Társasházkezelő cég"
       ],
       [
        "mas_helyett_intezem",
        "Más helyett intézem (családtag, meghatalmazás alapján)"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_tarsashaz_kozos_tulajdon_2",
      "label": "Miben kér segítséget?",
      "type": "one",
      "opts": [
       [
        "kozos_koltseg_tartoz",
        "Közös költség, tartozás"
       ],
       [
        "kozgyulesi_hatarozat",
        "Közgyűlési határozat megtámadása"
       ],
       [
        "alapito_okirat_szmsz",
        "Alapító okirat, SZMSZ készítése vagy módosítása"
       ],
       [
        "kozos_tulajdon_megsz",
        "Közös tulajdon megszüntetése"
       ],
       [
        "felujitas_hibas_munk",
        "Felújítás, hibás munka"
       ],
       [
        "egyeb",
        "Egyéb"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_tarsashaz_kozos_tulajdon_3",
      "label": "Hol tart az ügy?",
      "type": "one",
      "opts": [
       [
        "meg_csak_egyeztetunk",
        "Még csak egyeztetünk"
       ],
       [
        "irasos_felszolitas_m",
        "Írásos felszólítás megtörtént"
       ],
       [
        "birosag_elott_van",
        "Bíróság előtt van"
       ],
       [
        "vegrehajtas_szakasza",
        "Végrehajtás szakaszában van"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "birtokvedelem_telekvita_szol",
    "label": "Birtokvédelem, telekvita, szolgalmi jog",
    "questions": [
     {
      "id": "lq_birtokvedelem_telekvita_szol_1",
      "label": "Mi a vita tárgya?",
      "type": "one",
      "opts": [
       [
        "hol_huzodik_a_hatar",
        "Hol húzódik a határ (telekhatár, ráépítés)"
       ],
       [
        "atjaras_ut_kozmuveze",
        "Átjárás, út, közművezeték (szolgalom)"
       ],
       [
        "elfoglaltak_lezartak",
        "Elfoglalták, lezárták, megakadályozzák a használatot"
       ],
       [
        "zavarja_a_szomszed_z",
        "Zavarja a szomszéd (zaj, szag, fák, kamera stb.)"
       ],
       [
        "egyeb",
        "Egyéb"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_birtokvedelem_telekvita_szol_2",
      "label": "Hol tart az ügy?",
      "type": "one",
      "opts": [
       [
        "meg_csak_beszeltunk",
        "Még csak beszéltünk"
       ],
       [
        "irasban_szoltam",
        "Írásban szóltam"
       ],
       [
        "a_jegyzonel_van",
        "A jegyzőnél van"
       ],
       [
        "a_birosagon_van",
        "A bíróságon van"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_birtokvedelem_telekvita_szol_3",
      "label": "Mikor kezdődött a zavarás?",
      "type": "one",
      "opts": [
       [
        "egy_even_belul",
        "Egy éven belül"
       ],
       [
        "tobb_mint_egy_eve",
        "Több mint egy éve"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": false
     }
    ]
   },
   {
    "key": "epites_ingatlanfejlesztes",
    "label": "Építés, ingatlanfejlesztés",
    "questions": [
     {
      "id": "lq_epites_ingatlanfejlesztes_1",
      "label": "Mi az Ön szerepe?",
      "type": "one",
      "opts": [
       [
        "epitteto_megrendelo",
        "Építtető, megrendelő"
       ],
       [
        "kivitelezo_alvallalk",
        "Kivitelező, alvállalkozó"
       ],
       [
        "fejleszto_beruhazo",
        "Fejlesztő, beruházó"
       ],
       [
        "vevo_uj_epitesu_inga",
        "Vevő (új építésű ingatlan)"
       ],
       [
        "mas_helyett_intezem",
        "Más helyett intézem (családtag, meghatalmazás alapján)"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_epites_ingatlanfejlesztes_2",
      "label": "Miben kér segítséget?",
      "type": "multi",
      "opts": [
       [
        "vallalkozasi_vagy_ki",
        "Vállalkozási vagy kivitelezési szerződés"
       ],
       [
        "hibas_teljesites_gar",
        "Hibás teljesítés, garancia"
       ],
       [
        "kesedelem_kotber",
        "Késedelem, kötbér"
       ],
       [
        "ki_nem_fizetett_munk",
        "Ki nem fizetett munka"
       ],
       [
        "epitesi_engedely_hat",
        "Építési engedély, hatósági ügy"
       ],
       [
        "projektfinanszirozas",
        "Projektfinanszírozás, biztosítékok"
       ],
       [
        "egyeb",
        "Egyéb"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_epites_ingatlanfejlesztes_3",
      "label": "Hol tart az ügy?",
      "type": "one",
      "opts": [
       [
        "szerzodeskotes_elott",
        "Szerződéskötés előtt"
       ],
       [
        "kivitelezes_folyik",
        "Kivitelezés folyik"
       ],
       [
        "atadas_atvetel_korul",
        "Átadás-átvétel körül vita van"
       ],
       [
        "birosagon_vagy_valas",
        "Bíróságon vagy választottbíróságon van"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "termofold",
    "label": "Termőföld",
    "questions": [
     {
      "id": "lq_termofold_1",
      "label": "Mi az ügy?",
      "type": "one",
      "opts": [
       [
        "termofold_vetele_vag",
        "Termőföld vétele vagy eladása"
       ],
       [
        "haszonberlet",
        "Haszonbérlet"
       ],
       [
        "elovasarlasi_jog_hat",
        "Elővásárlási jog, hatósági jóváhagyás"
       ],
       [
        "osztatlan_kozos_tula",
        "Osztatlan közös tulajdon megszüntetése"
       ],
       [
        "orokles",
        "Öröklés"
       ],
       [
        "egyeb",
        "Egyéb"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_termofold_2",
      "label": "Ön földműves vagy mezőgazdasági termelőszervezet?",
      "type": "one",
      "opts": [
       [
        "igen",
        "Igen"
       ],
       [
        "nem",
        "Nem"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "vegrehajtas_lefoglalas_arver",
    "label": "Végrehajtás, lefoglalás, árverezés",
    "questions": [
     {
      "id": "lq_vegrehajtas_lefoglalas_arver_1",
      "label": "Mi az Ön helyzete?",
      "type": "one",
      "opts": [
       [
        "az_en_vagyonomat_eri",
        "Az én vagyonomat érinti"
       ],
       [
        "kezeskent_vagy_adost",
        "Kezesként vagy adóstársként felelek"
       ],
       [
        "en_kerem_a_behajtast",
        "Én kérem a behajtást"
       ],
       [
        "vevokent_erdekel",
        "Vevőként érdekel"
       ],
       [
        "mas_helyett_intezem",
        "Más helyett intézem (családtag, meghatalmazás alapján)"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_vegrehajtas_lefoglalas_arver_2",
      "label": "Hol tart az eljárás?",
      "type": "one",
      "opts": [
       [
        "megkaptam_a_vegrehaj",
        "Megkaptam a végrehajtási értesítést"
       ],
       [
        "lefoglaltak_valamit",
        "Lefoglaltak valamit"
       ],
       [
        "megjelent_az_arveres",
        "Megjelent az árverési hirdetmény"
       ],
       [
        "mar_elarvereztek",
        "Már elárverezték"
       ],
       [
        "ki_kell_koltoznom",
        "Ki kell költöznöm"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_vegrehajtas_lefoglalas_arver_3",
      "label": "Mi a fő kérdés?",
      "type": "one",
      "opts": [
       [
        "nem_tartozom_ennyive",
        "Nem tartozom ennyivel (vagy egyáltalán)"
       ],
       [
        "tul_olcson_ertekelte",
        "Túl olcsón értékelték"
       ],
       [
        "szabalytalanul_jarta",
        "Szabálytalanul jártak el"
       ],
       [
        "megegyeznek_a_hitele",
        "Megegyeznék a hitelezővel"
       ],
       [
        "egyeb",
        "Egyéb"
       ]
      ],
      "required": true
     }
    ]
   }
  ]
 },
 {
  "key": "COMPANY_LAW",
  "label": "Cégjog",
  "desc": "Cégek alapítása, működése, átalakítása, megszüntetése.",
  "subs": [
   {
    "key": "cegalapitas",
    "label": "Cégalapítás",
    "questions": [
     {
      "id": "lq_cegalapitas_1",
      "label": "Milyen formában?",
      "type": "one",
      "opts": [
       [
        "kft",
        "Kft."
       ],
       [
        "zrt",
        "Zrt."
       ],
       [
        "bt_vagy_kkt",
        "Bt. vagy Kkt."
       ],
       [
        "egyeni_ceg",
        "Egyéni cég"
       ],
       [
        "alapitvany_egyesulet",
        "Alapítvány, egyesület, nonprofit"
       ],
       [
        "meg_nem_tudom",
        "Még nem tudom"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_cegalapitas_2",
      "label": "Hány tagja (tulajdonosa) lesz?",
      "type": "one",
      "opts": [
       [
        "1",
        "1"
       ],
       [
        "23",
        "2–3"
       ],
       [
        "4_vagy_tobb",
        "4 vagy több"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_cegalapitas_3",
      "label": "Lesz nem pénzbeli hozzájárulás (apport)?",
      "type": "one",
      "opts": [
       [
        "igen",
        "Igen"
       ],
       [
        "nem",
        "Nem"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_cegalapitas_4",
      "label": "Kell székhelyszolgáltatás?",
      "type": "one",
      "opts": [
       [
        "igen",
        "Igen"
       ],
       [
        "nem",
        "Nem"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": false
     },
     {
      "id": "lq_cegalapitas_5",
      "label": "Van külföldi tag vagy vezető?",
      "type": "one",
      "opts": [
       [
        "igen",
        "Igen"
       ],
       [
        "nem",
        "Nem"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "cegmodositas_atalakulas",
    "label": "Cégmódosítás, átalakulás",
    "questions": [
     {
      "id": "lq_cegmodositas_atalakulas_1",
      "label": "Mi változik?",
      "type": "multi",
      "opts": [
       [
        "tulajdonos_uzletresz",
        "Tulajdonos, üzletrész-átruházás"
       ],
       [
        "ugyvezeto_vezerigazg",
        "Ügyvezető, vezérigazgató"
       ],
       [
        "szekhely_telephely",
        "Székhely, telephely"
       ],
       [
        "tevekenysegi_kor",
        "Tevékenységi kör"
       ],
       [
        "jegyzett_toke",
        "Jegyzett tőke"
       ],
       [
        "cegforma_atalakulas",
        "Cégforma (átalakulás)"
       ],
       [
        "egyesules_vagy_szetv",
        "Egyesülés vagy szétválás"
       ],
       [
        "egyeb",
        "Egyéb"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_cegmodositas_atalakulas_2",
      "label": "Milyen formájú a cég?",
      "type": "one",
      "opts": [
       [
        "kft",
        "Kft."
       ],
       [
        "zrt",
        "Zrt."
       ],
       [
        "nyrt",
        "Nyrt."
       ],
       [
        "bt_vagy_kkt",
        "Bt. vagy Kkt."
       ],
       [
        "egyeb",
        "Egyéb"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_cegmodositas_atalakulas_3",
      "label": "Van külföldi tag vagy vezető?",
      "type": "one",
      "opts": [
       [
        "igen",
        "Igen"
       ],
       [
        "nem",
        "Nem"
       ]
      ],
      "required": false
     }
    ]
   },
   {
    "key": "tarsasagi_szerzodes_tagi_meg",
    "label": "Társasági szerződés, tagi megállapodás",
    "questions": [
     {
      "id": "lq_tarsasagi_szerzodes_tagi_meg_1",
      "label": "Miben kér segítséget?",
      "type": "one",
      "opts": [
       [
        "uj_tarsasagi_szerzod",
        "Új társasági szerződés vagy alapító okirat"
       ],
       [
        "meglevo_atnezese_mod",
        "Meglévő átnézése, módosítása"
       ],
       [
        "szindikatusi_tagi_me",
        "Szindikátusi (tagi) megállapodás"
       ],
       [
        "befektetoi_megallapo",
        "Befektetői megállapodás"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_tarsasagi_szerzodes_tagi_meg_2",
      "label": "Hány tagja van a cégnek?",
      "type": "one",
      "opts": [
       [
        "1",
        "1"
       ],
       [
        "23",
        "2–3"
       ],
       [
        "410",
        "4–10"
       ],
       [
        "10_nel_tobb",
        "10-nél több"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "tulajdonosi_vita",
    "label": "Tulajdonosi vita",
    "questions": [
     {
      "id": "lq_tulajdonosi_vita_1",
      "label": "Mi az Ön szerepe?",
      "type": "one",
      "opts": [
       [
        "tobbsegi_tag",
        "Többségi tag"
       ],
       [
        "kisebbsegi_tag",
        "Kisebbségi tag"
       ],
       [
        "ugyvezeto",
        "Ügyvezető"
       ],
       [
        "maga_a_ceg",
        "Maga a cég"
       ],
       [
        "mas_helyett_intezem",
        "Más helyett intézem (családtag, meghatalmazás alapján)"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_tulajdonosi_vita_2",
      "label": "Miről szól a vita?",
      "type": "multi",
      "opts": [
       [
        "hatarozat_megtamadas",
        "Határozat megtámadása"
       ],
       [
        "tag_kizarasa_vagy_ki",
        "Tag kizárása vagy kilépése"
       ],
       [
        "uzletresz_erteke_kiv",
        "Üzletrész értéke, kivásárlás"
       ],
       [
        "ugyvezeto_felelosseg",
        "Ügyvezető felelőssége"
       ],
       [
        "osztalek_tajekoztata",
        "Osztalék, tájékoztatás"
       ],
       [
        "egyeb",
        "Egyéb"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_tulajdonosi_vita_3",
      "label": "Hol tart az ügy?",
      "type": "one",
      "opts": [
       [
        "meg_targyalunk",
        "Még tárgyalunk"
       ],
       [
        "felszolitas_megtorte",
        "Felszólítás megtörtént"
       ],
       [
        "birosag_vagy_valaszt",
        "Bíróság vagy választottbíróság előtt"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "vegelszamolas_felszamolas_ke",
    "label": "Végelszámolás, felszámolás, kényszertörlés",
    "questions": [
     {
      "id": "lq_vegelszamolas_felszamolas_ke_1",
      "label": "Mi a helyzet?",
      "type": "one",
      "opts": [
       [
        "onkentesen_megszunte",
        "Önkéntesen megszüntetnénk (végelszámolás)"
       ],
       [
        "egyszerusitett_vegel",
        "Egyszerűsített végelszámolás"
       ],
       [
        "felszamolas_indult_v",
        "Felszámolás indult vagy indulhat ellenünk"
       ],
       [
        "hitelezokent_erint_e",
        "Hitelezőként érint egy felszámolás"
       ],
       [
        "kenyszertorles",
        "Kényszertörlés"
       ],
       [
        "egyeb",
        "Egyéb"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_vegelszamolas_felszamolas_ke_2",
      "label": "Van a cégnek tartozása?",
      "type": "one",
      "opts": [
       [
        "nincs",
        "Nincs"
       ],
       [
        "van_de_rendezheto",
        "Van, de rendezhető"
       ],
       [
        "jelentos_nem_rendezh",
        "Jelentős, nem rendezhető"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "folyamatos_jogi_tamogatas_a",
    "label": "Folyamatos jogi támogatás a cégnek",
    "questions": [
     {
      "id": "lq_folyamatos_jogi_tamogatas_a_1",
      "label": "Milyen ügyekben?",
      "type": "multi",
      "opts": [
       [
        "szerzodesek",
        "Szerződések"
       ],
       [
        "munkajog",
        "Munkajog"
       ],
       [
        "cegugyek",
        "Cégügyek"
       ],
       [
        "kovetelesek",
        "Követelések"
       ],
       [
        "adatvedelem",
        "Adatvédelem"
       ],
       [
        "minden_felmerulo_ugy",
        "Minden felmerülő ügy"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_folyamatos_jogi_tamogatas_a_2",
      "label": "Becsült havi igény",
      "type": "one",
      "opts": [
       [
        "nehany_ora",
        "Néhány óra"
       ],
       [
        "520_ora",
        "5–20 óra"
       ],
       [
        "20_oranal_tobb",
        "20 óránál több"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": true
     }
    ]
   }
  ]
 },
 {
  "key": "MA",
  "label": "Cégeladás, cégvásárlás",
  "desc": "Cég, üzletrész vagy üzletág adásvétele, befektetés.",
  "subs": [
   {
    "key": "ceg_vagy_uzletresz_eladasa",
    "label": "Cég vagy üzletrész eladása",
    "questions": [
     {
      "id": "lq_ma_1",
      "label": "Mi az ügylet tárgya?",
      "type": "one",
      "opts": [
       [
        "uzletresz_vagy_reszv",
        "Üzletrész vagy részvény"
       ],
       [
        "eszkozok_uzletag",
        "Eszközök, üzletág"
       ],
       [
        "meg_nem_tudom",
        "Még nem tudom"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_ma_2",
      "label": "Mekkora a célcég (árbevétel)?",
      "type": "one",
      "opts": [
       [
        "500_millio_ft_alatt",
        "500 millió Ft alatt"
       ],
       [
        "500_millio_5_milliar",
        "500 millió – 5 milliárd Ft"
       ],
       [
        "5_milliard_ft_felett",
        "5 milliárd Ft felett"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_ma_3",
      "label": "Hol tart a tranzakció?",
      "type": "one",
      "opts": [
       [
        "elokeszites_partnerk",
        "Előkészítés, partnerkeresés"
       ],
       [
        "szandeknyilatkozat_l",
        "Szándéknyilatkozat (LOI) aláírva"
       ],
       [
        "atvilagitas_folyik",
        "Átvilágítás folyik"
       ],
       [
        "szerzodestargyalas",
        "Szerződéstárgyalás"
       ],
       [
        "zaras_utan_vita",
        "Zárás után, vita"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_ma_4",
      "label": "Van külföldi fél?",
      "type": "one",
      "opts": [
       [
        "igen",
        "Igen"
       ],
       [
        "nem",
        "Nem"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "ceg_vagy_uzletresz_vasarlasa",
    "label": "Cég vagy üzletrész vásárlása",
    "questions": [
     {
      "id": "lq_ma_1",
      "label": "Mi az ügylet tárgya?",
      "type": "one",
      "opts": [
       [
        "uzletresz_vagy_reszv",
        "Üzletrész vagy részvény"
       ],
       [
        "eszkozok_uzletag",
        "Eszközök, üzletág"
       ],
       [
        "meg_nem_tudom",
        "Még nem tudom"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_ma_2",
      "label": "Mekkora a célcég (árbevétel)?",
      "type": "one",
      "opts": [
       [
        "500_millio_ft_alatt",
        "500 millió Ft alatt"
       ],
       [
        "500_millio_5_milliar",
        "500 millió – 5 milliárd Ft"
       ],
       [
        "5_milliard_ft_felett",
        "5 milliárd Ft felett"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_ma_3",
      "label": "Hol tart a tranzakció?",
      "type": "one",
      "opts": [
       [
        "elokeszites_partnerk",
        "Előkészítés, partnerkeresés"
       ],
       [
        "szandeknyilatkozat_l",
        "Szándéknyilatkozat (LOI) aláírva"
       ],
       [
        "atvilagitas_folyik",
        "Átvilágítás folyik"
       ],
       [
        "szerzodestargyalas",
        "Szerződéstárgyalás"
       ],
       [
        "zaras_utan_vita",
        "Zárás után, vita"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_ma_4",
      "label": "Van külföldi fél?",
      "type": "one",
      "opts": [
       [
        "igen",
        "Igen"
       ],
       [
        "nem",
        "Nem"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "befektetes_bevonasa_befektet",
    "label": "Befektetés bevonása, befektetés",
    "questions": [
     {
      "id": "lq_ma_1",
      "label": "Mi az ügylet tárgya?",
      "type": "one",
      "opts": [
       [
        "uzletresz_vagy_reszv",
        "Üzletrész vagy részvény"
       ],
       [
        "eszkozok_uzletag",
        "Eszközök, üzletág"
       ],
       [
        "meg_nem_tudom",
        "Még nem tudom"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_ma_2",
      "label": "Mekkora a célcég (árbevétel)?",
      "type": "one",
      "opts": [
       [
        "500_millio_ft_alatt",
        "500 millió Ft alatt"
       ],
       [
        "500_millio_5_milliar",
        "500 millió – 5 milliárd Ft"
       ],
       [
        "5_milliard_ft_felett",
        "5 milliárd Ft felett"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_ma_3",
      "label": "Hol tart a tranzakció?",
      "type": "one",
      "opts": [
       [
        "elokeszites_partnerk",
        "Előkészítés, partnerkeresés"
       ],
       [
        "szandeknyilatkozat_l",
        "Szándéknyilatkozat (LOI) aláírva"
       ],
       [
        "atvilagitas_folyik",
        "Átvilágítás folyik"
       ],
       [
        "szerzodestargyalas",
        "Szerződéstárgyalás"
       ],
       [
        "zaras_utan_vita",
        "Zárás után, vita"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_ma_4",
      "label": "Van külföldi fél?",
      "type": "one",
      "opts": [
       [
        "igen",
        "Igen"
       ],
       [
        "nem",
        "Nem"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "jogi_atvilagitas_due_diligen",
    "label": "Jogi átvilágítás (due diligence)",
    "questions": [
     {
      "id": "lq_ma_1",
      "label": "Mi az ügylet tárgya?",
      "type": "one",
      "opts": [
       [
        "uzletresz_vagy_reszv",
        "Üzletrész vagy részvény"
       ],
       [
        "eszkozok_uzletag",
        "Eszközök, üzletág"
       ],
       [
        "meg_nem_tudom",
        "Még nem tudom"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_ma_2",
      "label": "Mekkora a célcég (árbevétel)?",
      "type": "one",
      "opts": [
       [
        "500_millio_ft_alatt",
        "500 millió Ft alatt"
       ],
       [
        "500_millio_5_milliar",
        "500 millió – 5 milliárd Ft"
       ],
       [
        "5_milliard_ft_felett",
        "5 milliárd Ft felett"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_ma_3",
      "label": "Hol tart a tranzakció?",
      "type": "one",
      "opts": [
       [
        "elokeszites_partnerk",
        "Előkészítés, partnerkeresés"
       ],
       [
        "szandeknyilatkozat_l",
        "Szándéknyilatkozat (LOI) aláírva"
       ],
       [
        "atvilagitas_folyik",
        "Átvilágítás folyik"
       ],
       [
        "szerzodestargyalas",
        "Szerződéstárgyalás"
       ],
       [
        "zaras_utan_vita",
        "Zárás után, vita"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_ma_4",
      "label": "Van külföldi fél?",
      "type": "one",
      "opts": [
       [
        "igen",
        "Igen"
       ],
       [
        "nem",
        "Nem"
       ]
      ],
      "required": true
     }
    ]
   }
  ]
 },
 {
  "key": "CONTRACTS",
  "label": "Szerződések",
  "desc": "Üzleti és magánszerződések készítése, átnézése, vitái.",
  "subs": [
   {
    "key": "szerzodes_megirasa",
    "label": "Szerződés megírása",
    "questions": [
     {
      "id": "lq_szerzodes_megirasa_1",
      "label": "Milyen szerződés?",
      "type": "one",
      "opts": [
       [
        "adasvetel_szallitas",
        "Adásvétel, szállítás"
       ],
       [
        "vallalkozasi_megbiza",
        "Vállalkozási, megbízási"
       ],
       [
        "forgalmazasi_ugynoki",
        "Forgalmazási, ügynöki"
       ],
       [
        "licenc_szoftver_it",
        "Licenc, szoftver, IT"
       ],
       [
        "kolcson_biztositek",
        "Kölcsön, biztosíték"
       ],
       [
        "titoktartasi_nda",
        "Titoktartási (NDA)"
       ],
       [
        "egyeb",
        "Egyéb"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_szerzodes_megirasa_2",
      "label": "Mekkora a szerződés?",
      "type": "one",
      "opts": [
       [
        "nehany_oldal",
        "Néhány oldal"
       ],
       [
        "kozepes",
        "Közepes"
       ],
       [
        "terjedelmes_osszetet",
        "Terjedelmes, összetett"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_szerzodes_megirasa_3",
      "label": "Egyedi vagy minta alapján?",
      "type": "one",
      "opts": [
       [
        "egyedi",
        "Egyedi"
       ],
       [
        "van_mintank_azt_kell",
        "Van mintánk, azt kell igazítani"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_szerzodes_megirasa_4",
      "label": "Van külföldi fél?",
      "type": "one",
      "opts": [
       [
        "igen",
        "Igen"
       ],
       [
        "nem",
        "Nem"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "szerzodes_atnezese_velemenye",
    "label": "Szerződés átnézése, véleményezése",
    "questions": [
     {
      "id": "lq_szerzodes_atnezese_velemenye_1",
      "label": "Kinek a tervezete?",
      "type": "one",
      "opts": [
       [
        "a_mienk",
        "A miénk"
       ],
       [
        "a_masik_fele",
        "A másik félé"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_szerzodes_atnezese_velemenye_2",
      "label": "Hány oldal nagyjából?",
      "type": "one",
      "opts": [
       [
        "10_alatt",
        "10 alatt"
       ],
       [
        "1030",
        "10–30"
       ],
       [
        "30_felett",
        "30 felett"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_szerzodes_atnezese_velemenye_3",
      "label": "Kell tárgyalni is a másik féllel?",
      "type": "one",
      "opts": [
       [
        "igen",
        "Igen"
       ],
       [
        "nem",
        "Nem"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "szerzodeses_jogvitak",
    "label": "Szerződéses jogviták",
    "questions": [
     {
      "id": "lq_szerzodeses_jogvitak_1",
      "label": "Ön melyik oldalon áll?",
      "type": "one",
      "opts": [
       [
        "mi_kovetelunk",
        "Mi követelünk"
       ],
       [
        "tolunk_kovetelnek",
        "Tőlünk követelnek"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_szerzodeses_jogvitak_2",
      "label": "Mi a probléma?",
      "type": "multi",
      "opts": [
       [
        "nem_fizettek",
        "Nem fizettek"
       ],
       [
        "nem_vagy_hibasan_tel",
        "Nem vagy hibásan teljesítettek"
       ],
       [
        "kesedelem_kotber",
        "Késedelem, kötbér"
       ],
       [
        "felmondas_elallas",
        "Felmondás, elállás"
       ],
       [
        "egyeb",
        "Egyéb"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_szerzodeses_jogvitak_3",
      "label": "Hol tart az ügy?",
      "type": "one",
      "opts": [
       [
        "egyeztetunk",
        "Egyeztetünk"
       ],
       [
        "felszolitas_megtorte",
        "Felszólítás megtörtént"
       ],
       [
        "per_vagy_valasztottb",
        "Per vagy választottbírósági eljárás folyik"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "altalanos_szerzodesi_feltete",
    "label": "Általános szerződési feltételek (ÁSZF)",
    "questions": [
     {
      "id": "lq_altalanos_szerzodesi_feltete_1",
      "label": "Hol használná?",
      "type": "multi",
      "opts": [
       [
        "webshop_online_szolg",
        "Webshop, online szolgáltatás"
       ],
       [
        "uzleti_partnereknek",
        "Üzleti partnereknek"
       ],
       [
        "fogyasztoknak_szemel",
        "Fogyasztóknak, személyesen"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_altalanos_szerzodesi_feltete_2",
      "label": "Van már ÁSZF-je?",
      "type": "one",
      "opts": [
       [
        "nincs_ujat_kerunk",
        "Nincs, újat kérünk"
       ],
       [
        "van_frissiteni_kell",
        "Van, frissíteni kell"
       ]
      ],
      "required": true
     }
    ]
   }
  ]
 },
 {
  "key": "DAMAGES_DEBT",
  "label": "Követelések és kártérítés",
  "desc": "Tartozás behajtása, kártérítési igények.",
  "subs": [
   {
    "key": "tartozas_behajtasa",
    "label": "Tartozás behajtása",
    "questions": [
     {
      "id": "lq_tartozas_behajtasa_1",
      "label": "Ön melyik oldalon áll?",
      "type": "one",
      "opts": [
       [
        "nekem_tartoznak",
        "Nekem tartoznak"
       ],
       [
        "tolem_kovetelnek",
        "Tőlem követelnek"
       ],
       [
        "kezeskent_vagy_adost",
        "Kezesként vagy adóstársként felelek"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_tartozas_behajtasa_2",
      "label": "Hány adósról van szó?",
      "type": "one",
      "opts": [
       [
        "1",
        "1"
       ],
       [
        "210",
        "2–10"
       ],
       [
        "10_nel_tobb_tomeges",
        "10-nél több (tömeges)"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_tartozas_behajtasa_3",
      "label": "Van már végrehajtható irat?",
      "type": "one",
      "opts": [
       [
        "nincs",
        "Nincs"
       ],
       [
        "van_fizetesi_meghagy",
        "Van fizetési meghagyás"
       ],
       [
        "van_jogeros_itelet_v",
        "Van jogerős ítélet vagy határozat"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_tartozas_behajtasa_4",
      "label": "Hol tart az ügy?",
      "type": "one",
      "opts": [
       [
        "meg_nem_szolitottam",
        "Még nem szólítottam fel"
       ],
       [
        "felszolitas_megtorte",
        "Felszólítás megtörtént"
       ],
       [
        "fizetesi_meghagyast",
        "Fizetési meghagyást adtunk be, vagy pereltünk"
       ],
       [
        "vegrehajtas_folyik",
        "Végrehajtás folyik"
       ],
       [
        "az_ados_felszamolas",
        "Az adós felszámolás alatt áll"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "fizetesi_meghagyas_vegrehajt",
    "label": "Fizetési meghagyás, végrehajtás",
    "questions": [
     {
      "id": "lq_fizetesi_meghagyas_vegrehajt_1",
      "label": "Ön melyik oldalon áll?",
      "type": "one",
      "opts": [
       [
        "jogosult_hitelezo",
        "Jogosult (hitelező)"
       ],
       [
        "kotelezett_ados",
        "Kötelezett (adós)"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_fizetesi_meghagyas_vegrehajt_2",
      "label": "Hol tart az eljárás?",
      "type": "one",
      "opts": [
       [
        "fizetesi_meghagyast",
        "Fizetési meghagyást kaptam, ellentmondanék"
       ],
       [
        "fizetesi_meghagyast_",
        "Fizetési meghagyást adnék be"
       ],
       [
        "vegrehajtas_indult",
        "Végrehajtás indult"
       ],
       [
        "vegrehajtast_kernek",
        "Végrehajtást kérnék"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "karterites",
    "label": "Kártérítés",
    "questions": [
     {
      "id": "lq_karterites_1",
      "label": "Ön melyik oldalon áll?",
      "type": "one",
      "opts": [
       [
        "engem_ert_kar",
        "Engem ért kár"
       ],
       [
        "tolem_kovetelnek_kar",
        "Tőlem követelnek kártérítést"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_karterites_2",
      "label": "Mi okozta a kárt?",
      "type": "one",
      "opts": [
       [
        "szerzodesszeges",
        "Szerződésszegés"
       ],
       [
        "baleset_serules",
        "Baleset, sérülés"
       ],
       [
        "orvosi_ellatas",
        "Orvosi ellátás"
       ],
       [
        "hatosagi_dontes",
        "Hatósági döntés"
       ],
       [
        "vezeto_tisztsegvisel",
        "Vezető tisztségviselő döntése"
       ],
       [
        "egyeb",
        "Egyéb"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_karterites_3",
      "label": "Hol tart az ügy?",
      "type": "one",
      "opts": [
       [
        "igenyt_meg_nem_jelen",
        "Igényt még nem jelentettünk be"
       ],
       [
        "bejelentettuk_elutas",
        "Bejelentettük, elutasították"
       ],
       [
        "per_folyik",
        "Per folyik"
       ]
      ],
      "required": true
     }
    ]
   }
  ]
 },
 {
  "key": "LABOR_LAW",
  "label": "Munkajog",
  "desc": "Munkaviszony létesítése, megszüntetése, munkahelyi viták.",
  "subs": [
   {
    "key": "munkaszerzodes_belso_szabaly",
    "label": "Munkaszerződés, belső szabályzatok",
    "questions": [
     {
      "id": "lq_munkaszerzodes_belso_szabaly_1",
      "label": "Mire van szükség?",
      "type": "multi",
      "opts": [
       [
        "munkaszerzodes_minta",
        "Munkaszerződés minta"
       ],
       [
        "vezetoi_szerzodes",
        "Vezetői szerződés"
       ],
       [
        "versenytilalmi_titok",
        "Versenytilalmi, titoktartási megállapodás"
       ],
       [
        "munkaugyi_szabalyzat",
        "Munkaügyi szabályzatok"
       ],
       [
        "kollektiv_szerzodes",
        "Kollektív szerződés"
       ],
       [
        "kulfoldi_munkavallal",
        "Külföldi munkavállaló foglalkoztatása"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_munkaszerzodes_belso_szabaly_2",
      "label": "Hány munkavállalót érint?",
      "type": "one",
      "opts": [
       [
        "1_fo",
        "1 fő"
       ],
       [
        "210_fo",
        "2–10 fő"
       ],
       [
        "1150_fo",
        "11–50 fő"
       ],
       [
        "50_fo_felett",
        "50 fő felett"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "felmondas_munkaber_vegkieleg",
    "label": "Felmondás, munkabér, végkielégítés",
    "questions": [
     {
      "id": "lq_felmondas_munkaber_vegkieleg_1",
      "label": "Ön munkavállaló vagy munkáltató?",
      "type": "one",
      "opts": [
       [
        "munkavallalokent",
        "Munkavállalóként"
       ],
       [
        "munkaltatokent_cegve",
        "Munkáltatóként (cégvezető, HR, jogász)"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_felmondas_munkaber_vegkieleg_2",
      "label": "Miről szól az ügy?",
      "type": "multi",
      "opts": [
       [
        "jogszeru_volt_e_a_fe",
        "Jogszerű volt-e a felmondás vagy az azonnali elbocsátás"
       ],
       [
        "nem_kaptam_meg_vagy",
        "Nem kaptam meg (vagy nem fizettük ki), ami járt"
       ],
       [
        "kozos_megegyezest_ko",
        "Közös megegyezést kötnénk vagy támadnánk"
       ],
       [
        "versenytilalom",
        "Versenytilalom"
       ],
       [
        "letszamleepites",
        "Létszámleépítés"
       ],
       [
        "egyeb",
        "Egyéb"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_felmondas_munkaber_vegkieleg_3",
      "label": "Mennyi ideje tart (tartott) a munkaviszony?",
      "type": "one",
      "opts": [
       [
        "1_ev_alatt",
        "1 év alatt"
       ],
       [
        "13_ev",
        "1–3 év"
       ],
       [
        "310_ev",
        "3–10 év"
       ],
       [
        "10_ev_felett",
        "10 év felett"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_felmondas_munkaber_vegkieleg_4",
      "label": "Hol tart az ügy?",
      "type": "one",
      "opts": [
       [
        "meg_nem_kozoltek_sem",
        "Még nem közöltek semmit"
       ],
       [
        "a_felmondast_kozolte",
        "A felmondást közölték"
       ],
       [
        "egyeztetunk",
        "Egyeztetünk"
       ],
       [
        "munkaugyi_per_vagy_h",
        "Munkaügyi per vagy hatósági eljárás folyik"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "egyeb_munkahelyi_jogserelem",
    "label": "Egyéb munkahelyi jogsérelem (zaklatás, megkülönböztetés)",
    "questions": [
     {
      "id": "lq_egyeb_munkahelyi_jogserelem_1",
      "label": "Ön kinek a nevében keres ügyvédet?",
      "type": "one",
      "opts": [
       [
        "munkavallalokent",
        "Munkavállalóként"
       ],
       [
        "meg_a_kivalasztasi_f",
        "Még a kiválasztási folyamat során ért"
       ],
       [
        "munkaltatokent",
        "Munkáltatóként"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_egyeb_munkahelyi_jogserelem_2",
      "label": "Hol tart az ügy?",
      "type": "one",
      "opts": [
       [
        "meg_tart_a_helyzet",
        "Még tart a helyzet"
       ],
       [
        "belso_panaszt_tettem",
        "Belső panaszt tettem"
       ],
       [
        "hatosag_vagy_birosag",
        "Hatóság vagy bíróság előtt van"
       ]
      ],
      "required": true
     }
    ]
   }
  ]
 },
 {
  "key": "FAMILY_INHERITANCE",
  "label": "Család és öröklés",
  "desc": "Válás, gyermekek, végrendelet, hagyaték.",
  "subs": [
   {
    "key": "valas_vagyonmegosztas",
    "label": "Válás, vagyonmegosztás",
    "questions": [
     {
      "id": "lq_valas_vagyonmegosztas_1",
      "label": "Hol tart az ügy?",
      "type": "one",
      "opts": [
       [
        "meg_nem_adtuk_be",
        "Még nem adtuk be"
       ],
       [
        "beadtuk_folyik",
        "Beadtuk, folyik"
       ],
       [
        "kimondtak_de_a_vagyo",
        "Kimondták, de a vagyon rendezetlen"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_valas_vagyonmegosztas_2",
      "label": "Meg tudnak egyezni?",
      "type": "one",
      "opts": [
       [
        "szinte_mindenben",
        "Szinte mindenben"
       ],
       [
        "nehany_kerdesben_nem",
        "Néhány kérdésben nem"
       ],
       [
        "egyaltalan_nem",
        "Egyáltalán nem"
       ],
       [
        "meg_nem_tudni",
        "Még nem tudni"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_valas_vagyonmegosztas_3",
      "label": "Van kiskorú gyermek?",
      "type": "one",
      "opts": [
       [
        "igen",
        "Igen"
       ],
       [
        "nem",
        "Nem"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_valas_vagyonmegosztas_4",
      "label": "Kötöttek házassági szerződést (vagyonjogi)?",
      "type": "one",
      "opts": [
       [
        "igen",
        "Igen"
       ],
       [
        "nem",
        "Nem"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_valas_vagyonmegosztas_5",
      "label": "Mi a legnagyobb közös vagyonelem?",
      "type": "one",
      "opts": [
       [
        "lakas_haz",
        "Lakás, ház"
       ],
       [
        "ceg_uzletresz",
        "Cég, üzletrész"
       ],
       [
        "penz_befektetes",
        "Pénz, befektetés"
       ],
       [
        "egyeb",
        "Egyéb"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_valas_vagyonmegosztas_6",
      "label": "Van közös hitel?",
      "type": "one",
      "opts": [
       [
        "igen",
        "Igen"
       ],
       [
        "nem",
        "Nem"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_valas_vagyonmegosztas_7",
      "label": "Mekkora a közös vagyon nagyjából?",
      "type": "one",
      "opts": [
       [
        "20_millio_ft_alatt",
        "20 millió Ft alatt"
       ],
       [
        "20100_millio_ft",
        "20–100 millió Ft"
       ],
       [
        "100500_millio_ft",
        "100–500 millió Ft"
       ],
       [
        "500_millio_ft_felett",
        "500 millió Ft felett"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "gyermekelhelyezes_kapcsolatt",
    "label": "Gyermekelhelyezés, kapcsolattartás, tartásdíj",
    "questions": [
     {
      "id": "lq_gyermekelhelyezes_kapcsolatt_1",
      "label": "Miről kell dönteni?",
      "type": "multi",
      "opts": [
       [
        "hol_eljen_a_gyermek",
        "Hol éljen a gyermek"
       ],
       [
        "mikor_es_hogyan_tala",
        "Mikor és hogyan találkozik a másik szülővel"
       ],
       [
        "mennyi_tartasdij_jar",
        "Mennyi tartásdíj jár (új vagy változtatás)"
       ],
       [
        "kulfoldre_koltozes_a",
        "Külföldre költözés a gyermekkel"
       ],
       [
        "egyeb",
        "Egyéb"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_gyermekelhelyezes_kapcsolatt_2",
      "label": "Hány gyermeket érint?",
      "type": "one",
      "opts": [
       [
        "1",
        "1"
       ],
       [
        "2",
        "2"
       ],
       [
        "3_vagy_tobb",
        "3 vagy több"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_gyermekelhelyezes_kapcsolatt_3",
      "label": "Döntött már erről bíróság vagy gyámhivatal?",
      "type": "one",
      "opts": [
       [
        "nem",
        "Nem"
       ],
       [
        "eljaras_folyik",
        "Eljárás folyik"
       ],
       [
        "igen_de_valtoztatni",
        "Igen, de változtatni kellene"
       ],
       [
        "igen_de_a_masik_szul",
        "Igen, de a másik szülő nem tartja be"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "kapcsolati_eroszak_tavoltart",
    "label": "Kapcsolati erőszak, távoltartás",
    "questions": [
     {
      "id": "lq_kapcsolati_eroszak_tavoltart_1",
      "label": "Miben kér segítséget?",
      "type": "multi",
      "opts": [
       [
        "tavoltartas",
        "Távoltartás"
       ],
       [
        "feljelentes_sertetti",
        "Feljelentés, sértetti képviselet"
       ],
       [
        "gyamhatosagi_ugy",
        "Gyámhatósági ügy"
       ],
       [
        "valassal_vagy_gyerme",
        "Válással vagy gyermekelhelyezéssel együtt"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_kapcsolati_eroszak_tavoltart_2",
      "label": "Mi történt eddig?",
      "type": "one",
      "opts": [
       [
        "meg_semmi_hivatalos",
        "Még semmi hivatalos"
       ],
       [
        "kijott_a_rendorseg",
        "Kijött a rendőrség"
       ],
       [
        "elrendeltek_hogy_tav",
        "Elrendelték, hogy távol kell maradnia"
       ],
       [
        "feljelentes_vagy_elj",
        "Feljelentés vagy eljárás van folyamatban"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "vegrendelet_oroklesi_szerzod",
    "label": "Végrendelet, öröklési szerződés",
    "questions": [
     {
      "id": "lq_vegrendelet_oroklesi_szerzod_1",
      "label": "Mit szeretne?",
      "type": "one",
      "opts": [
       [
        "vegrendeletet_irnek",
        "Végrendeletet írnék"
       ],
       [
        "a_regit_megvaltoztat",
        "A régit megváltoztatnám"
       ],
       [
        "szerzodessel_rendezn",
        "Szerződéssel rendezném (öröklési, tartási vagy életjáradéki)"
       ],
       [
        "a_vagyont_meg_eletem",
        "A vagyont még életemben átadnám"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_vegrendelet_oroklesi_szerzod_2",
      "label": "Milyen vagyont érint?",
      "type": "multi",
      "opts": [
       [
        "ingatlan",
        "Ingatlan"
       ],
       [
        "ceg_vagy_uzletresz",
        "Cég vagy üzletrész"
       ],
       [
        "penz_befektetes",
        "Pénz, befektetés"
       ],
       [
        "kulfoldi_vagyon",
        "Külföldi vagyon"
       ],
       [
        "egyeb",
        "Egyéb"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_vegrendelet_oroklesi_szerzod_3",
      "label": "Mekkora a vagyon nagyjából?",
      "type": "one",
      "opts": [
       [
        "20_millio_ft_alatt",
        "20 millió Ft alatt"
       ],
       [
        "20100_millio_ft",
        "20–100 millió Ft"
       ],
       [
        "100500_millio_ft",
        "100–500 millió Ft"
       ],
       [
        "500_millio_ft_felett",
        "500 millió Ft felett"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": false
     }
    ]
   },
   {
    "key": "hagyateki_oroklesi_vita",
    "label": "Hagyatéki, öröklési vita",
    "questions": [
     {
      "id": "lq_hagyateki_oroklesi_vita_1",
      "label": "Mi az Ön helyzete?",
      "type": "one",
      "opts": [
       [
        "orokos",
        "Örökös"
       ],
       [
        "ozvegy",
        "Özvegy"
       ],
       [
        "kotelesreszre_jogosu",
        "Kötelesrészre jogosult"
       ],
       [
        "hitelezo",
        "Hitelező"
       ],
       [
        "mas_helyett_intezem",
        "Más helyett intézem (családtag, meghatalmazás alapján)"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_hagyateki_oroklesi_vita_2",
      "label": "Mit szeretne?",
      "type": "one",
      "opts": [
       [
        "megosztani_a_hagyate",
        "Megosztani a hagyatékot"
       ],
       [
        "megtamadni_a_vegrend",
        "Megtámadni a végrendeletet"
       ],
       [
        "kotelesreszt_kovetel",
        "Kötelesrészt követelni"
       ],
       [
        "engem_tamadnak",
        "Engem támadnak"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_hagyateki_oroklesi_vita_3",
      "label": "Hol tart az eljárás?",
      "type": "one",
      "opts": [
       [
        "meg_nem_indult",
        "Még nem indult"
       ],
       [
        "kozjegyzo_elott_foly",
        "Közjegyző előtt folyik"
       ],
       [
        "a_kozjegyzo_mar_dont",
        "A közjegyző már döntött (átadó végzés)"
       ],
       [
        "birosag_elott_van",
        "Bíróság előtt van"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_hagyateki_oroklesi_vita_4",
      "label": "Van vita az örökösök között?",
      "type": "one",
      "opts": [
       [
        "nincs",
        "Nincs"
       ],
       [
        "van",
        "Van"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_hagyateki_oroklesi_vita_5",
      "label": "Mekkora a hagyaték nagyjából?",
      "type": "one",
      "opts": [
       [
        "20_millio_ft_alatt",
        "20 millió Ft alatt"
       ],
       [
        "20100_millio_ft",
        "20–100 millió Ft"
       ],
       [
        "100500_millio_ft",
        "100–500 millió Ft"
       ],
       [
        "500_millio_ft_felett",
        "500 millió Ft felett"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": true
     }
    ]
   }
  ]
 },
 {
  "key": "CRIMINAL",
  "label": "Büntetőjog",
  "desc": "Védelem és sértetti képviselet büntetőügyekben.",
  "subs": [
   {
    "key": "gazdasagi_ado_es_koltsegvete",
    "label": "Gazdasági, adó- és költségvetési bűncselekmény",
    "questions": [
     {
      "id": "lq_crim_1",
      "label": "Mi az Ön szerepe?",
      "type": "one",
      "opts": [
       [
        "gyanusitott_vadlott",
        "Gyanúsított, vádlott"
       ],
       [
        "sertett_karosult",
        "Sértett, károsult"
       ],
       [
        "mas_helyett_intezem",
        "Más helyett intézem (családtag, meghatalmazás alapján)"
       ],
       [
        "ceg_kepviseloje_a_ce",
        "Cég képviselője (a cég érintett)"
       ],
       [
        "tanu",
        "Tanú"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_crim_2",
      "label": "Fogva tartják most az érintettet?",
      "type": "one",
      "opts": [
       [
        "nem",
        "Nem"
       ],
       [
        "igen_orizetben_vagy",
        "Igen, őrizetben vagy letartóztatásban"
       ],
       [
        "bunugyi_felugyelet_a",
        "Bűnügyi felügyelet alatt áll"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_crim_3",
      "label": "Hol tart az ügy?",
      "type": "one",
      "opts": [
       [
        "meg_nincs_eljaras_pl",
        "Még nincs eljárás (pl. feljelentés előtt)"
       ],
       [
        "nyomozas",
        "Nyomozás"
       ],
       [
        "vademeles_ugyeszseg",
        "Vádemelés, ügyészség"
       ],
       [
        "birosagi_szakasz",
        "Bírósági szakasz"
       ],
       [
        "fellebbezes_jogorvos",
        "Fellebbezés, jogorvoslat"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_crim_4",
      "label": "Milyen súlyú az ügy?",
      "type": "one",
      "opts": [
       [
        "szabalysertes",
        "Szabálysértés"
       ],
       [
        "vetseg",
        "Vétség"
       ],
       [
        "buntett",
        "Bűntett"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": false
     }
    ]
   },
   {
    "key": "vagyon_elleni_buncselekmeny",
    "label": "Vagyon elleni bűncselekmény (pl. csalás, sikkasztás, lopás)",
    "questions": [
     {
      "id": "lq_crim_1",
      "label": "Mi az Ön szerepe?",
      "type": "one",
      "opts": [
       [
        "gyanusitott_vadlott",
        "Gyanúsított, vádlott"
       ],
       [
        "sertett_karosult",
        "Sértett, károsult"
       ],
       [
        "mas_helyett_intezem",
        "Más helyett intézem (családtag, meghatalmazás alapján)"
       ],
       [
        "ceg_kepviseloje_a_ce",
        "Cég képviselője (a cég érintett)"
       ],
       [
        "tanu",
        "Tanú"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_crim_2",
      "label": "Fogva tartják most az érintettet?",
      "type": "one",
      "opts": [
       [
        "nem",
        "Nem"
       ],
       [
        "igen_orizetben_vagy",
        "Igen, őrizetben vagy letartóztatásban"
       ],
       [
        "bunugyi_felugyelet_a",
        "Bűnügyi felügyelet alatt áll"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_crim_3",
      "label": "Hol tart az ügy?",
      "type": "one",
      "opts": [
       [
        "meg_nincs_eljaras_pl",
        "Még nincs eljárás (pl. feljelentés előtt)"
       ],
       [
        "nyomozas",
        "Nyomozás"
       ],
       [
        "vademeles_ugyeszseg",
        "Vádemelés, ügyészség"
       ],
       [
        "birosagi_szakasz",
        "Bírósági szakasz"
       ],
       [
        "fellebbezes_jogorvos",
        "Fellebbezés, jogorvoslat"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_crim_4",
      "label": "Milyen súlyú az ügy?",
      "type": "one",
      "opts": [
       [
        "szabalysertes",
        "Szabálysértés"
       ],
       [
        "vetseg",
        "Vétség"
       ],
       [
        "buntett",
        "Bűntett"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": false
     }
    ]
   },
   {
    "key": "szemely_elleni_buncselekmeny",
    "label": "Személy elleni bűncselekmény (pl. testi sértés, zaklatás)",
    "questions": [
     {
      "id": "lq_crim_1",
      "label": "Mi az Ön szerepe?",
      "type": "one",
      "opts": [
       [
        "gyanusitott_vadlott",
        "Gyanúsított, vádlott"
       ],
       [
        "sertett_karosult",
        "Sértett, károsult"
       ],
       [
        "mas_helyett_intezem",
        "Más helyett intézem (családtag, meghatalmazás alapján)"
       ],
       [
        "ceg_kepviseloje_a_ce",
        "Cég képviselője (a cég érintett)"
       ],
       [
        "tanu",
        "Tanú"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_crim_2",
      "label": "Fogva tartják most az érintettet?",
      "type": "one",
      "opts": [
       [
        "nem",
        "Nem"
       ],
       [
        "igen_orizetben_vagy",
        "Igen, őrizetben vagy letartóztatásban"
       ],
       [
        "bunugyi_felugyelet_a",
        "Bűnügyi felügyelet alatt áll"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_crim_3",
      "label": "Hol tart az ügy?",
      "type": "one",
      "opts": [
       [
        "meg_nincs_eljaras_pl",
        "Még nincs eljárás (pl. feljelentés előtt)"
       ],
       [
        "nyomozas",
        "Nyomozás"
       ],
       [
        "vademeles_ugyeszseg",
        "Vádemelés, ügyészség"
       ],
       [
        "birosagi_szakasz",
        "Bírósági szakasz"
       ],
       [
        "fellebbezes_jogorvos",
        "Fellebbezés, jogorvoslat"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_crim_4",
      "label": "Milyen súlyú az ügy?",
      "type": "one",
      "opts": [
       [
        "szabalysertes",
        "Szabálysértés"
       ],
       [
        "vetseg",
        "Vétség"
       ],
       [
        "buntett",
        "Bűntett"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": false
     }
    ]
   },
   {
    "key": "kozlekedesi_buncselekmeny_it",
    "label": "Közlekedési bűncselekmény, ittas vezetés",
    "questions": [
     {
      "id": "lq_crim_1",
      "label": "Mi az Ön szerepe?",
      "type": "one",
      "opts": [
       [
        "gyanusitott_vadlott",
        "Gyanúsított, vádlott"
       ],
       [
        "sertett_karosult",
        "Sértett, károsult"
       ],
       [
        "mas_helyett_intezem",
        "Más helyett intézem (családtag, meghatalmazás alapján)"
       ],
       [
        "ceg_kepviseloje_a_ce",
        "Cég képviselője (a cég érintett)"
       ],
       [
        "tanu",
        "Tanú"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_crim_2",
      "label": "Fogva tartják most az érintettet?",
      "type": "one",
      "opts": [
       [
        "nem",
        "Nem"
       ],
       [
        "igen_orizetben_vagy",
        "Igen, őrizetben vagy letartóztatásban"
       ],
       [
        "bunugyi_felugyelet_a",
        "Bűnügyi felügyelet alatt áll"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_crim_3",
      "label": "Hol tart az ügy?",
      "type": "one",
      "opts": [
       [
        "meg_nincs_eljaras_pl",
        "Még nincs eljárás (pl. feljelentés előtt)"
       ],
       [
        "nyomozas",
        "Nyomozás"
       ],
       [
        "vademeles_ugyeszseg",
        "Vádemelés, ügyészség"
       ],
       [
        "birosagi_szakasz",
        "Bírósági szakasz"
       ],
       [
        "fellebbezes_jogorvos",
        "Fellebbezés, jogorvoslat"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_crim_4",
      "label": "Milyen súlyú az ügy?",
      "type": "one",
      "opts": [
       [
        "szabalysertes",
        "Szabálysértés"
       ],
       [
        "vetseg",
        "Vétség"
       ],
       [
        "buntett",
        "Bűntett"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": false
     }
    ]
   },
   {
    "key": "kabitoszerrel_kapcsolatos_ug",
    "label": "Kábítószerrel kapcsolatos ügy",
    "questions": [
     {
      "id": "lq_crim_1",
      "label": "Mi az Ön szerepe?",
      "type": "one",
      "opts": [
       [
        "gyanusitott_vadlott",
        "Gyanúsított, vádlott"
       ],
       [
        "sertett_karosult",
        "Sértett, károsult"
       ],
       [
        "mas_helyett_intezem",
        "Más helyett intézem (családtag, meghatalmazás alapján)"
       ],
       [
        "ceg_kepviseloje_a_ce",
        "Cég képviselője (a cég érintett)"
       ],
       [
        "tanu",
        "Tanú"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_crim_2",
      "label": "Fogva tartják most az érintettet?",
      "type": "one",
      "opts": [
       [
        "nem",
        "Nem"
       ],
       [
        "igen_orizetben_vagy",
        "Igen, őrizetben vagy letartóztatásban"
       ],
       [
        "bunugyi_felugyelet_a",
        "Bűnügyi felügyelet alatt áll"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_crim_3",
      "label": "Hol tart az ügy?",
      "type": "one",
      "opts": [
       [
        "meg_nincs_eljaras_pl",
        "Még nincs eljárás (pl. feljelentés előtt)"
       ],
       [
        "nyomozas",
        "Nyomozás"
       ],
       [
        "vademeles_ugyeszseg",
        "Vádemelés, ügyészség"
       ],
       [
        "birosagi_szakasz",
        "Bírósági szakasz"
       ],
       [
        "fellebbezes_jogorvos",
        "Fellebbezés, jogorvoslat"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_crim_4",
      "label": "Milyen súlyú az ügy?",
      "type": "one",
      "opts": [
       [
        "szabalysertes",
        "Szabálysértés"
       ],
       [
        "vetseg",
        "Vétség"
       ],
       [
        "buntett",
        "Bűntett"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": false
     }
    ]
   },
   {
    "key": "szabalysertes",
    "label": "Szabálysértés",
    "questions": [
     {
      "id": "lq_crim_1",
      "label": "Mi az Ön szerepe?",
      "type": "one",
      "opts": [
       [
        "gyanusitott_vadlott",
        "Gyanúsított, vádlott"
       ],
       [
        "sertett_karosult",
        "Sértett, károsult"
       ],
       [
        "mas_helyett_intezem",
        "Más helyett intézem (családtag, meghatalmazás alapján)"
       ],
       [
        "ceg_kepviseloje_a_ce",
        "Cég képviselője (a cég érintett)"
       ],
       [
        "tanu",
        "Tanú"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_crim_2",
      "label": "Fogva tartják most az érintettet?",
      "type": "one",
      "opts": [
       [
        "nem",
        "Nem"
       ],
       [
        "igen_orizetben_vagy",
        "Igen, őrizetben vagy letartóztatásban"
       ],
       [
        "bunugyi_felugyelet_a",
        "Bűnügyi felügyelet alatt áll"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_crim_3",
      "label": "Hol tart az ügy?",
      "type": "one",
      "opts": [
       [
        "meg_nincs_eljaras_pl",
        "Még nincs eljárás (pl. feljelentés előtt)"
       ],
       [
        "nyomozas",
        "Nyomozás"
       ],
       [
        "vademeles_ugyeszseg",
        "Vádemelés, ügyészség"
       ],
       [
        "birosagi_szakasz",
        "Bírósági szakasz"
       ],
       [
        "fellebbezes_jogorvos",
        "Fellebbezés, jogorvoslat"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_crim_4",
      "label": "Milyen súlyú az ügy?",
      "type": "one",
      "opts": [
       [
        "szabalysertes",
        "Szabálysértés"
       ],
       [
        "vetseg",
        "Vétség"
       ],
       [
        "buntett",
        "Bűntett"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": false
     }
    ]
   }
  ]
 },
 {
  "key": "TAX_LITIGATION",
  "label": "Adóper és NAV-eljárás",
  "desc": "Ügyvédi képviselet adóügyben, adóperben.",
  "subs": [
   {
    "key": "nav_ellenorzes_adohatosagi_e",
    "label": "NAV-ellenőrzés, adóhatósági eljárás",
    "questions": [
     {
      "id": "lq_nav_ellenorzes_adohatosagi_e_1",
      "label": "Melyik adóról van szó?",
      "type": "multi",
      "opts": [
       [
        "szja_pl_ingatlan_kri",
        "SZJA (pl. ingatlan, kripto)"
       ],
       [
        "afa",
        "ÁFA"
       ],
       [
        "tarsasagi_ado_tao",
        "Társasági adó (TAO)"
       ],
       [
        "kiva",
        "KIVA"
       ],
       [
        "helyi_adok",
        "Helyi adók"
       ],
       [
        "illetekek",
        "Illetékek"
       ],
       [
        "jarulekok_szocialis",
        "Járulékok, szociális hozzájárulási adó"
       ],
       [
        "transzferar",
        "Transzferár"
       ],
       [
        "egyeb",
        "Egyéb"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_nav_ellenorzes_adohatosagi_e_2",
      "label": "Hol tart az eljárás?",
      "type": "one",
      "opts": [
       [
        "ellenorzes_folyik",
        "Ellenőrzés folyik"
       ],
       [
        "jegyzokonyvre_kell_e",
        "Jegyzőkönyvre kell észrevételt tenni"
       ],
       [
        "megkaptam_a_nav_hata",
        "Megkaptam a NAV határozatát"
       ],
       [
        "fellebbezes_vagy_ado",
        "Fellebbezés vagy adóper szakasza"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_nav_ellenorzes_adohatosagi_e_3",
      "label": "Mekkora összeg a tét (adó, bírság, pótlék)?",
      "type": "one",
      "opts": [
       [
        "1_millio_ft_alatt",
        "1 millió Ft alatt"
       ],
       [
        "110_millio_ft",
        "1–10 millió Ft"
       ],
       [
        "1050_millio_ft",
        "10–50 millió Ft"
       ],
       [
        "50200_millio_ft",
        "50–200 millió Ft"
       ],
       [
        "200_millio_ft_felett",
        "200 millió Ft felett"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_nav_ellenorzes_adohatosagi_e_4",
      "label": "Van közelgő határidő?",
      "type": "date",
      "opts": [],
      "required": true
     }
    ]
   },
   {
    "key": "adoper_kozigazgatasi_per",
    "label": "Adóper (közigazgatási per)",
    "questions": [
     {
      "id": "lq_adoper_kozigazgatasi_per_1",
      "label": "Mekkora összeg a tét?",
      "type": "one",
      "opts": [
       [
        "1_millio_ft_alatt",
        "1 millió Ft alatt"
       ],
       [
        "110_millio_ft",
        "1–10 millió Ft"
       ],
       [
        "1050_millio_ft",
        "10–50 millió Ft"
       ],
       [
        "50200_millio_ft",
        "50–200 millió Ft"
       ],
       [
        "200_millio_ft_felett",
        "200 millió Ft felett"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_adoper_kozigazgatasi_per_2",
      "label": "Mikor kapta a jogerős határozatot?",
      "type": "date",
      "opts": [],
      "required": true
     }
    ]
   },
   {
    "key": "adocsalas_gyanuja_buntetoelj",
    "label": "Adócsalás gyanúja (büntetőeljárás)",
    "questions": [
     {
      "id": "lq_crim_1",
      "label": "Mi az Ön szerepe?",
      "type": "one",
      "opts": [
       [
        "gyanusitott_vadlott",
        "Gyanúsított, vádlott"
       ],
       [
        "sertett_karosult",
        "Sértett, károsult"
       ],
       [
        "mas_helyett_intezem",
        "Más helyett intézem (családtag, meghatalmazás alapján)"
       ],
       [
        "ceg_kepviseloje_a_ce",
        "Cég képviselője (a cég érintett)"
       ],
       [
        "tanu",
        "Tanú"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_crim_2",
      "label": "Fogva tartják most az érintettet?",
      "type": "one",
      "opts": [
       [
        "nem",
        "Nem"
       ],
       [
        "igen_orizetben_vagy",
        "Igen, őrizetben vagy letartóztatásban"
       ],
       [
        "bunugyi_felugyelet_a",
        "Bűnügyi felügyelet alatt áll"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_crim_3",
      "label": "Hol tart az ügy?",
      "type": "one",
      "opts": [
       [
        "meg_nincs_eljaras_pl",
        "Még nincs eljárás (pl. feljelentés előtt)"
       ],
       [
        "nyomozas",
        "Nyomozás"
       ],
       [
        "vademeles_ugyeszseg",
        "Vádemelés, ügyészség"
       ],
       [
        "birosagi_szakasz",
        "Bírósági szakasz"
       ],
       [
        "fellebbezes_jogorvos",
        "Fellebbezés, jogorvoslat"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_crim_4",
      "label": "Milyen súlyú az ügy?",
      "type": "one",
      "opts": [
       [
        "szabalysertes",
        "Szabálysértés"
       ],
       [
        "vetseg",
        "Vétség"
       ],
       [
        "buntett",
        "Bűntett"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": false
     }
    ]
   }
  ]
 },
 {
  "key": "DATA_IT_IP",
  "label": "Adatvédelem, IT és szellemi tulajdon",
  "desc": "GDPR, szoftver, védjegy, szerzői jog.",
  "subs": [
   {
    "key": "adatvedelmi_megfeleles_gdpr",
    "label": "Adatvédelmi megfelelés (GDPR)",
    "questions": [
     {
      "id": "lq_adatvedelmi_megfeleles_gdpr_1",
      "label": "Mire van szükség?",
      "type": "multi",
      "opts": [
       [
        "adatvedelmi_tajekozt",
        "Adatvédelmi tájékoztató, szabályzat"
       ],
       [
        "adatkezelesi_szerzod",
        "Adatkezelési szerződések"
       ],
       [
        "atvilagitas_audit",
        "Átvilágítás (audit)"
       ],
       [
        "kamera_munkahelyi_me",
        "Kamera, munkahelyi megfigyelés"
       ],
       [
        "adatvedelmi_tisztvis",
        "Adatvédelmi tisztviselő (DPO) szolgáltatás"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_adatvedelmi_megfeleles_gdpr_2",
      "label": "Hány fős a szervezet?",
      "type": "one",
      "opts": [
       [
        "10_alatt",
        "10 alatt"
       ],
       [
        "1049",
        "10–49"
       ],
       [
        "50249",
        "50–249"
       ],
       [
        "250_felett",
        "250 felett"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "adatvedelmi_incidens_naih_el",
    "label": "Adatvédelmi incidens, NAIH-eljárás",
    "questions": [
     {
      "id": "lq_adatvedelmi_incidens_naih_el_1",
      "label": "Mi az Ön helyzete?",
      "type": "one",
      "opts": [
       [
        "adatkezelo_ceg_vagyo",
        "Adatkezelő cég vagyok"
       ],
       [
        "erintett_maganszemel",
        "Érintett magánszemély vagyok"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_adatvedelmi_incidens_naih_el_2",
      "label": "Hol tart az ügy?",
      "type": "one",
      "opts": [
       [
        "most_tortent_az_inci",
        "Most történt az incidens"
       ],
       [
        "panasz_vagy_kerelem",
        "Panasz vagy kérelem érkezett"
       ],
       [
        "naih_eljaras_folyik",
        "NAIH-eljárás folyik"
       ],
       [
        "birosag_elott_van",
        "Bíróság előtt van"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "szoftver_it_szerzodesek",
    "label": "Szoftver, IT-szerződések",
    "questions": [
     {
      "id": "lq_szoftver_it_szerzodesek_1",
      "label": "Milyen ügy?",
      "type": "multi",
      "opts": [
       [
        "szoftverfejlesztesi",
        "Szoftverfejlesztési szerződés"
       ],
       [
        "saas_felhoszolgaltat",
        "SaaS, felhőszolgáltatás"
       ],
       [
        "licencszerzodes",
        "Licencszerződés"
       ],
       [
        "it_vita_hibas_szoftv",
        "IT-vita (hibás szoftver, nem teljesítés)"
       ],
       [
        "mesterseges_intellig",
        "Mesterséges intelligencia használata"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "iparjogvedelem_es_szerzoi_jo",
    "label": "Iparjogvédelem és szerzői jog",
    "questions": [
     {
      "id": "lq_iparjogvedelem_es_szerzoi_jo_1",
      "label": "Milyen ügy?",
      "type": "one",
      "opts": [
       [
        "vedjegy_bejelentese",
        "Védjegy bejelentése"
       ],
       [
        "valaki_megserti_a_jo",
        "Valaki megsérti a jogomat"
       ],
       [
        "velem_szemben_allita",
        "Velem szemben állítanak jogsértést"
       ],
       [
        "licenc_vagy_jogatruh",
        "Licenc vagy jogátruházás"
       ],
       [
        "szabadalom_formaterv",
        "Szabadalom, formatervezési minta"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_iparjogvedelem_es_szerzoi_jo_2",
      "label": "Hol kell védelem?",
      "type": "one",
      "opts": [
       [
        "magyarorszag",
        "Magyarország"
       ],
       [
        "europai_unio",
        "Európai Unió"
       ],
       [
        "nemzetkozi",
        "Nemzetközi"
       ]
      ],
      "required": false
     }
    ]
   },
   {
    "key": "szemelyisegi_jogok_ragalom_k",
    "label": "Személyiségi jogok (rágalom, képmás, magánszféra)",
    "questions": [
     {
      "id": "lq_szemelyisegi_jogok_ragalom_k_1",
      "label": "Mi sérült?",
      "type": "one",
      "opts": [
       [
        "a_jo_hirnevem_valotl",
        "A jó hírnevem (valótlant állítanak)"
       ],
       [
        "a_kepem_videom_hango",
        "A képem, videóm, hangom"
       ],
       [
        "a_maganeletem",
        "A magánéletem"
       ],
       [
        "engem_vadolnak_ilyen",
        "Engem vádolnak ilyennel"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_szemelyisegi_jogok_ragalom_k_2",
      "label": "Hol jelent meg?",
      "type": "multi",
      "opts": [
       [
        "kozossegi_media",
        "Közösségi média"
       ],
       [
        "sajto",
        "Sajtó"
       ],
       [
        "munkahelyen",
        "Munkahelyen"
       ],
       [
        "mashol",
        "Máshol"
       ]
      ],
      "required": false
     },
     {
      "id": "lq_szemelyisegi_jogok_ragalom_k_3",
      "label": "Hol tart az ügy?",
      "type": "one",
      "opts": [
       [
        "meg_nem_leptem",
        "Még nem léptem"
       ],
       [
        "eltavolitast_helyrei",
        "Eltávolítást, helyreigazítást kértem"
       ],
       [
        "per_folyik",
        "Per folyik"
       ]
      ],
      "required": true
     }
    ]
   }
  ]
 },
 {
  "key": "PUBLIC_REG",
  "label": "Közbeszerzés és hatósági ügyek",
  "desc": "Közbeszerzés, engedélyek, hatósági eljárások, versenyjog.",
  "subs": [
   {
    "key": "kozbeszerzes",
    "label": "Közbeszerzés",
    "questions": [
     {
      "id": "lq_kozbeszerzes_1",
      "label": "Ön melyik oldalon áll?",
      "type": "one",
      "opts": [
       [
        "ajanlattevo_palyazo",
        "Ajánlattevő (pályázó cég)"
       ],
       [
        "ajanlatkero_kiiro",
        "Ajánlatkérő (kiíró)"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_kozbeszerzes_2",
      "label": "Miben kér segítséget?",
      "type": "multi",
      "opts": [
       [
        "ajanlat_osszeallitas",
        "Ajánlat összeállítása"
       ],
       [
        "eljaras_lebonyolitas",
        "Eljárás lebonyolítása"
       ],
       [
        "jogorvoslat_dontobiz",
        "Jogorvoslat (Döntőbizottság)"
       ],
       [
        "szerzodesmodositas",
        "Szerződésmódosítás"
       ],
       [
        "folyamatos_tanacsada",
        "Folyamatos tanácsadás"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_kozbeszerzes_3",
      "label": "Becsült érték",
      "type": "one",
      "opts": [
       [
        "nemzeti_ertekhatar_a",
        "Nemzeti értékhatár alatt"
       ],
       [
        "nemzeti_ertekhatar_f",
        "Nemzeti értékhatár felett"
       ],
       [
        "unios_ertekhatar_fel",
        "Uniós értékhatár felett"
       ],
       [
        "nem_tudom",
        "Nem tudom"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "engedelyek_hatosagi_eljaras",
    "label": "Engedélyek, hatósági eljárás, közigazgatási per",
    "questions": [
     {
      "id": "lq_engedelyek_hatosagi_eljaras_1",
      "label": "Milyen hatóság előtt?",
      "type": "one",
      "opts": [
       [
        "epitesugyi",
        "Építésügyi"
       ],
       [
        "kornyezetvedelmi",
        "Környezetvédelmi"
       ],
       [
        "fogyasztovedelmi",
        "Fogyasztóvédelmi"
       ],
       [
        "penzugyi_felugyelet",
        "Pénzügyi felügyelet (MNB)"
       ],
       [
        "egyeb_hatosag",
        "Egyéb hatóság"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_engedelyek_hatosagi_eljaras_2",
      "label": "Hol tart az ügy?",
      "type": "one",
      "opts": [
       [
        "kerelem_benyujtasa_e",
        "Kérelem benyújtása előtt"
       ],
       [
        "eljaras_folyik",
        "Eljárás folyik"
       ],
       [
        "hatarozat_szuletett",
        "Határozat született"
       ],
       [
        "kozigazgatasi_per",
        "Közigazgatási per"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "versenyjog_gvh",
    "label": "Versenyjog (GVH)",
    "questions": [
     {
      "id": "lq_versenyjog_gvh_1",
      "label": "Milyen ügy?",
      "type": "one",
      "opts": [
       [
        "fuzio_bejelentese",
        "Fúzió bejelentése"
       ],
       [
        "kartell_erofoleny",
        "Kartell, erőfölény"
       ],
       [
        "fogyasztok_megtevesz",
        "Fogyasztók megtévesztése (GVH)"
       ],
       [
        "egyeb",
        "Egyéb"
       ]
      ],
      "required": true
     }
    ]
   }
  ]
 },
 {
  "key": "BANKING",
  "label": "Bank- és finanszírozási jog",
  "desc": "Hitelek, biztosítékok, befektetések, pénzügyi szabályozás.",
  "subs": [
   {
    "key": "hitel_es_kolcsonszerzodes_bi",
    "label": "Hitel- és kölcsönszerződés, biztosítékok",
    "questions": [
     {
      "id": "lq_hitel_es_kolcsonszerzodes_bi_1",
      "label": "Ön melyik oldalon áll?",
      "type": "one",
      "opts": [
       [
        "hitelfelvevo",
        "Hitelfelvevő"
       ],
       [
        "hitelezo",
        "Hitelező"
       ],
       [
        "biztositekot_nyujto",
        "Biztosítékot nyújtó (kezes, zálogkötelezett)"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_hitel_es_kolcsonszerzodes_bi_2",
      "label": "Mire van szükség?",
      "type": "one",
      "opts": [
       [
        "szerzodes_atnezese_t",
        "Szerződés átnézése, tárgyalása"
       ],
       [
        "szerzodes_megirasa",
        "Szerződés megírása"
       ],
       [
        "vita_felmondas_atstr",
        "Vita, felmondás, átstrukturálás"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "penzugyi_szolgaltatas_engede",
    "label": "Pénzügyi szolgáltatás engedélye, szabályozás",
    "questions": [
     {
      "id": "lq_penzugyi_szolgaltatas_engede_1",
      "label": "Milyen tevékenység?",
      "type": "one",
      "opts": [
       [
        "penzugyi_vallalkozas",
        "Pénzügyi vállalkozás, hitelezés"
       ],
       [
        "fizetesi_szolgaltata",
        "Fizetési szolgáltatás, fintech"
       ],
       [
        "befektetesi_szolgalt",
        "Befektetési szolgáltatás"
       ],
       [
        "kriptoeszkoz_szolgal",
        "Kriptoeszköz-szolgáltatás"
       ],
       [
        "egyeb",
        "Egyéb"
       ]
      ],
      "required": true
     }
    ]
   }
  ]
 },
 {
  "key": "CONSUMER_INSURANCE",
  "label": "Fogyasztói és biztosítási ügyek",
  "desc": "Hibás termék, szolgáltatás, biztosítási viták.",
  "subs": [
   {
    "key": "hibas_termek_vagy_szolgaltat",
    "label": "Hibás termék vagy szolgáltatás",
    "questions": [
     {
      "id": "lq_hibas_termek_vagy_szolgaltat_1",
      "label": "Mi a probléma?",
      "type": "one",
      "opts": [
       [
        "a_kereskedo_nem_javi",
        "A kereskedő nem javítja, nem cseréli, és a pénzt sem adja vissza"
       ],
       [
        "rosszul_teljesitett",
        "Rosszul teljesített szolgáltatás"
       ],
       [
        "online_vasarlas_elal",
        "Online vásárlás, elállás"
       ],
       [
        "egyeb",
        "Egyéb"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_hibas_termek_vagy_szolgaltat_2",
      "label": "Hol tart az ügy?",
      "type": "one",
      "opts": [
       [
        "meg_nem_reklamaltam",
        "Még nem reklamáltam"
       ],
       [
        "reklamaltam_elutasit",
        "Reklamáltam, elutasították"
       ],
       [
        "bekelteto_testulet_v",
        "Békéltető testület vagy bíróság előtt"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "bankkal_szolgaltatoval_szemb",
    "label": "Bankkal, szolgáltatóval szembeni vita",
    "questions": [
     {
      "id": "lq_bankkal_szolgaltatoval_szemb_1",
      "label": "Kivel szemben?",
      "type": "one",
      "opts": [
       [
        "bank_hitelezo",
        "Bank, hitelező"
       ],
       [
        "kozmu_vagy_telefon_i",
        "Közmű vagy telefon-, internetszolgáltató"
       ],
       [
        "utazasi_iroda_legita",
        "Utazási iroda, légitársaság"
       ],
       [
        "koveteleskezelo_ceg",
        "Követeléskezelő cég"
       ],
       [
        "egyeb",
        "Egyéb"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_bankkal_szolgaltatoval_szemb_2",
      "label": "Hol tart az ügy?",
      "type": "one",
      "opts": [
       [
        "meg_nem_panaszoltam",
        "Még nem panaszoltam"
       ],
       [
        "panaszt_tettem_eluta",
        "Panaszt tettem, elutasították"
       ],
       [
        "penzugyi_bekelteto_t",
        "Pénzügyi Békéltető Testület vagy bíróság előtt"
       ]
      ],
      "required": true
     }
    ]
   },
   {
    "key": "biztositasi_vita",
    "label": "Biztosítási vita",
    "questions": [
     {
      "id": "lq_biztositasi_vita_1",
      "label": "Milyen biztosítás?",
      "type": "one",
      "opts": [
       [
        "otthon",
        "Otthon"
       ],
       [
        "auto",
        "Autó"
       ],
       [
        "szemely_elet_baleset",
        "Személy (élet, baleset, egészség)"
       ],
       [
        "ceg",
        "Cég"
       ],
       [
        "egyeb",
        "Egyéb"
       ]
      ],
      "required": true
     },
     {
      "id": "lq_biztositasi_vita_2",
      "label": "Mit tett a biztosító?",
      "type": "one",
      "opts": [
       [
        "nem_fizet",
        "Nem fizet"
       ],
       [
        "kevesebbet_fizetne",
        "Kevesebbet fizetne"
       ],
       [
        "nem_valaszol_huzza_a",
        "Nem válaszol, húzza az időt"
       ]
      ],
      "required": true
     }
    ]
   }
  ]
 },
 {
  "key": "OTHER",
  "label": "Egyéb jogi ügy",
  "desc": "Ha egyik terület sem illik.",
  "subs": []
 }
];
