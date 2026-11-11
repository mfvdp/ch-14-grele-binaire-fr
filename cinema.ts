// Les scènes de l'intro et le fond de l'écran titre. Le modèle commun s'occupe du cadre : l'horloge, les bandes noires,
// « PASSER », la barre de progrès, les sous-titres tapés, A ou B pour passer, puis sa carte du studio avec le Calliope
// Hacker (6 s) et le titre. Rien de tout ça n'est refait ici.
//
// Six scènes, 58 000 ms en tout :
//   1 (8 s)    terminal : lignes tapées, alarme du scanner, lumière qui court
//   2 (10 s)   la chambre du Calliope Hacker : palette du studio, la figure avec Deroulement.dessinerHacker,
//              alarme sur l'écran, puis un cercle qui se ferme vers l'écran
//   3 (10 s)   dans l'écran : pluie de données, noyau en hexagone, deux éclairs de la palette ALARME
//   4 (12 s)   des paquets tombent sur le noyau : deux anneaux perdus
//   5 (11 s)   quatre bits : la console monte, six rayons sur le paquet compatible le plus bas, combo, IEM
//   6 (7 s)    cinq secteurs : autoroute de données, pare-feu, puis noir et curseur
// Zone de l'image : de y 12 à y 85 (deux lignes de sous-titres à partir de y 86). Ligne du noyau à y 84 et y 85 ; dans
// la scène 5, la console va de y 60 à y 85. On change de palette seulement à un repère (choisirPalette, jamais à chaque
// image) : l'intro jusqu'à la seconde 8, le studio jusqu'à la seconde 18, puis l'intro, avec deux courts éclairs ALARME
// (150 ms chacun) aux secondes 21,0 et 22,5. Tout est dessiné avec des formes ; les seules images sont dans dessins.ts
// et dans le modèle commun (la figure). Les tables des paquets et des rayons des scènes 4 et 5 sont en hex.

namespace Cinema {
    // début de chaque scène en temps de l'intro (ms) : 0, 8000, 18000, 28000,
    // 40000, 51000 (Valeurs.INTRO_SCENES_MS = 58000)
    const DEBUT_SCENE4_MS = 28000, DEBUT_SCENE5_MS = 40000

    export const scenesIntro: Deroulement.Scene[] = [
        { ms: 8000, dessin: scene1, ligne: "I1A", ligneMs: 1500, ligne2: "I1B", ligne2Ms: 4500 },
        { ms: 10000, dessin: scene2, ligne: "I2A", ligneMs: 1500, ligne2: "I2B", ligne2Ms: 5500 },
        { ms: 10000, dessin: scene3, ligne: "I3A", ligneMs: 800, ligne2: "I3B", ligne2Ms: 3200 },
        { ms: 12000, dessin: scene4, ligne: "I4A", ligneMs: 1000, ligne2: "I4B", ligne2Ms: 7000 },
        { ms: 11000, dessin: scene5, ligne: "I5A", ligneMs: 500, ligne2: "I5B", ligne2Ms: 5000 },
        { ms: 7000, dessin: scene6, ligne: "I6A", ligneMs: 800, ligne2: "I6B", ligne2Ms: 3500 },
    ]

    // ------------------------------------------------------------ repère de palette (seulement au changement)
    let sortePalette = 0                              // 0 INTRO, 1 palette du studio (chambre), 2 ALARME
    function choisirPalette(k: number): void {
        if (k == sortePalette) return
        sortePalette = k
        if (k == 1) Dessins.appliquerChambre()
        else if (k == 2) Dessins.appliquerAlarme()
        else Dessins.appliquerIntro()
    }

    export function commencerIntro(): void { sortePalette = 0; Dessins.appliquerIntro() }
    // appliquerApparence (Studio) remet S1, puis la carte met sa propre palette
    export function arreterIntro(): void { }

    function peindreFond(c: number): void { screen.fillRect(0, 12, 160, 96, c) }

