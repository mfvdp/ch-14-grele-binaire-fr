// Les dessins du jeu : couleurs, palettes et tout ce que le jeu dessine lui-même. On y trouve les rôles des couleurs,
// sept palettes, la fonction appliquerApparence pour le modèle commun, et ce qui est dessiné avec des rectangles, des
// lignes et des cercles : paquets, briques du pare-feu, flammes, noyau, ligne du noyau, cases des bits, zone de statut,
// rayon, pluie de données, noyau en hexagone de l'intro, et le Calliope Hacker sur les cartes.
//
// À savoir : les seules images du jeu sont ici ; on ne les modifie jamais et on ne les copie jamais. preparer() ne crée
// rien. On change de palette seulement quand il le faut (48 octets chacune), jamais à chaque image. Chaque couleur est
// un des rôles ci-dessous. Le texte d'un nombre est créé une seule fois par valeur et gardé : dessiner ne crée donc pas
// de nouveau texte à chaque image.

namespace Dessins {
    // rôles des couleurs : le même numéro dans chaque palette
    export const NOIR = 0, BLANC = 1, ACCENT = 2, ACCENT_SOMBRE = 3, JAUNE = 4, CORPS_PAQUET = 5
    export const BORD_PAQUET = 6, DANGER = 7, PALE = 8, CADRE = 9, TERRAIN = 10, LIGNES = 11
    export const LUEUR_NOYAU = 12, BIT_ALLUME = 13, SPECIAL = 14, ENCRE = 15

    // sept palettes de 48 octets (16 couleurs RVB) ; PAL_S1 = ReglagesJeu.PALETTE = « palette » dans pxt.json
    export const PAL_S1 = hex`
        000000 ffffff 35e07a 148a46 f5e04b 0f2a1c 7df0a8 ff3b4a
        9aa3b5 4a5570 06160e 0d3321 9dffc8 b8ff5c 2a1440 06080f`
    export const PAL_S2 = hex`
        000000 ffffff ffb02e a56a0e fff06a 2a1c06 ffd27a ff3b4a
        9aa3b5 4a5570 170f03 332208 ffe3a0 ffcc33 3a1230 06080f`
    export const PAL_S3 = hex`
        000000 ffffff 35d6ff 0f6f8f ffe04b 06202e 8de8ff ff3b4a
        9aa3b5 4a5570 030f1a 0a2a40 c0f4ff 5ef0ff 2a1440 06080f`
    export const PAL_S4 = hex`
        000000 ffffff c56bff 6a2aa0 ffd84b 1c0a2e e0b0ff ff3b4a
        9aa3b5 4a5570 0c0416 24103a f0d8ff d98cff 0a2a2a 06080f`
    export const PAL_S5 = hex`
        000000 ffffff ff5a3c a0281a ffe04b 2a0a06 ffb09a ff3b4a
        9aa3b5 4a5570 150303 3a0c08 ffd0c0 ff8c5a 1a1a3a 06080f`
    export const PAL_INTRO = hex`
        000000 ffffff 35e07a 148a46 f5e04b 0f2a1c 7df0a8 ff3b4a
        9aa3b5 4a5570 020804 0d3321 9dffc8 b8ff5c 7a1020 06080f`
    export const PAL_ALARME = hex`
        000000 ffffff ff3b4a a0281a ffe04b 2a0a06 ff9a9a ff3b4a
        9aa3b5 4a5570 200408 4a0c10 ffc0c0 ff6a5a 7a1020 06080f`

    // Numéros des icônes pour icone(id). Les variantes pour les paquets sont à l'encre (15) sur le corps d'un atout ;
    // les variantes _JAUNE (4) servent sur la console (zone de statut, cadenas sur une case éteinte).
    export const ICONE_IEM = 0, ICONE_HORLOGE = 1, ICONE_CADENAS = 2, ICONE_CADENAS_JAUNE = 3
    export const ICONE_COCHE = 4, ICONE_GRAND_CADENAS = 5, ICONE_FLAMME = 6, ICONE_HORLOGE_JAUNE = 7

