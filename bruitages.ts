// Bruitages, musique de l'intro et motif du titre. L'espace de noms s'appelle Bruitages ; Son appartient
// au modèle commun.
//
// Chaque bruitage est une constante Bruitages.X = bruitage(hex`priorité onde étapes`), ce qui revient à
// Son.definir(priorité, onde, [hz0, hz1, ms, …]). Règles du petit haut-parleur : une onde et au plus quatre étapes par
// bruitage, chaque note entre 880 et 2794 Hz, priorités de 1 à 6. Le modèle commun ajoute une petite fin jusqu'au
// volume 0 et prépare le son pour chaque cran de volume.
//
// La priorité et l'onde sont dans les deux premiers octets du hex : un seul argument par appel prend moins de place
// dans le programme. Au premier niveau du fichier, seulement bruitage et Son.definir.
//
// On joue un bruitage avec Son.jouer(Bruitages.X), un impact avec Bruitages.jouerImpact(palier). Idée des sons : chaque
// bascule fait un clic (allumé : sol6 aigu, éteint : ré6 grave) ; le rayon descend (ré7 -> ré6) ; l'impact répond avec
// deux notes qui montent avec le palier du combo ; RATAGE est la dent de scie qui descend (NOYAU_PERDU, l'autre dent de
// scie qui descend, arrive seulement à la fin de la partie). La musique de l'intro est la table hex MUSIQUE, 11
// octets par note.