    // Machine à écrire pour les lignes du terminal (mt = machine à écrire ; 30 ms par caractère, texte fixe, pas du
    // catalogue) : rend le nombre de caractères montrés. Le morceau de texte est gardé : pas de nouveau texte à chaque
    // image tant qu'il ne change pas.
    let mtTexte = "", mtNombre = -1, mtMorceau = ""
    function taperLigne(s: string, x: number, y: number, debutMs: number, instant: number, couleur: number): number {
        if (instant < debutMs) return -1
        let n = Math.idiv(instant - debutMs, 30) + 1
        if (n >= s.length) { screen.print(s, x, y, couleur, image.font8); return s.length }
        if (s != mtTexte || n != mtNombre) { mtTexte = s; mtNombre = n; mtMorceau = s.substr(0, n) }
        screen.print(mtMorceau, x, y, couleur, image.font8)
        return n
    }

    // ------------------------------------------------------------------ scène 1 : terminal (0 à 8 s)
    const TERMINAL = ["> RESEAU.CONNECTER ... OK", "> NOYAU.SCANNER",
        "> 0x00 0x00 0x00 0x00", "> 0x1F 0x4A 0x0B 0x0E"]
    const LIGNES_DEBUT_MS = [600, 2000, 3600, 5000]
    const ALARME = "!! 0xFF 0xFF 0xFF 0xFF"

    function scene1(t: number, local: number): void {
        choisirPalette(0)
        peindreFond(Dessins.TERRAIN)
        if (local >= 600) Dessins.dessinerPluie(6, 25, local, Dessins.LIGNES, Dessins.LIGNES, 7, 12, 86)
        let cx = 8, cy = 20
        for (let k = 0; k < 4; k++) {
            const n = taperLigne(TERMINAL[k], 8, 20 + 10 * k, LIGNES_DEBUT_MS[k], local, Dessins.ACCENT)
            if (n < 0) break
            cy = 20 + 10 * k
            cx = 8 + 6 * n
            // ligne finie : ligne suivante
            if (n == TERMINAL[k].length && (k == 3 || local < LIGNES_DEBUT_MS[k + 1])) { cx = 8; cy += 10 }
        }
        let couleurCurseur = Dessins.ACCENT
        // le scanner s'affole : ligne 5 tout de suite, curseur rouge
        if (local >= 6000) {
            screen.print(ALARME, 8, 60, Dessins.DANGER, image.font8)
            // une lumière court sur la ligne à 120 pixels par seconde
            const bx = 8 + Math.idiv((local - 6000) * 120, 1000) % 132
            screen.fillRect(bx, 59, 12, 10, Dessins.DANGER)
            screen.fillRect(bx + 11, 59, 1, 10, Dessins.BLANC)
            cx = 8 + 6 * ALARME.length; cy = 60; couleurCurseur = Dessins.DANGER
        }
        if ((local % 500) < 250) screen.fillRect(cx, cy, 6, 8, couleurCurseur)
        if (local < 600) Anim.dessinerIris(80, 60,
            Anim.melanger(0, 100, Anim.adoucirFin(Anim.progres(local, 0, 600))), Dessins.ENCRE)
    }