    // ---------------------------------------------------------------- images : flèches de 7 x 5 pixels < ^ v >
    const IMG_GAUCHE = img`
        . . 1 . . . .
        . 1 1 . . . .
        1 1 1 1 1 1 1
        . 1 1 . . . .
        . . 1 . . . .
    `
    const IMG_HAUT = img`
        . . . 1 . . .
        . . 1 1 1 . .
        . 1 1 1 1 1 .
        . . 1 1 1 . .
        . . 1 1 1 . .
    `
    const IMG_BAS = img`
        . . 1 1 1 . .
        . . 1 1 1 . .
        . 1 1 1 1 1 .
        . . 1 1 1 . .
        . . . 1 . . .
    `
    const IMG_DROITE = img`
        . . . . 1 . .
        . . . . 1 1 .
        1 1 1 1 1 1 1
        . . . . 1 1 .
        . . . . 1 . .
    `
    const IMG_GAUCHE_PALE = img`
        . . 8 . . . .
        . 8 8 . . . .
        8 8 8 8 8 8 8
        . 8 8 . . . .
        . . 8 . . . .
    `
    const IMG_HAUT_PALE = img`
        . . . 8 . . .
        . . 8 8 8 . .
        . 8 8 8 8 8 .
        . . 8 8 8 . .
        . . 8 8 8 . .
    `
    const IMG_BAS_PALE = img`
        . . 8 8 8 . .
        . . 8 8 8 . .
        . 8 8 8 8 8 .
        . . 8 8 8 . .
        . . . 8 . . .
    `
    const IMG_DROITE_PALE = img`
        . . . . 8 . .
        . . . . 8 8 .
        8 8 8 8 8 8 8
        . . . . 8 8 .
        . . . . 8 . .
    `
    // icônes de 5 x 5 pixels pour le corps d'un atout (encre) et pour la console (jaune)
    const IMG_IEM = img`
        f . f . f
        . f f f .
        f f f f f
        . f f f .
        f . f . f
    `
    const IMG_HORLOGE = img`
        . f f f .
        f . f . f
        f . f f f
        f . . . f
        . f f f .
    `
    const IMG_HORLOGE_JAUNE = img`
        . 4 4 4 .
        4 . 4 . 4
        4 . 4 4 4
        4 . . . 4
        . 4 4 4 .
    `
    const IMG_CADENAS = img`
        . f f f .
        . f . f .
        f f f f f
        f f . f f
        f f f f f
    `
    const IMG_CADENAS_JAUNE = img`
        . 4 4 4 .
        . 4 . 4 .
        4 4 4 4 4
        4 4 . 4 4
        4 4 4 4 4
    `
    // page des secteurs : coche 7 x 7 (accent), grand cadenas 5 x 7 (cadre) ; panneau : flamme du pare-feu 7 x 7
    // (danger et jaune)
    const IMG_COCHE = img`
        . . . . . . 2
        . . . . . 2 2
        . . . . 2 2 .
        2 . . 2 2 . .
        2 2 2 2 . . .
        . 2 2 . . . .
        . . 2 . . . .
    `
    const IMG_GRAND_CADENAS = img`
        . 9 9 9 .
        9 . . . 9
        9 . . . 9
        9 9 9 9 9
        9 9 . 9 9
        9 9 . 9 9
        9 9 9 9 9
    `
    const IMG_FLAMME = img`
        . . . 7 . . .
        . . 7 7 . . .
        . . 7 4 7 . .
        . 7 4 4 7 . 7
        7 7 4 4 4 7 7
        7 4 4 4 4 4 7
        . 7 7 7 7 7 .
    `

    export function fleche(k: number, pale: boolean): Image {
        if (pale) return k == 0 ? IMG_GAUCHE_PALE : k == 1 ? IMG_HAUT_PALE : k == 2 ? IMG_BAS_PALE : IMG_DROITE_PALE
        return k == 0 ? IMG_GAUCHE : k == 1 ? IMG_HAUT : k == 2 ? IMG_BAS : IMG_DROITE
    }
    export function icone(id: number): Image {
        switch (id) {
            case ICONE_IEM: return IMG_IEM
            case ICONE_HORLOGE: return IMG_HORLOGE
            case ICONE_CADENAS: return IMG_CADENAS
            case ICONE_CADENAS_JAUNE: return IMG_CADENAS_JAUNE
            case ICONE_COCHE: return IMG_COCHE
            case ICONE_GRAND_CADENAS: return IMG_GRAND_CADENAS
            case ICONE_HORLOGE_JAUNE: return IMG_HORLOGE_JAUNE
            default: return IMG_FLAMME
        }
    }

    // ---------------------------------------------------------------- textes (créés une seule fois par valeur)
    let textesNombres: string[] = []
    export function texteNombre(v: number): string {
        if (v < 0 || v > 255) return "" + v
        if (!textesNombres[v]) textesNombres[v] = "" + v
        return textesNombres[v]
    }
    let chiffresHex: string[] = []
    function chiffreHex(v: number): string {
        v &= 15
        if (!chiffresHex[v]) chiffresHex[v] = "0123456789ABCDEF".charAt(v)
        return chiffresHex[v]
    }

    // ---------------------------------------------------------------- palettes
    // Fonction demarrage du modèle commun : rien à créer (les images sont dans la mémoire du programme, les textes sont
    // créés quand on en a besoin, puis gardés)
    export function preparer(): void { }

    function changerPalette(b: Buffer): void { image.setPalette(Valeurs.ECHANGE_PALETTE ? b : PAL_S1) }