namespace Bruitages {
    // octet 0 = priorité, octet 1 = onde, puis les étapes [hz0, hz1, ms, …] en nombres de 16 bits (octet faible
    // d'abord), au plus 4 étapes. Au-dessus de chaque bruitage, la même chose en clair : priorité, onde, [étapes].
    function bruitage(b: Buffer): number {
        const etapes: number[] = []
        for (let o = 2; o < b.length; o += 2) etapes.push(b.getNumber(NumberFormat.UInt16LE, o))
        return Son.definir(b[0], b[1], etapes)
    }
    // 1 CARRE [1568,1568,25]
    export const BIT_ALLUME = bruitage(hex`010f200620061900`)
    // 1 CARRE [1175,1175,25]
    export const BIT_ETEINT = bruitage(hex`010f970497041900`)
    // 1 CARRE [1319,988,50]
    export const EFFACEMENT = bruitage(hex`010f2705dc033200`)
    // 1 CARRE [1046,1046,20,1568,1568,30]
    export const NIBBLE = bruitage(hex`010f160416041400200620061e00`)
    // 3 CARRE [2349,1175,30,1046,1046,40,1319,1319,50]
    export const IMPACT_1 = bruitage(hex`030f2d0997041e00160416042800270527053200`)
    // 3 CARRE [2349,1175,30,1319,1319,40,1568,1568,50]
    export const IMPACT_2 = bruitage(hex`030f2d0997041e00270527052800200620063200`)
    // 3 CARRE [2349,1175,30,1568,1568,40,2093,2093,50]
    export const IMPACT_3 = bruitage(hex`030f2d0997041e002006200628002d082d083200`)
    // 3 CARRE [2349,1175,30,2093,2093,40,2637,2637,50]
    export const IMPACT_4 = bruitage(hex`030f2d0997041e002d082d0828004d0a4d0a3200`)
    // 3 CARRE [2349,1175,30,2637,2637,40,2794,2794,50]
    export const IMPACT_5 = bruitage(hex`030f2d0997041e004d0a4d0a2800ea0aea0a3200`)
    // 3 CARRE [2349,1175,30,2093,2093,40,2637,2637,40,2093,2093,40]
    export const BONUS = bruitage(hex`030f2d0997041e002d082d0828004d0a4d0a28002d082d082800`)
    // 4 CARRE [1046,1046,50,1319,1319,50,1568,1568,50,2093,2093,80]
    export const COMBO_PLUS = bruitage(hex`040f1604160432002705270532002006200632002d082d085000`)
    // 4 DENT_DE_SCIE [1175,880,150]
    export const RATAGE = bruitage(hex`0402970470039600`)
    // 2 CARRE [988,988,30,1046,1046,30,988,988,30]
    export const REFUS = bruitage(hex`020fdc03dc031e00160416041e00dc03dc031e00`)
    // 2 CARRE [2093,2093,30]
    export const ALERTE = bruitage(hex`020f2d082d081e00`)
    // 5 BRUIT [1046,880,200,880,880,100]
    export const FUITE = bruitage(hex`051216047003c800700370036400`)
    // 6 DENT_DE_SCIE [1319,880,400,880,880,200]
    export const NOYAU_PERDU = bruitage(hex`060227057003900170037003c800`)
    // 3 CARRE [1568,1976,60,1976,1568,60]
    export const COUPE = bruitage(hex`030f2006b8073c00b80720063c00`)
    // 5 BRUIT [2093,1046,250,1046,1046,100]
    export const IEM = bruitage(hex`05122d081604fa00160416046400`)
    // 4 SINUS [1568,1046,300]
    export const RALENTI = bruitage(hex`0403200616042c01`)
    // 4 CARRE [1319,1319,40,1760,1760,40,1319,1319,40]
    export const AUTOBIT = bruitage(hex`040f270527052800e006e0062800270527052800`)
    // 2 CARRE [1319,988,60]
    export const FIN_ATOUT = bruitage(hex`020f2705dc033c00`)
    // 5 CARRE [1319,1319,60,1568,1568,60,2093,2093,120]
    export const NICKEL = bruitage(hex`050f270527053c00200620063c002d082d087800`)
    // 5 SINUS [1568,1568,60,1976,1976,60,2637,2637,60,2637,2637,120]
    export const PARFAIT = bruitage(hex`0503200620063c00b807b8073c004d0a4d0a3c004d0a4d0a7800`)
    // 3 CARRE [1046,1046,60]
    export const COMPTE_A_REBOURS = bruitage(hex`030f160416043c00`)
    // 5 DENT_DE_SCIE [880,880,200,988,988,200,1046,1046,300]
    export const PAREFEU_ARRIVE = bruitage(hex`050270037003c800dc03dc03c800160416042c01`)
    // 4 CARRE [1976,1976,40,2637,2637,60]
    export const BRIQUE = bruitage(hex`040fb807b80728004d0a4d0a3c00`)
    // 5 DENT_DE_SCIE [1046,1319,150]
    export const DEUXIEME_COUCHE = bruitage(hex`0502160427059600`)
    // 6 SINUS [1046,1046,80,1319,1319,80,1568,1568,80,2093,2637,300]
    export const PAREFEU_TOMBE = bruitage(hex`06031604160450002705270550002006200650002d084d0a2c01`)
    // 6 CARRE [1568,1568,90,1976,1976,90,2349,2349,90,2637,2637,180]
    export const SECTEUR_SAUVE = bruitage(hex`060f200620065a00b807b8075a002d092d095a004d0a4d0ab400`)
    // 4 SINUS [2093,2093,60,2637,2637,120]
    export const ASTUCE = bruitage(hex`04032d082d083c004d0a4d0a7800`)
    // 6 SINUS [1046,1046,120,1319,1319,120,1568,1568,120,2093,2093,400]
    export const SYSTEME_SAUVE = bruitage(hex`06031604160478002705270578002006200678002d082d089001`)

    // son de l'impact selon le palier du combo, 1 à 5 (avec le petit départ du rayon de 30 ms)
    export function jouerImpact(palier: number): void {
        Son.jouer(palier <= 1 ? IMPACT_1 : palier == 2 ? IMPACT_2
            : palier == 3 ? IMPACT_3 : palier == 4 ? IMPACT_4 : IMPACT_5)
    }