    // ------------------------------------------------------------------ scène 2 : la chambre (8 à 18 s)
    // Palette du studio : encre 15, mur éclairé 12, bois 8 et 9, blanc 1, rouge 7, turquoise 3, bleu 6, noir 13
    function scene2(t: number, local: number): void {
        choisirPalette(1)
        const s = screen
        const alarme = local >= 5000 && local < 6500
        const camera = Anim.progres(local, 0, 10000) // la caméra glisse doucement
        peindreFond(15)
        // lueur de l'écran sur le mur : une ellipse en lignes autour de (90, 40), 34 x 18 pixels ; les lignes
        // descendent de 1 pixel toutes les 350 ms, la lueur respire de +-3 pixels, rouge pendant l'alarme
        const br = Math.idiv(Anim.triangle(local, 1300) * 6, 1000) - 3, defilement = Math.idiv(local, 350) & 3
        for (let k = 0; k < 9; k++) {
            const dy = -17 + 4 * k + defilement, hw = Math.idiv(34 * Anim.racine(324 - dy * dy), 18) + br
            s.fillRect(90 - hw, 40 + dy, 2 * hw, 2, alarme ? 7 : 12)
        }
        // fenêtre avec ciel de nuit, lune, étoiles et pluie (glisse de +8 et -4 pixels), étagère avec trois livres
        // (glisse de -6 pixels)
        const wx = 104 + Math.idiv(8 * camera, 1000), wy = 16 - Math.idiv(4 * camera, 1000)
        s.fillRect(wx, wy, 40, 28, 13)
        s.fillRect(wx + 2, wy + 2, 36, 24, 12)
        s.fillCircle(wx + 30, wy + 8, 4, 1)
        const tw = Math.idiv(local, 700)
        if (tw % 3 != 0) s.setPixel(wx + 7, wy + 6, 1)
        if (tw % 4 != 1) s.setPixel(wx + 13, wy + 21, 1)
        if (tw % 5 != 2) s.setPixel(wx + 27, wy + 19, 1)
        // pluie derrière la vitre, 100 pixels par seconde
        const chute = Math.idiv(local * 100, 1000)
        for (let i = 0; i < 12; i++) {
            const y = (i * 37 + chute) % 24
            if (y < 21) s.fillRect(wx + 3 + (i * 11) % 34, wy + 2 + y, 1, 3, 5)
        }
        s.fillRect(wx + 19, wy + 2, 2, 24, 13)
        s.fillRect(wx + 2, wy + 13, 36, 2, 13)
        // armoire de serveurs à droite du bureau : quatre tiroirs, des voyants qui clignotent (tous rouges et
        // rapides pendant l'alarme)
        s.fillRect(124, 47, 22, 33, 11)
        s.fillRect(126, 49, 18, 29, 13)
        const q = Math.idiv(local, alarme ? 100 : 230)
        for (let u = 0; u < 4; u++) {
            s.fillRect(127, 50 + 7 * u, 16, 1, 11)
            for (let l = 0; l < 3; l++) {
                const h = (q * 7 + u * 5 + l * 3 + ((q * (u + 2)) >> 2)) % 5
                if (h < 3) s.fillRect(137 + 2 * l, 53 + 7 * u, 1, 1, alarme ? 7 : l == 2 ? 2 : 3)
            }
        }
        const sx = 10 - Math.idiv(6 * camera, 1000)
        s.fillRect(sx, 22, 40, 3, 8)
        s.fillRect(sx + 4, 13, 4, 9, 3)
        s.fillRect(sx + 9, 15, 3, 7, 6)
        s.fillRect(sx + 13, 14, 4, 8, 7)
        // plancher dont les lattes s'écartent de 1 pixel par seconde
        s.fillRect(0, 80, 160, 28, 9)
        s.fillRect(0, 80, 160, 1, 13)
        const sp = 12 + Math.idiv(local, 1000)
        for (let y = 80 + (sp >> 1); y < 108; y += sp) s.fillRect(0, y, 160, 1, 8)
        // le Calliope Hacker se penche en avant à 13,0 s (x + 1, et 1 pixel plus bas pendant 400 ms), puis
        // reste devant l'écran
        const lx = local >= 5000 ? 1 : 0, ly = local >= 5000 && local < 5400 ? 1 : 0
        Deroulement.dessinerHacker(48 + lx, 40 + ly)
        const mx = 81 + lx, my = 43 + ly
        // l'écran devient rouge trois fois, 150 ms allumé, 350 ms éteint
        const rouge = alarme && (local - 5000) % 500 < 150
        if (rouge) s.fillRect(mx, my, 18, 12, 7)
        else {   // du code tapé encore et encore (30 ms par colonne)
            const p = Math.idiv(local, 30) % 120
            if (p < 108) {
                const ln = Math.idiv(p, 18), colonne = p % 18
                s.fillRect(mx + colonne, my + 1 + 2 * ln, 18 - colonne, 1, 15)
                s.fillRect(mx, my + 2 + 2 * ln, 18, 10 - 2 * ln, 15)
            }
        }
        const periode = alarme ? 200 : 1000 // voyants en forme de cœur : 500 ms (alarme 100 ms) allumés, autant éteints
        if (local % periode >= (periode >> 1)) s.fillRect(mx + 24, my + 9, 3, 3, 6)
        if (local >= 5200 && local < 5600) s.fillRect(52 + lx, 71 + ly, 2, 1, 1)   // l'oreille du chat bouge
        if (local >= 8000) {
            Anim.dessinerIris(90, 49,
                Anim.melanger(100, 6, Anim.adoucirDebut(Anim.progres(local, 8000, 10000))), 15)
        }
    }