    // Secteur 1 à 5 (autre valeur : S1). Avec ECHANGE_PALETTE à false, toujours S1. Le modèle commun met ses propres
    // palettes (carte du studio et ses autres pages) : il faut donc remettre S1 ici, même dans ce cas.
    export function appliquerSecteur(secteur: number): void {
        changerPalette(secteur == 2 ? PAL_S2 : secteur == 3 ? PAL_S3
            : secteur == 4 ? PAL_S4 : secteur == 5 ? PAL_S5 : PAL_S1)
    }
    export function appliquerIntro(): void { changerPalette(PAL_INTRO) }
    export function appliquerAlarme(): void { changerPalette(PAL_ALARME) }
    export function appliquerStudio(): void { changerPalette(PAL_S1) }
    // scène 2 de l'intro : la chambre du Calliope Hacker utilise la palette fixe du studio du modèle commun ; avec
    // ECHANGE_PALETTE à false, S1 reste (la figure a de mauvaises couleurs, mais on la reconnaît encore)
    export function appliquerChambre(): void { changerPalette(Deroulement.PALETTE_STUDIO) }

    // Fonction apparence du modèle commun, appelée avec l'état m. Titre -> la palette de Progression.paletteTitre().
    // Jeu -> le secteur en cours (Jeu.vue().secteur ; en mode infini, le secteur 0 donne S5 ; sur la carte « SECTEUR
    // SAUVÉ » déjà le secteur suivant) ; pendant qu'une carte avec le Calliope Hacker couvre le terrain
    // (Jeu.estCarteVisible), la palette de la carte. Tutoriel et studio -> S1. Couleur du fond : TERRAIN. Le modèle
    // commun l'appelle avant debutPartie : Jeu.lancer met donc lui-même la palette de la nouvelle partie.
    export function appliquerApparence(m: number): void {
        if (m == Deroulement.Etat.Titre) appliquerSecteur(Progression.paletteTitre())
        else if (m == Deroulement.Etat.Jeu) {
            const g = Jeu.vue()     // la carte de secteur montre déjà le secteur suivant
            const s = g.phase == Phase.SecteurSauve ? g.secteur + 1 : g.secteur
            if (Jeu.estCarteVisible()) appliquerCarte(s > 0 ? s : Valeurs.SECTEURS)
            else appliquerSecteur(s > 0 ? s : Valeurs.SECTEURS)
        }
        else appliquerStudio()
        scene.setBackgroundColor(TERRAIN)
    }