    // Musique de l'intro : 120 notes ; le temps est celui de l'intro, de 0 à 58 000 ms. Chaque note : temps (16 bits),
    // onde (8 bits), attaque (8 bits : 0 pincée, 1 liée), Hz (16 bits), durée en ms (16 bits), volume / 10 (8 bits), Hz
    // de la fin (16 bits).
    //
    // Début des données de la musique (fabriquées par un programme ; si tu les changes à la main, garde 11
    // octets par note)
    const MUSIQUE = hex`
        58020f00b807140032b807 94020f00b807140032b807 d0020f00b807140032b807 d0070f00b807140032b807 0c080f00b807140032b807 48080f00b807140032b807 100e0f00b807140032b807 4c0e0f00b807140032b807
        880e0f00b807140032b807 88130f00b807140032b807 c4130f00b807140032b807 00140f00b807140032b807 70170f01e0062c01502705 00190f01e0062c01502705 401f0301160490011e1604 34210301270590011e2705
        28230301160490011e1604 1c250301270590011e2705 10270301160490011e1604 04290301270590011e2705 f82a0301160490011e1604 ec2c0301270590011e2705 e02e0301160490011e1604 d4300301270590011e2705
        c8320f00e00696005ae006 c832120020065000462006 c2330f00270596005a2705 bc340f00e00696005ae006 b6350f00270596005a2705 b0360f00e00696005ae006 aa370f00270596005a2705 803e03012006dc05327003
        50460f0097042800329704 e0470f0097042800329704 70490f0097042800329704 004b0f0097042800329704 904c0f0097042800329704 204e0f0097042800329704 b04f0f0097042800329704 40510f0097042800329704
        0852120020067800642006 62520200e0069001467003 e457120020067800642006 3e580200e0069001467003 c05d0f009704c800329704 505f0f007003c800357003 e0600f009704c800399704 70620f007003c8003c7003
        00640f009704c8003f9704 90650f007003c800437003 20670f009704c800469704 b0680f007003c800497003 406a0f009704c8004d9704 d06b0f007003c800507003 1c700200e0062c013c1604 f8750200e0062c013c1604
        d084120070032c015a7003 d084020027059001507003 ac8a120070032c015a7003 ac8a020027059001507003 a08c0200e0062c013c1604 f88e0200e0062c013c1604 50910200e0062c013c1604 a8930200e0062c013c1604
        00960200e0062c013c1604 58980200e0062c013c1604 989e0301160490013c2006 1ca20f0016043c00501604 3ca50f0027053c00502705 5ca80f0020063c00502006 18ab03002d093c00509704 7cab0f00160428005a1604
        a4ab0f00270532005a2705 38ae03002d093c00469704 74ae0f00160428005a1604 9cae0f00270532005a2705 f4b003002d093c00469704 30b10f00270528005a2705 58b10f00200632005a2006 8ab10f00160432005a1604
        bcb10f00270532005a2705 eeb10f00200632005a2006 20b20f002d0850005a2d08 b0b303002d093c00469704 ecb30f00270528005a2705 14b40f00200632005a2006 6cb603002d093c00469704 a8b60f00270528005a2705
        d0b60f00200632005a2006 28b903002d093c00469704 64b90f00200628005a2006 8cb90f002d0832005a2d08 beb90f00160432005a1604 f0b90f00270532005a2705 22ba0f00200632005a2006 54ba0f002d0850005a2d08
        48bc0f001604a0005a1604 10bd0f002705a0005a2705 d8bd0f002006a0005a2006 a0be0f002d08a0005a2d08 68bf0f00b807a0005ab807 30c00f002006a0005a2006 f8c00f002705a0005a2705 c0c10f001604a0005a1604
        50c312002d08fa00501604 38c703011604f4013c1604 2cc903012705f401382705 2cc90f0020062800322006 20cb03012006f401332006 14cd03012d08f4012f2d08 14cd0f0020062800322006 08cf0301b807f4012bb807
        fcd003012006f401272006 fcd00f0020062800322006 f0d203012705f401222705 e4d403011604f4011e1604 e4d40f0020062800322006 ccd80f0020062800322006 50dc0300e00628001ee006 70df0300e00628001ee006
    `
    // fin des données de la musique
    const OCTETS_NOTE = 11

    // pour le modèle commun (musiqueIntro) : un Son.ajouterNote par note ; le modèle les trie et les joue
    export function ecrireMusiqueIntro(): void {
        const s = MUSIQUE
        for (let o = 0; o + OCTETS_NOTE <= s.length; o += OCTETS_NOTE)
            Son.ajouterNote(s.getNumber(NumberFormat.UInt16LE, o), s[o + 2], s[o + 3],
                s.getNumber(NumberFormat.UInt16LE, o + 4), s.getNumber(NumberFormat.UInt16LE, o + 6),
                10 * s[o + 8], s.getNumber(NumberFormat.UInt16LE, o + 9))
    }

    // motif du titre : do6 mi6 sol6 do7 - si6 sol6 mi6
    export const MOTIF_TITRE = [Son.C6, Son.E6, Son.G6, Son.C7, 0, Son.B6, Son.G6, Son.E6]
    export const TEMPS_TITRE_MS = 250
}