    // ------------------------------------------------------------------ scène 3 : dans l'écran (18 à 28 s)
    function scene3(t: number, local: number): void {
        const alarme = (local >= 3000 && local < 3150) || (local >= 4500 && local < 4650)
        choisirPalette(alarme ? 2 : 0)
        peindreFond(Dessins.TERRAIN)
        // pluie à 60 pixels par seconde, à partir de 24,0 s à 90 pixels par seconde sans saut : on calcule le temps
        // comme s'il avait toujours été à 90
        const d = local < 6000 ? Math.idiv(local * 60, 1000) : 360 + Math.idiv((local - 6000) * 90, 1000)
        const rouge = local >= 3000
        // à partir de 21,0 s, queues rouges : SPECIAL est rouge foncé dans les palettes INTRO et ALARME (comme le dit
        // le sous-titre I3B, tout devient rouge)
        Dessins.dessinerPluie(12, 90, Math.idiv(d * 1000, 90), rouge ? Dessins.DANGER : Dessins.ACCENT,
            rouge ? Dessins.SPECIAL : Dessins.LIGNES, 3, 12, 84, rouge ? 2 : 0)
        Dessins.dessinerNoyauHexagone(80, 72, 12, 3, local < 6000 ? t % 1000 : (local % 250) * 4)
        Dessins.dessinerLigneNoyau(84, false, t % 1000)
        if (local < 600) Anim.dessinerIris(80, 60,
            Anim.melanger(6, 100, Anim.adoucirFin(Anim.progres(local, 0, 600))), Dessins.ENCRE)
    }

    // ------------------------------------------------------------------ scènes 4 et 5 (28 à 51 s)
    // INTRO_PAQUETS, pour chaque paquet : type (Paquet), valeur, valeur2, couloir, moment de l'apparition en dixièmes
    // de seconde après 28 000 ms (début de la scène 4), vitesse en pixels par seconde. Position : y = -2 + v fois le
    // temps depuis l'apparition, jusqu'à 40 000 ms ; ensuite à mi-vitesse (le ralenti du film, comme vitessePct 50 dans
    // les règles). Ligne de fuite : le haut du paquet à y 72 dans la scène 4 (ligne du noyau à y 84) et à y 46 dans la
    // scène 5 (ligne du noyau de la console à y 58). La zone d'alerte commence à y 50, puis à y 24.
    export const INTRO_PAQUETS = hex`
        01090002070e 01060004160e 020a00005006 010d00035606 030700055c06
        010300016206 010b00026806 050705046e06 010500017d06 020c00059106`
    // INTRO_RAYONS, pour chaque rayon : moment en dixièmes de seconde après 40 000 ms (début de la scène 5), motif,
    // numéro du paquet (ligne d'INTRO_PAQUETS), points.
    // - les motifs : 11 -> 3 (1 bascule, BIT) -> ~7 = 8 -> 13 -> 7^5 = 2 -> A = 10 (1 bascule, BIT, x3)
    // - les points : +10 +25 +40 +20 +50 +90
    export const INTRO_RAYONS = hex`260b060a 2e030519 35080428 3c0d0314 43020732 4a0a025a`
    const NB_PAQUETS = 10, NB_RAYONS = 6, IEM_DEBUT_MS = 50000, BITS_DEBUT_MS = [41500, 42300, 43100]