    // ------------------------------------------------------------ le Calliope Hacker sur les cartes
    // La figure du modèle commun (Deroulement.HACKER, 64 x 40, palette du studio) ne tient pas dans une carte entre les
    // lignes de texte. Voici donc une version deux fois plus petite (32 x 20, dessinée à la main) : la figure en sweat
    // à capuche, de dos, au bureau, avec une lumière bleu clair sur le bord, l'écran avec du code, le Calliope mini, le
    // GameKit, la chaise et les baskets turquoise, le chat qui dort, le sac à dos et le caisson à roulettes.
    // HACKER_BRAS_LEVES lève les deux bras (carte de fin).
    //
    // Les numéros sont des rôles de la palette de la CARTE (appliquerCarte) : les rôles fixes BLANC (1), JAUNE (4),
    // DANGER (7, rouge), PALE (8, gris clair), CADRE (9, gris, aussi pour le bois sombre et l'ombre turquoise), ENCRE
    // (15, sweat et écran), plus trois places qu'aucune carte n'utilise autrement : CORPS_PAQUET (5) pour le bois
    // (bureau, main), BORD_PAQUET (6) pour le bleu clair (lumière du bord, code, carte du Calliope mini), SPECIAL (14)
    // pour le turquoise.
    //
    // Fond : un rectangle ACCENT_SOMBRE (la chambre dans la lumière du secteur), dessiné par dessinerHackerCarte. Pas
    // LIGNES : sur ce fond, le sweat noir (ENCRE) ressortait trop peu et on ne reconnaissait pas une personne.
    export const HACKER_L = 32, HACKER_H = 20
    const HACKER_ASSIS = img`
        . . . . . . . . f f f 6 . . . 9 9 9 9 9 9 9 9 9 9 9 9 . . . . .
        . . . . . . f f f f f 6 . . . f f f f f f f f f f f f . . . . .
        . . . . . f f f f f f f 6 . . f f 6 6 6 6 f f f f f f . . . . .
        . . . . . f f f f f f f 6 . . f f f 4 4 4 4 4 f f f f . . . . .
        . . . . . f f f f f f f 6 . . f f f e e e f f f f f f . 4 . 4 .
        . . . . . f f f f f f f 6 . . f f 7 7 7 7 f f f f f f 4 6 6 6 4
        . . . . f f f f f f f f f 6 . f f 6 6 6 6 6 6 f f f f 6 6 7 6 6
        . . e e e e f f f f f f f f 6 f f f f f f f f f f f f 4 6 6 6 4
        . . e e e e 9 f f f f f f f f 6 . . . . 9 9 . . . . . . 4 . 4 .
        . . 9 e e e 9 f f f f f f f f f 5 f 9 9 9 9 9 9 9 9 9 9 9 9 9 9
        . . 9 e e e 9 f f f f f f f 5 5 5 5 5 5 5 5 5 f f f f f f f 5 5
        . . 9 9 e e 9 f f f f f f f 5 5 5 5 5 5 5 5 5 f 1 f 8 f 7 7 5 5
        . . . 9 e 9 f f f f f f f f f 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9
        . . . e e e e e e e e f f f f f . . . . . . 9 . . . . 9 8 8 8 8
        . . . . . . . . f . f f f f f f 9 . . 9 e 9 . . . . . 9 9 9 9 9
        . f . f . . . . f . e e e f f f . . 9 e e e 9 . . . . 9 8 8 8 8
        . 1 1 1 1 . . . f . 1 1 1 f f f . . 9 e e e 9 . . . . 9 9 9 9 9
        1 1 f 1 1 1 . f f f f f f e e e e e . 9 e e 9 . . . . 9 8 8 8 8
        9 e e e e 9 . 9 . . . 9 . 1 1 1 1 1 . 9 9 9 . . . . . 9 9 9 9 9
        . 9 9 9 9 . . . . . . . . . . . . . . . . . . . . . . 9 8 8 8 8
    `
    const HACKER_BRAS_LEVES = img`
        . . 5 5 . . . . f f f 6 . 5 5 9 9 9 9 9 9 9 9 9 9 9 9 . . . . .
        . . f 6 . . f f f f f 6 . f 6 f f f f f f f f f f f f . . . . .
        . . . f 6 . f f f f f f 6 f 6 f f 6 6 6 6 f f f f f f . . . . .
        . . . . f f f f f f f f 6 f 6 f f f 4 4 4 4 4 f f f f . . . . .
        . . . . . f f f f f f f f 6 . f f f e e e f f f f f f . 4 . 4 .
        . . . . . f f f f f f f f 6 . f f 7 7 7 7 f f f f f f 4 6 6 6 4
        . . . . f f f f f f f f f 6 . f f 6 6 6 6 6 6 f f f f 6 6 7 6 6
        . . e e e e f f f f f f f f 6 . f f f f f f f f f f f 4 6 6 6 4
        . . e e e e 9 f f f f f f f 6 . . . . . 9 9 . . . . . . 4 . 4 .
        . . 9 e e e 9 f f f f f f f f 6 . . 9 9 9 9 9 9 9 9 9 9 9 9 9 9
        . . 9 e e e 9 f f f f f f f 5 5 5 5 5 5 5 5 5 f f f f f f f 5 5
        . . 9 9 e e 9 f f f f f f f 5 5 5 5 5 5 5 5 5 f 1 f 8 f 7 7 5 5
        . . . 9 e 9 f f f f f f f f f 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9
        . . . e e e e e e e e f f f f f . . . . . . 9 . . . . 9 8 8 8 8
        . . . . . . . . f . f f f f f f 9 . . 9 e 9 . . . . . 9 9 9 9 9
        . f . f . . . . f . e e e f f f . . 9 e e e 9 . . . . 9 8 8 8 8
        . 1 1 1 1 . . . f . 1 1 1 f f f . . 9 e e e 9 . . . . 9 9 9 9 9
        1 1 f 1 1 1 . f f f f f f e e e e e . 9 e e 9 . . . . 9 8 8 8 8
        9 e e e e 9 . 9 . . . 9 . 1 1 1 1 1 . 9 9 9 . . . . . 9 9 9 9 9
        . 9 9 9 9 . . . . . . . . . . . . . . . . . . . . . . 9 8 8 8 8
    `
    // les trois couleurs des places de la carte (palette du studio du modèle commun : bois, bleu clair, turquoise)
    const COULEURS_FIGURE = hex`c58a4c7fd4ff2ee6d6`
    let paletteCarte: Buffer = null

    // Palette de la carte = palette du secteur où CORPS_PAQUET 5, BORD_PAQUET 6 et SPECIAL 14 sont remplacés par les
    // couleurs de la figure. Seulement pendant qu'une carte couvre le terrain (secteur sauvé, système sauvé, noyau
    // perdu à partir de Valeurs.FIGURE_ALARME_MS) : il n'y a alors aucun paquet, et le panneau, la console, les anneaux
    // et les textes n'utilisent jamais ces trois rôles. Un seul tampon de 48 octets, rempli au changement, jamais à
    // chaque image. Avec ECHANGE_PALETTE à false, S1 reste : la figure a les couleurs de S1 (on la reconnaît, mais les
    // couleurs sont fausses).
    export function appliquerCarte(secteur: number): void {
        if (!paletteCarte) paletteCarte = control.createBuffer(48)
        const b = secteur == 2 ? PAL_S2 : secteur == 3 ? PAL_S3
            : secteur == 4 ? PAL_S4 : secteur == 5 ? PAL_S5 : PAL_S1
        for (let i = 0; i < 48; i++) paletteCarte[i] = b[i]
        for (let k = 0; k < 3; k++) {
            const position = 3 * (k == 0 ? CORPS_PAQUET : k == 1 ? BORD_PAQUET : SPECIAL)
            paletteCarte[position] = COULEURS_FIGURE[3 * k]; paletteCarte[position + 1] = COULEURS_FIGURE[3 * k + 1]
            paletteCarte[position + 2] = COULEURS_FIGURE[3 * k + 2]
        }
        changerPalette(paletteCarte)
    }