    function momentApparition(k: number): number { return DEBUT_SCENE4_MS + 100 * INTRO_PAQUETS[6 * k + 4] }
    function momentRayon(j: number): number { return DEBUT_SCENE5_MS + 100 * INTRO_RAYONS[4 * j] }
    function xPaquet(k: number): number { return Valeurs.PAQUET_X0 + Valeurs.COULOIR_L * INTRO_PAQUETS[6 * k + 3] }
    function yPaquet(k: number, t: number): number {
        const t0 = momentApparition(k), v = INTRO_PAQUETS[6 * k + 5]
        return -2 + Math.idiv(v * Math.max(0, Math.min(t, DEBUT_SCENE5_MS) - t0), 1000)
            + Math.idiv(v * Math.max(0, t - Math.max(t0, DEBUT_SCENE5_MS)), 2000)
    }
    // le paquet touche le noyau dans la scène 4 (haut à y 72 = 74 pixels après l'apparition) ; après 40 s : jamais
    function momentFuite(k: number): number {
        const v = INTRO_PAQUETS[6 * k + 5], l = momentApparition(k) + Math.idiv(74000 + v - 1, v)
        return l < DEBUT_SCENE5_MS ? l : 999999
    }
    // à partir de ce moment, le paquet n'est plus là : fuite, rayon ou IEM
    function momentFin(k: number): number {
        let e = Math.min(momentFuite(k), IEM_DEBUT_MS)
        for (let j = 0; j < NB_RAYONS; j++) if (INTRO_RAYONS[4 * j + 2] == k) e = Math.min(e, momentRayon(j))
        return e
    }
    function anneauxAuMoment(t: number): number {
        let r = Valeurs.ANNEAUX_MAX
        for (let k = 0; k < NB_PAQUETS; k++) if (momentFuite(k) <= t) r--
        return r
    }
    // après une fuite : le noyau est touché pendant 300 ms et le terrain secoue de 3 pixels pendant 300 ms ; l'IEM
    // secoue d'un pixel pendant 150 ms
    function depuisFuite(t: number): number {
        let a = 999999
        for (let k = 0; k < NB_PAQUETS; k++) { const l = momentFuite(k); if (t >= l && t - l < a) a = t - l }
        return a
    }
    let secousseX = 0, secousseY = 0
    function secouer(t: number): void {
        secousseX = 0; secousseY = 0
        const a = depuisFuite(t), e = t - IEM_DEBUT_MS
        let force = 0
        if (a < 300) force = Math.idiv(3 * (300 - a) + 299, 300)
        else if (e >= 0 && e < 150) force = 1
        if (force == 0) return
        const w = 2 * force + 1, q = t >> 5
        secousseX = (q * 7) % w - force; secousseY = (q * 13 + 5) % w - force
    }

    // gerbe d'étincelles toujours pareille : n pixels depuis (x, y), 40 à 80 pixels par seconde dans toutes les
    // directions, gravité 120 pixels par seconde au carré ; versHaut = seulement vers le haut
    const COSINUS = hex`c8bb9664320d000d326496bb` // 100 + 100 cos(30 k degrés), k de 0 à 11 ; sinus = cos(k + 9)
    function dessinerGerbe(t: number, t0: number, x: number, y: number, n: number, vie: number,
        c1: number, c2: number, versHaut: boolean): void {
        const dt = t - t0
        if (dt < 0 || dt >= vie) return
        for (let k = 0; k < n; k++) {
            const a = Math.idiv(k * 12, n) + (t0 & 3)
            const dx = COSINUS[a % 12] - 100, sp = 40 + (k * 17) % 41
            let dy = COSINUS[(a + 9) % 12] - 100
            if (versHaut && dy > 0) dy = -dy
            screen.setPixel(x + Math.idiv(dx * sp * dt, 100000),
                y + Math.idiv(dy * sp * dt, 100000) + Math.idiv(60 * dt * dt, 1000000), k & 1 ? c1 : c2)
        }
    }

    // pluie de données fine, paquets (secoués), gerbes des fuites, des impacts et de l'IEM
    function dessinerPaquets(t: number, fuiteY: number, alerteY: number): void {
        const clignote = (t % (2 * Valeurs.ALERTE_CLIGNOTE_MS)) < Valeurs.ALERTE_CLIGNOTE_MS
        for (let k = 0; k < NB_PAQUETS; k++) {
            if (t < momentApparition(k) || t >= momentFin(k)) continue
            const y = yPaquet(k, t), r = 6 * k
            Dessins.dessinerPaquet(xPaquet(k) + secousseX, y + secousseY,
                INTRO_PAQUETS[r], INTRO_PAQUETS[r + 1], INTRO_PAQUETS[r + 2], 0, y >= alerteY && clignote, false)
        }
    }
    function dessinerGerbes(t: number): void {
        for (let k = 0; k < NB_PAQUETS; k++) {
            const cx = xPaquet(k) + 11, e = momentFin(k)
            if (e == momentFuite(k)) {
                dessinerGerbe(t, e, cx, Valeurs.INTRO_LIGNE_NOYAU_Y, Valeurs.E_FUITE, Valeurs.E_FUITE_MS,
                    Dessins.DANGER, Dessins.DANGER, true)
            } else if (e <= IEM_DEBUT_MS) {
                dessinerGerbe(t, e, cx, yPaquet(k, e) + 6, Valeurs.E_IMPACT,
                    e == IEM_DEBUT_MS ? 300 : Valeurs.E_IMPACT_MS, Dessins.BORD_PAQUET, Dessins.BLANC, false)
            }
        }
    }

    function scene4(t: number, local: number): void {
        choisirPalette(0)
        secouer(t)
        peindreFond(Dessins.TERRAIN)
        Dessins.dessinerPluie(6, 40, t, Dessins.LIGNES, Dessins.LIGNES, 5, 12, 84)
        const noyauTouche = depuisFuite(t) < Valeurs.FUITE_EFFET_MS
        Dessins.dessinerNoyauHexagone(80, 72, 12, anneauxAuMoment(t), t % 1000, noyauTouche)
        dessinerPaquets(t, Valeurs.INTRO_FUITE_Y4, Valeurs.INTRO_ALERTE_Y4)
        if (noyauTouche) screen.fillRect(0, Valeurs.INTRO_LIGNE_NOYAU_Y, 160, 2, Dessins.DANGER)
        else Dessins.dessinerLigneNoyau(Valeurs.INTRO_LIGNE_NOYAU_Y, false, t % 1000)
        dessinerGerbes(t)
    }

    // Motif de la console au temps t de l'intro : les bits 8, 2 et 1 s'allument à 41,5, 42,3 et 43,1 s ; avant chaque
    // rayon, les bascules (40 ms d'écart, la dernière 150 ms avant le rayon) ; de 48,2 à 50,0 s, une lumière court sur
    // les bits (8, 4, 2, 1, 2, 4 …).
    function motifAuMoment(t: number): number {
        if (t >= IEM_DEBUT_MS) return 0
        if (t >= 48200) { const s = Math.idiv(t - 48200, 200) % 6; return 8 >> (s < 4 ? s : 6 - s) }
        let p = 0
        if (t >= BITS_DEBUT_MS[0]) p |= 8
        if (t >= BITS_DEBUT_MS[1]) p |= 2
        if (t >= BITS_DEBUT_MS[2]) p |= 1
        for (let j = 1; j < NB_RAYONS; j++) {
            const difference = INTRO_RAYONS[4 * j - 3] ^ INTRO_RAYONS[4 * j + 1]
            let nb = 0
            for (let b = 8; b > 0; b >>= 1) if (difference & b) nb++
            let n = 0
            for (let b = 8; b > 0; b >>= 1) {
                if (difference & b) {
                    if (t >= momentRayon(j) - 150 - 40 * (nb - 1 - n)) p ^= b
                    n++
                }
            }
        }
        return p
    }
    function nombreBascules(j: number): number {
        let d = INTRO_RAYONS[4 * j + 1] ^ (j > 0 ? INTRO_RAYONS[4 * j - 3] : 0), n = 0
        while (d) { n += d & 1; d >>= 1 }
        return n
    }
    let textesBulles: string[] = []
    let textesSommes: string[] = []
    const PALIERS_INTRO = ["x1", "x2", "x3"]