    // Le Calliope Hacker au bureau sur une carte, coin en haut à gauche (x, y), 32 x 20 avec le fond ACCENT_SOMBRE.
    // brasLeves : les bras en l'air (carte de fin). alarme : le code sur l'écran devient rouge (noyau perdu, sans
    // mouvement). tempsMs : le curseur de 2 pixels après la ligne de code turquoise change une fois par seconde
    // (Valeurs.HACKER_CURSEUR_MS, pas plus vite) ; jamais pendant l'alarme.
    export function dessinerHackerCarte(x: number, y: number,
        brasLeves: boolean, alarme: boolean, tempsMs: number): void {
        const s = screen
        s.fillRect(x, y, HACKER_L, HACKER_H, ACCENT_SOMBRE)
        s.drawTransparentImage(brasLeves ? HACKER_BRAS_LEVES : HACKER_ASSIS, x, y)
        if (alarme) {
            s.fillRect(x + 17, y + 2, 4, 1, DANGER); s.fillRect(x + 18, y + 3, 5, 1, DANGER)
            s.fillRect(x + 18, y + 4, 3, 1, DANGER)
            s.fillRect(x + 17, y + 6, 6, 1, DANGER)
        } else if (Math.idiv(tempsMs, Valeurs.HACKER_CURSEUR_MS) % 2 == 0) s.fillRect(x + 22, y + 4, 2, 1, BLANC)
    }

    // ---------------------------------------------------------------- paquets et briques du pare-feu
    // Texte d'un paquet ou d'une brique, centré sur cx (font8, 6 pixels par caractère, jamais plus de trois
    // caractères). Chiffres en blanc pour un paquet normal, une sonde, un paquet qui se coupe ou un paquet à 8 bits ;
    // la lettre hex en jaune ; miroir « ~7 » ; XOR « 7^5 » avec un « ^ » jaune ; double « 9|3 » (le nombre à toucher en
    // blanc, le deuxième et la barre en pâle ; après le premier impact, seulement le deuxième nombre, en blanc).
    function ecrireEtiquette(cx: number, y: number, type: number,
        valeur: number, valeur2: number, impacts: number): void {
        const s = screen, f = image.font8
        if (type == Paquet.Hex) { s.print(chiffreHex(valeur), cx - 3, y, JAUNE, f); return }
        if (type == Paquet.Miroir) {
            const a = texteNombre(valeur), x = cx - 3 * (a.length + 1)
            s.print("~", x, y, BLANC, f)
            s.print(a, x + 6, y, BLANC, f)
            return
        }
        if (type == Paquet.Xor || (type == Paquet.Double && impacts == 0)) {
            const a = texteNombre(valeur), b = texteNombre(valeur2),
                x = cx - 3 * (a.length + b.length + 1), xb = x + 6 * a.length
            const estXor = type == Paquet.Xor
            s.print(a, x, y, BLANC, f)
            s.print(estXor ? "^" : "|", xb, y, estXor ? JAUNE : PALE, f)
            s.print(b, xb + 6, y, estXor ? BLANC : PALE, f)
            return
        }
        const a = texteNombre(type == Paquet.Double ? valeur2 : valeur)
        s.print(a, cx - 3 * a.length, y, BLANC, f)
    }