    function scene5(t: number, local: number): void {
        choisirPalette(0)
        secouer(t)
        peindreFond(Dessins.TERRAIN)
        Dessins.dessinerPluie(6, 40, t, Dessins.LIGNES, Dessins.LIGNES, 5, 12, 60)
        const haut = Anim.melanger(86, Valeurs.INTRO_CONSOLE_Y,
            Anim.adoucirFin(Anim.progres(local, 0, 600)))
        if (haut > Valeurs.INTRO_CONSOLE_Y) Dessins.dessinerNoyauHexagone(80, 72, 12, 1, t % 1000)
        dessinerPaquets(t, Valeurs.INTRO_FUITE_Y5, Valeurs.INTRO_ALERTE_Y5)
        // rayons (120 ms) du port au-dessus de la console jusqu'au milieu de la cible
        for (let j = 0; j < NB_RAYONS; j++) {
            const st = momentRayon(j), k = INTRO_RAYONS[4 * j + 2]
            if (t >= st && t < st + 120) Dessins.dessinerRayonDepuis(80, haut - 3, xPaquet(k) + 11, yPaquet(k, st) + 6)
        }
        // cercles de l'IEM autour du port ; la console cache la moitié du bas
        if (t >= IEM_DEBUT_MS && t < IEM_DEBUT_MS + Valeurs.CERCLE_IEM_MS) {
            const g = Math.idiv(Valeurs.CERCLE_IEM_PLUS * (t - IEM_DEBUT_MS), Valeurs.CERCLE_IEM_MS)
            screen.drawCircle(80, haut - 2, Valeurs.CERCLE_IEM_R0 + g, Dessins.BLANC)
            screen.drawCircle(80, haut - 2, Valeurs.CERCLE_IEM_R0 + Valeurs.CERCLE_IEM_DR + g, Dessins.LUEUR_NOYAU)
            screen.drawCircle(80, haut - 2, Valeurs.CERCLE_IEM_R0 + 2 * Valeurs.CERCLE_IEM_DR + g, Dessins.ACCENT)
        }
        // console (même disposition à 4 bits que dans le jeu, 26 pixels de haut : y 60 à 85 une fois montée) : ligne du
        // noyau, noyau avec un anneau, cases, somme, combo
        screen.fillRect(0, haut, 160, 108 - haut, Dessins.ENCRE)
        Dessins.dessinerLigneNoyau(haut - 2, false, t % 1000)
        Dessins.dessinerNoyau(Valeurs.NOYAU_CX, haut + Valeurs.NOYAU_CY - Valeurs.CONSOLE_Y, 1, t % 1000, false)
        const motif = motifAuMoment(t)
        Dessins.dessinerCases(motif, false, 0, false, 0, haut)
        if (!textesSommes[motif]) textesSommes[motif] = "=" + motif
        screen.print(textesSommes[motif], Valeurs.TUTO_SOMME_X, haut + 1, Dessins.BLANC, image.font8)
        let faits = 0
        for (let j = 0; j < NB_RAYONS; j++) if (t >= momentRayon(j)) faits++
        if (faits > 0) {
            const palier = faits >= 6 ? 2 : faits >= 3 ? 1 : 0
            screen.print(PALIERS_INTRO[palier], Valeurs.TUTO_SOMME_X, haut + 12,
                palier > 0 ? Dessins.JAUNE : Dessins.PALE, image.font8)
        }
        dessinerGerbes(t)
        // bulles : les points à la cible (montée de 10 pixels en 400 ms, visibles 700 ms), paliers x2 et x3 au-dessus
        // de l'affichage du combo
        for (let j = 0; j < NB_RAYONS; j++) {
            const a = t - momentRayon(j)
            if (a < 0 || a >= 700) continue
            const montee = Math.idiv(10 * Math.min(a, 400), 400), k = INTRO_RAYONS[4 * j + 2]
            if (!textesBulles[j]) {
                textesBulles[j] = "+" + INTRO_RAYONS[4 * j + 3]
                    + (nombreBascules(j) == 1 ? " BIT" : "")
            }
            const s = textesBulles[j]
            const x = Math.max(Valeurs.BULLE_X_MIN,
                Math.min(xPaquet(k) + 11 - 3 * s.length, Valeurs.BULLE_X_MAX - 6 * s.length))
            Ecran.ecrireMalinAvecOmbre(s, x,
                Math.max(Valeurs.BULLE_Y_MIN, yPaquet(k, momentRayon(j)) - 4 - montee), Dessins.BLANC)
            if (j == 2 || j == 5) {
                Ecran.ecrireMalinAvecOmbre(PALIERS_INTRO[j == 2 ? 1 : 2],
                    Valeurs.TUTO_SOMME_X + 18, haut - 10 - montee, Dessins.JAUNE)
            }
        }
    }

    // ------------------------------------------------------------------ scène 6 : cinq secteurs (51 à 58 s)
    const CODES_SECTEURS = ["S1", "S2", "S3", "S4", "S5"]