    // Paquet de 22 x 12 à (x, y). alerte = dans la zone d'alerte et dans la phase allumée du clignotement (c'est
    // l'appelant qui fait clignoter, 250 ms) ; ralenti = l'Overclock est actif (bord jaune). Paquet qui se coupe : bord
    // jaune avec deux encoches par côté (une forme, pas seulement une couleur). Atouts : icône (encre) à (x + 2, y + 3)
    // et le nombre à l'encre à partir de x + 9 sur le corps BIT_ALLUME.
    export function dessinerPaquet(x: number, y: number, type: number, valeur: number, valeur2: number, impacts: number,
        alerte: boolean, ralenti: boolean): void {
        const s = screen
        const atout = type >= Paquet.Iem && type <= Paquet.Autobit
        const corps = type == Paquet.Miroir || type == Paquet.Xor
            ? SPECIAL : atout ? BIT_ALLUME : CORPS_PAQUET
        const coupe = type == Paquet.Coupe
        s.fillRect(x, y, Valeurs.PAQUET_L, Valeurs.PAQUET_H, corps)
        s.drawRect(x, y, Valeurs.PAQUET_L, Valeurs.PAQUET_H,
            alerte ? DANGER : ralenti || coupe ? JAUNE : BORD_PAQUET)
        if (coupe) {
            const r = x + Valeurs.PAQUET_L - 1, b = y + Valeurs.PAQUET_H - 1
            s.setPixel(x + 7, y, corps); s.setPixel(x + 14, y, corps)
            s.setPixel(x + 7, b, corps); s.setPixel(x + 14, b, corps)
            s.setPixel(x, y + 4, corps); s.setPixel(x, y + 7, corps)
            s.setPixel(r, y + 4, corps); s.setPixel(r, y + 7, corps)
        }
        if (atout) {
            s.drawTransparentImage(
                type == Paquet.Iem ? IMG_IEM : type == Paquet.Ralenti ? IMG_HORLOGE : IMG_CADENAS, x + 2, y + 3)
            s.print(texteNombre(valeur), x + 9, y + 2, ENCRE, image.font8)
            return
        }
        ecrireEtiquette(x + 11, y + 2, type, valeur, valeur2, impacts)
    }

    // Brique du pare-feu de 24 x 12 : corps ACCENT_SOMBRE, bord ACCENT ; la brique active clignote en jaune (clignote =
    // phase allumée). Le nombre suit la même règle que les paquets. Avec le type Paquet.Aucun, on dessine une
    // silhouette sans nombre (dans la sixième scène de l'intro).
    export function dessinerBrique(x: number, y: number, type: number, valeur: number, valeur2: number,
        active: boolean, clignote: boolean): void {
        screen.fillRect(x, y, Valeurs.BRIQUE_L, Valeurs.BRIQUE_H, ACCENT_SOMBRE)
        screen.drawRect(x, y, Valeurs.BRIQUE_L, Valeurs.BRIQUE_H, active && clignote ? JAUNE : ACCENT)
        if (type != Paquet.Aucun) ecrireEtiquette(x + 12, y + 2, type, valeur, valeur2, 0)
    }

    // Flammes au-dessus du mur : une ligne DANGER de 1 pixel à y, et une dent de 2 pixels vers le haut tous
    // les 6 pixels (avec Valeurs.ALLEGEMENT >= 2 : seulement la ligne)
    export function dessinerFlammes(x0: number, w: number, y: number): void {
        screen.fillRect(x0, y, w, 1, DANGER)
        if (Valeurs.ALLEGEMENT >= 2) return
        for (let x = x0 + 2; x < x0 + w; x += Valeurs.FLAMMES_PAS) {
            screen.fillRect(x, y - Valeurs.FLAMMES_DENT, 1, Valeurs.FLAMMES_DENT, DANGER)
        }
    }

    // ---------------------------------------------------------------- noyau, ligne du noyau, cases, statut
    // pulsation = de 0 à 1000 pour mille du cycle de 1000 ms ; le disque passe du rayon 2 au rayon 3 et revient
    // (onde en triangle)

    // Noyau : trois anneaux de rayon 10, 7 et 4 ; les anneaux extérieurs s'éteignent en premier (CADRE) ; danger = le
    // noyau est touché (anneaux rouges pendant 300 ms). Disque ACCENT, rouge quand il n'y a plus d'anneau.
    export function dessinerNoyau(cx: number, cy: number, anneaux: number, pulsation: number, danger: boolean): void {
        for (let k = 0; k < Valeurs.ANNEAUX_MAX; k++)
            screen.drawCircle(cx, cy, Valeurs.ANNEAUX_R[k],
                danger ? DANGER : k >= Valeurs.ANNEAUX_MAX - anneaux ? LUEUR_NOYAU : CADRE)
        screen.fillCircle(cx, cy, Anim.triangle(pulsation, 1000) >= 500 ? 3 : 2, anneaux > 0 ? ACCENT : DANGER)
    }

    // Ligne du noyau : 2 pixels ACCENT à y et y + 1. Pulsation : deux traits LUEUR_NOYAU de 8 pixels filent du port, au
    // milieu de l'écran, vers les bords pendant les 300 premières ms du cycle. Port bloqué : tirets
    // DANGER, 4 pixels pleins, 2 vides.
    export function dessinerLigneNoyau(y: number, bloque: boolean, pulsation: number): void {
        const s = screen
        if (bloque) {
            s.fillRect(0, y, 160, 2, ENCRE)
            for (let x = 0; x < 160; x += Valeurs.TIRET_BLOCAGE_PLEIN + Valeurs.TIRET_BLOCAGE_VIDE) {
                s.fillRect(x, y, Valeurs.TIRET_BLOCAGE_PLEIN, 2, DANGER)
            }
            return
        }
        s.fillRect(0, y, 160, 2, ACCENT)
        const course = Math.idiv(Valeurs.PULSATION_COURSE_MS * 1000, Valeurs.PULSATION_MS) // 300 pour mille
        if (pulsation >= course) return
        const d = Math.idiv(Valeurs.PORT_X * pulsation, course)
        s.fillRect(Valeurs.PORT_X + d, y, Valeurs.PULSATION_TRAIT, 2, LUEUR_NOYAU)
        s.fillRect(Valeurs.PORT_X - d - Valeurs.PULSATION_TRAIT, y, Valeurs.PULSATION_TRAIT, 2, LUEUR_NOYAU)
    }

    // Cases des bits. y est le haut de la console : 94, ou 86 dans le tutoriel, ou 60 dans la scène 5 de l'intro. Les
    // cases sont une ligne plus bas, les flèches 15 lignes plus bas.
    // - 4 bits : case k (k = 0 pour le bit 8) à x = 38 + 20 k, taille 16 x 12, chiffre à x + 5.
    // - 8 bits : x = 36 + 13 k (et 4 pixels de plus à partir de k = 4), taille 12 x 12, chiffre à x + 3. Le nibble du
    //   haut est jaune (allumé : corps jaune, chiffre à l'encre) ; une barre ACCENT au-dessus du nibble actif ; les
    //   flèches de l'autre nibble sont pâles.
    // - Autobit : un cadenas sur la case 8 (4 bits, à x + 10) ou à la place des chiffres du nibble du haut (8 bits :
    //   une case de 12 pixels n'a pas de place à côté du chiffre).
    // tremblement (+1 ou -1) déplace les cases, pas les flèches.
    export function dessinerCases(motif: number, huitBits: boolean, nibble: number, autobit: boolean,
        tremblement: number, y: number): void {
        const s = screen, n = huitBits ? 8 : 4, cy = y + 1
        const w = huitBits ? Valeurs.CASE8_L : Valeurs.CASE4_L
        for (let k = 0; k < n; k++) {
            const bit = n - 1 - k, allume = ((motif >> bit) & 1) != 0, moitieHaute = huitBits && k < 4
            const x = huitBits ? Valeurs.CASE8_X0 + Valeurs.CASE8_DX * k + (k >= 4 ? Valeurs.CASE8_ECART : 0)
                : Valeurs.CASE4_X0 + Valeurs.CASE4_DX * k
            const xs = x + tremblement
            s.fillRect(xs, cy, w, Valeurs.CASE_H, allume ? (moitieHaute ? JAUNE : BIT_ALLUME) : ENCRE)
            s.drawRect(xs, cy, w, Valeurs.CASE_H, allume ? BLANC : CADRE)
            const verrouille = autobit && (huitBits ? moitieHaute : k == 0)
            if (verrouille && huitBits) {
                s.drawTransparentImage(allume ? IMG_CADENAS : IMG_CADENAS_JAUNE, xs + 4, cy + 4)
            } else {
                s.print(texteNombre(1 << (bit & 3)),
                    xs + (huitBits ? Valeurs.CASE8_CHIFFRE_DX : Valeurs.CASE4_CHIFFRE_DX),
                    cy + Valeurs.CASE_CHIFFRE_DY, allume ? ENCRE : moitieHaute ? JAUNE : PALE, image.font8)
                if (verrouille) s.drawTransparentImage(allume ? IMG_CADENAS : IMG_CADENAS_JAUNE, xs + 10, cy + 1)
            }
            const pale = huitBits && (moitieHaute ? nibble == 0 : nibble == 1)
            s.drawTransparentImage(fleche(k & 3, pale),
                x + (huitBits ? Valeurs.FLECHE8_DX : Valeurs.FLECHE4_DX), y + 15)
        }
        if (huitBits) {
            s.fillRect(nibble == 1 ? Valeurs.CASE8_X0
                : Valeurs.CASE8_X0 + 4 * Valeurs.CASE8_DX + Valeurs.CASE8_ECART, y,
                3 * Valeurs.CASE8_DX + Valeurs.CASE8_L, 1, ACCENT)
        }
    }

    // Zone de statut (146, 96) à (157, 118) : horloge de l'Overclock (149, 97) et sa barre (146, 104, 12, 2) ; cadenas
    // de l'autobit (149, 110) et sa barre (146, 117, 12, 2). Les barres sont jaunes sur CADRE ; leur longueur est 12
    // fois le temps restant, divisé par le temps total.
    export function dessinerStatut(x: number, y: number, ralentiMs: number, autobitMs: number): void {
        if (ralentiMs > 0) dessinerBarreStatut(IMG_HORLOGE_JAUNE, x, y, ralentiMs, Valeurs.RALENTI_MS)
        if (autobitMs > 0) dessinerBarreStatut(IMG_CADENAS_JAUNE, x, y + 13, autobitMs, Valeurs.AUTOBIT_MS)
    }
    function dessinerBarreStatut(dessin: Image, x: number, y: number, ms: number, dureePleine: number): void {
        screen.drawTransparentImage(dessin, x + 3, y + 1)
        screen.fillRect(x, y + 8, 12, 2, CADRE)
        screen.fillRect(x, y + 8, Math.idiv(12 * Math.min(ms, dureePleine) + dureePleine - 1, dureePleine), 2, JAUNE)
    }