    function scene6(t: number, local: number): void {
        choisirPalette(0)
        peindreFond(Dessins.TERRAIN)
        // noir ; le curseur clignote deux fois, avec les deux notes courtes et aiguës de la musique
        if (local >= 5000) {
            if ((local >= 5400 && local < 5600) || (local >= 6200 && local < 6400)) {
                screen.print("> _", 8, 56, Dessins.ACCENT, image.font8)
            }
            return
        }
        // silhouette du pare-feu à partir de 2,0 s : elle entre en glissant, puis descend de 2 pixels par seconde
        if (local >= 2000) {
            const y = local < 2600
                ? Anim.melanger(-2, 20, Anim.adoucirFin(Anim.progres(local, 2000, 2600)))
                : 20 + Math.idiv(2 * (local - 2600), 1000)
            Dessins.dessinerFlammes(3, 154, y - Valeurs.FLAMMES_DY)
            for (let i = 0; i < 6; i++) Dessins.dessinerBrique(3 + 26 * i, y, Paquet.Aucun, 0, 0, false, false)
        }
        // autoroute de données : une ligne et un point de lumière qui court à 30 pixels par seconde (dessiné avant les
        // cases : on le voit seulement entre elles, jamais sur les noms) ; cinq cases s'allument l'une après l'autre
        screen.fillRect(8, 56, 144, 2, Dessins.LIGNES)
        screen.fillRect(8 + Math.idiv(30 * local, 1000), 56, 6, 2, Dessins.BLANC)
        for (let i = 0; i < 5; i++) {
            const x = 8 + 30 * i, allume = local >= 500 + 1000 * i
            screen.fillRect(x, 50, 24, 14, allume ? Dessins.ACCENT : Dessins.ACCENT_SOMBRE)
            screen.drawRect(x, 50, 24, 14,
                allume ? (local < 800 + 1000 * i ? Dessins.JAUNE : Dessins.LUEUR_NOYAU) : Dessins.CADRE)
            screen.print(CODES_SECTEURS[i], x + 6, 53, allume ? Dessins.ENCRE : Dessins.BLANC, image.font8)
        }
        Dessins.dessinerLigneNoyau(Valeurs.INTRO_LIGNE_NOYAU_Y, false, t % 1000)
    }

    // ------------------------------------------------------------------ titre
    // l'écran titre commence (avant le motif) : partie FondTitre pour la console
    export function commencerTitre(): void { Jeu.lancer(ModeJeu.FondTitre, 0, Valeurs.TITRE_GRAINE) }

    let codeLigne = -1, texteLigne = ""

    // pluie (12 colonnes, 30 pixels par seconde, graine 42), console et noyau (Jeu.dessinerFondTitre), cadre (24, 6) à
    // (136, 42), nom du jeu à y 8, bande d'encre y 52 à 104 derrière le menu, ligne « S . V » à y 108 (texte gardé)
    export function dessinerTitre(tempsTitre: number, menuVisible: boolean): void {
        // allègement : avec Valeurs.ALLEGEMENT >= 2, deux fois moins de colonnes
        Dessins.dessinerPluie(
            Valeurs.ALLEGEMENT >= 2 ? Valeurs.TITRE_PLUIE_COLONNES >> 1 : Valeurs.TITRE_PLUIE_COLONNES,
            Valeurs.TITRE_PLUIE_VITESSE, tempsTitre, Dessins.ACCENT, Dessins.LIGNES,
            Valeurs.TITRE_GRAINE, 0, Valeurs.LIGNE_NOYAU_Y)
        Jeu.dessinerFondTitre(tempsTitre)
        Ecran.dessinerCadre(Valeurs.TITRE_CADRE_X0, Valeurs.TITRE_CADRE_Y0,
            Valeurs.TITRE_CADRE_X1, Valeurs.TITRE_CADRE_Y1)
        Deroulement.dessinerNomJeu(tempsTitre, Valeurs.TITRE_LETTRES_Y, Dessins.BLANC, Dessins.ENCRE, Dessins.JAUNE,
            Valeurs.TITRE_CADRE_X0, Valeurs.TITRE_CADRE_X1) // centré dans le cadre, 9 caractères au plus par ligne
        if (!menuVisible) return
        // La bande y 52 à 104 et la bande du bas y 105 à 116 (les deux bords compris) forment un seul rectangle
        // d'encre. Séparées, la ligne 104 laissait voir la console ; jusqu'à y 116, sinon la dernière ligne de pixels
        // de l'anneau extérieur du noyau restait visible comme un trait vert. À partir de y 42 (TITRE_RECORD_Y0) : pas
        // de pluie derrière la ligne du record du modèle commun à y 45.
        screen.fillRect(0, Valeurs.TITRE_RECORD_Y0, 160,
            Valeurs.TITRE_BAS_Y1 + 1 - Valeurs.TITRE_RECORD_Y0, Dessins.ENCRE)
        const code = Progression.dernierSecteurOuvert() * 100000 + Progression.recordVague()
        if (code != codeLigne) { codeLigne = code; texteLigne = Panneau.ligneTitre() }
        // aligné à droite
        Ecran.ecrireMalin(texteLigne, Valeurs.TITRE_LIGNE_DROITE - texteLigne.length * Noyau.LARGEUR_LETTRE,
            Valeurs.TITRE_LIGNE_Y, Dessins.PALE)
    }
}