    // Rayon : du port (80, 91) au milieu du paquet. Une colonne droite de 2 pixels quand la cible est juste au-dessus
    // du port ; sinon une diagonale de 1 pixel BLANC avec 1 pixel LUEUR_NOYAU à côté. dessinerRayonDepuis : la même
    // chose depuis n'importe quel point (intro).
    export function dessinerRayon(x1: number, y1: number): void {
        dessinerRayonDepuis(Valeurs.PORT_X, Valeurs.PORT_Y, x1, y1)
    }
    export function dessinerRayonDepuis(x0: number, y0: number, x1: number, y1: number): void {
        if (x1 >= x0 - 1 && x1 <= x0) { screen.fillRect(x0 - 1, y1, 2, y0 - y1 + 1, BLANC); return }
        screen.drawLine(x0, y0, x1, y1, BLANC)
        screen.drawLine(x0 + 1, y0, x1 + 1, y1, LUEUR_NOYAU)
    }

    // ---------------------------------------------------------------- pluie de données et noyau en hexagone
    // Pluie de données : colonnes à x = 6 + k * (156 / colonnes) (12 colonnes : x = 6 + 13 k). Chaque colonne est une
    // queue de cinq caractères « 0 » ou « 1 » (font8) qui tombe de vitesse pixels par seconde ; couleur de la tête :
    // tete, du reste : queue. Le départ de chaque colonne vient de graine ; les caractères changent toutes les 300 ms ;
    // on dessine seulement entre y0 et y1 (caractères entiers). exclamation plus grand que 0 : une colonne sur
    // exclamation a un « ! » en tête (alarme de la scène 3 de l'intro).
    export function dessinerPluie(colonnes: number, vitesse: number,
        t: number, tete: number, queue: number, graine: number,
        y0: number = 0, y1: number = 120, exclamation: number = 0): void {
        const s = screen, dx = Math.idiv(156, colonnes), hauteur = y1 - y0 + 8 * Valeurs.PLUIE_QUEUE
        const ch = Math.idiv(t, Valeurs.PLUIE_CHIFFRE_MS)
        for (let i = 0; i < colonnes; i++) {
            const h = ((i + 1) * 97 + graine * 31) & 255       // nombre mélangé, différent pour chaque colonne
            const v = vitesse + Math.idiv(vitesse * (h & 7), 28) // jusqu'à +25 % de vitesse selon la colonne
            const yTete = y0 + (Math.idiv(t * v, 1000) + h * 3) % hauteur
            const x = Valeurs.TITRE_PLUIE_X0 + dx * i
            for (let k = 0; k < Valeurs.PLUIE_QUEUE; k++) {
                const y = yTete - 8 * k
                if (y < y0 || y > y1 - 8) continue
                const c = k == 0 && exclamation > 0 && i % exclamation == 0 ? "!"
                    : ((h + ch * 3 + k * 5 + (ch >> 1) * k) & 2) ? "1" : "0"
                s.print(c, x, y, k == 0 ? tete : queue, image.font8)
            }
        }
    }

    // Noyau en hexagone de l'intro : hexagone de rayon r, pointe en haut (6 lignes, ACCENT) ; anneaux 10, 7 et 4 (plus
    // petits si r < 12) comme le noyau du jeu (intact LUEUR_NOYAU, perdu CADRE, tout en DANGER quand il est touché) ;
    // disque ACCENT dont le rayon va de 2 à 4 (pulsation).
    export function dessinerNoyauHexagone(cx: number, cy: number, r: number, anneaux: number, pulsation: number,
        danger: boolean = false): void {
        const s = screen, h = Math.idiv(r * 866, 1000), q = r >> 1, c = danger ? DANGER : ACCENT
        s.drawLine(cx, cy - r, cx + h, cy - q, c); s.drawLine(cx + h, cy - q, cx + h, cy + q, c)
        s.drawLine(cx + h, cy + q, cx, cy + r, c); s.drawLine(cx, cy + r, cx - h, cy + q, c)
        s.drawLine(cx - h, cy + q, cx - h, cy - q, c); s.drawLine(cx - h, cy - q, cx, cy - r, c)
        const r0 = Math.min(r - 2, 10)
        for (let k = 0; k < Valeurs.ANNEAUX_MAX; k++)
            s.drawCircle(cx, cy, r0 - 3 * k,
                danger ? DANGER : k >= Valeurs.ANNEAUX_MAX - anneaux ? LUEUR_NOYAU : CADRE)
        s.fillCircle(cx, cy, 2 + Math.idiv(Anim.triangle(pulsation, 1000) * 2, 1000), anneaux > 0 ? ACCENT : DANGER)
    }
}
