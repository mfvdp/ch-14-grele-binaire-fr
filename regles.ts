// Les règles du jeu, sans image ni son : paquets, motif, rayon, combo, points, noyau, pare-feu, atouts, suite des
// paquets d'une vague, événements. Aucune commande d'écran, de musique, de réglages, de touches ou de sauvegarde : les
// programmes de test sur l'ordinateur peuvent donc faire tourner ce fichier. Seulement des nombres entiers ; une
// position compte en 1/10 000 de pixel (Q), ce qui reste exact à toutes les vitesses, sans arrondi. avancer() ne crée
// rien de nouveau. motifAttendu() et ciblePlusBasse() sont le seul endroit où se décide si un rayon touche.
//
// Horloges : le blocage, l'Overclock et l'autobit comptent en vraies ms. La descente, les apparitions, les sondes et la
// fenêtre du combo suivent vitessePct (le jeu donne le frein d'une astuce et le ralenti de l'Overclock) : ainsi l'écart
// entre deux paquets d'un même couloir reste le même au ralenti.
//
// La fenêtre du combo s'arrête quand aucune cible n'est en jeu : de la fin d'une vague (EV_VAGUE_FINIE) ou de la chute
// d'un pare-feu (EV_PAREFEU_TOMBE) jusqu'à ce que le premier paquet de la vague suivante soit visible ou que le
// pare-feu commence à descendre (son entrée glissée se fait à la vitesse 0 et ne compte pas). Dans une vague aussi,
// elle s'arrête tant qu'aucune cible n'est visible (par exemple après une IEM qui a vidé le terrain). Elle suit
// vitessePct comme les paquets (frein d'astuce 30 %, Overclock 50 %) ; le reste est gardé dans resteFenetre (ms fois
// vitessePct) : à 100 %, cela donne exactement 10 ms par pas.
//
// « Dans le terrain » veut dire visible (y >= visibleY : 8 dans le jeu, 21 dans le tutoriel sous la bande de texte) :
// le choix de la cible, l'autobit et le refus « terrain vide » ne voient pas les paquets encore cachés.
//
// Événements (EV_ = événement) et leurs valeurs a, b, c :
//   EV_APPARITION     numéro, type, valeur
//   EV_IMPACT         numéro, points, bascules
//   EV_RATAGE         -
//   EV_FUITE          numéro (ou -1 pour le mur), anneaux restants
//   EV_COUPE          numéro du parent, numéro de l'enfant haut ou -1, numéro de l'enfant bas ou -1
//   EV_ATOUT          type, numéro ; pour l'IEM aussi le masque des places vidées
//   EV_VAGUE_FINIE    fuites, ratés, bonus
//   EV_BRIQUE         brique, points, bascules
//   EV_COUCHE         nouvelle couche
//   EV_PAREFEU_TOMBE  bonus du pare-feu, bonus du système (0 ou 1000), sondes retirées
//   EV_PAREFEU_FUITE  -
//   EV_NOYAU_PERDU    -
//   EV_PALIER         palier 1 à 4
//   EV_BIT            bits changés, 1 = allumé, motif
//   EV_NIBBLE         nibble
//   EV_ALERTE         numéro
//   EV_FIN_ATOUT      type
//   EV_SONDE          numéro, valeur, couloir
//   EV_REFUS          0 = terrain vide, 1 = bit bloqué par l'autobit
//   EV_RENCONTRE      bit d'astuce (Valeurs.ASTUCE_*), type de paquet ou 0, numéro ou -1
//   EV_ATOUT_PERDU    numéro, type : un atout a atteint le noyau ; il éclate sans effet et sans coûter d'anneau
//
// Un paquet retiré pendant un pas garde son couloir et son y jusqu'au pas suivant : une place libérée n'est pas reprise
// dans le même pas. Quand la file des événements est pleine (16), les nouveaux sont perdus ; un programme de test
// vérifie que ça n'arrive jamais.

namespace Regles {
    export const EV_APPARITION = 1, EV_IMPACT = 2, EV_RATAGE = 3, EV_FUITE = 4, EV_COUPE = 5, EV_ATOUT = 6
    export const EV_VAGUE_FINIE = 7, EV_BRIQUE = 8, EV_COUCHE = 9, EV_PAREFEU_TOMBE = 10, EV_PAREFEU_FUITE = 11
    export const EV_NOYAU_PERDU = 12, EV_PALIER = 13, EV_BIT = 14, EV_NIBBLE = 15, EV_ALERTE = 16
    export const EV_FIN_ATOUT = 17, EV_SONDE = 18,
        EV_REFUS = 19, EV_RENCONTRE = 20, EV_ATOUT_PERDU = 21
    // numéro que rend ciblePlusBasse() pour la brique active du pare-feu (les paquets ont les numéros 0
    // à PAQUETS_MAX - 1)
    export const CIBLE_PAREFEU = Valeurs.PAQUETS_MAX

    const N = Valeurs.PAQUETS_MAX
    const EV_MAX = 16
    const Q = 10000                                                     // unité des positions : 1/10 000 de pixel
    const M_VISIBLE = 1, M_ALERTE = 2, M_ENFANT = 4, M_PORTEUR = 8, M_SONDE = 16
    const SANS_ARRET = -1000
    // bit d'astuce de chaque type de paquet (numéro dans Paquet), 255 = aucune
    const ASTUCE_DU_TYPE = hex`ffff000102030506070809ff`

    // Les paquets, rangés dans des listes parallèles (p = paquet) : la même place i dans chaque liste. Dans pMarques,
    // des bits M_ (M = marque) : M_VISIBLE, M_ALERTE (dans la zone d'alerte), M_ENFANT (vient d'un paquet qui se
    // coupe), M_PORTEUR (le premier paquet d'une vague à 8 bits, tant que l'astuce du mode 8 bits n'est pas encore
    // apparue dans la partie) et M_SONDE.
    let pType: number[] = [], pValeur: number[] = []
    let pValeur2: number[] = [], pCouloir: number[] = [], pYq: number[] = []
    let pV: number[] = [], pImpacts: number[] = [], pMarques: number[] = [], pArret: number[] = []
    // suite des paquets de la vague (s = suite), préparée au début de la vague : type, valeur, valeur2, couloir ;
    // sPaire 1 = apparaît en même temps que le paquet d'avant (une paire)
    let sType: number[] = [], sValeur: number[] = [], sValeur2: number[] = []
    let sCouloir: number[] = [], sPaire: number[] = []
    // briques du pare-feu (b = brique)
    let bType: number[] = [], bValeur: number[] = [], bValeur2: number[] = [], bIntacte: number[] = []
    let evTampon: number[] = []
    let evDebut = 0, evNombre = 0, evPerdus = 0

    let modePartie = 0, grainePartie = 1, secteurActuel = 1, vagueActuelle = 1
    let motif = 0, nibble = 0, enHuitBits = false, blocage = 0, comboActuel = 0
    let palierActuel = 0, fenetreRestante = 0, bascules = 0, pointsActuels = 0, anneauxActuels = 3
    let fuites = 0, ratages = 0, impactsTotal = 0, comboMax = 0
    let fuiteY = Valeurs.FUITE_Y, alerteY = Valeurs.ALERTE_Y
    let estPilote = false, rencontres = 0, porteurAttendu = false, liberes = 0
    // arretFenetre : 0 la fenêtre avance, 1 elle s'arrête, 2 elle attend le premier paquet visible
    let visibleY = Valeurs.VISIBLE_Y, arretFenetre = 0, resteFenetre = 0
    let generateur: Hasard.Generateur = null, generateurCouche1: Hasard.Generateur = null,
        generateurCouche2: Hasard.Generateur = null
    let totalVague = 0, apparus = 0, attenteApparition = 0, seuilApparition = 0
    let intervalleVague = 0, vitesseVague = 0, vagueActive = false, finVagueSignalee = true
    let pareFeuActif = false, pareFeuYq = 0, totalBriques = 0, numeroCouche = 0
    let nbCouches = 1, vitessePareFeu10 = 0, vitesseCouche2 = 0
    let briqueEnCours = 0, numeroPareFeu = 1
    let sondesActives = false, sondesMax = 0, vitesseSonde = 0, attenteSonde = 0, couloirSonde = 0
    let partsPareFeu: number[] = []                                    // N4 N8 H M X du pare-feu en cours
    let ralentiRestantMs = 0, autobitRestantMs = 0
    // Brouillon du générateur de vagues (g = générateur ; rien de nouveau n'est créé) ; gIndex = numéro dans la liste
    // des paquets qui se coupent
    let gType = 0, gValeur = 0, gValeur2 = 0, gIndex = 0, gAvant = -1, gZeros = 0, gNormaux = 0, gSerie = 0
    let gMax8 = Valeurs.N8_MAX // plus grande valeur N8 de la vague (4.1 : 63, 4.2 : 127)
    let temp: number[] = []
    // Classes de valeurs 0 N4, 1 N8, 2 H, 3 M, 4 D, 5 X, 6 S (même ordre que les parts), 7 atout : type, plus petite et
    // plus grande valeur. N4 prend les valeurs permises de la vague, N8 de 16 à vmax de la vague (gMax8). Pour S, la
    // valeur est un numéro dans Vagues.VALEURS_COUPE. Pour D et X, valeur2 est tirée après la valeur.
    const CLASSE_TYPE = hex`0101020304050600`
    const CLASSE_MIN = hex`00100a0000000001`
    const CLASSE_MAX = hex`0fff0f0f09090a0f`

    // Une seule fois au démarrage : on prépare toutes les places des paquets (chaque lecture répond pour chaque place).
    // Les listes de la suite, des briques et des événements sont remplies avant d'être lues (preparerVague,
    // preparerCouche, lancerPareFeu, signaler) et gardent ensuite leur taille.
    export function preparer(): void {
        for (let i = 0; i < N; i++) {
            pValeur[i] = 0; pValeur2[i] = 0; pCouloir[i] = 0; pYq[i] = 0; pV[i] = 0; pImpacts[i] = 0; pMarques[i] = 0
        }
        viderTerrain()
        generateur = new Hasard.Generateur(1)
    }

    function signaler(code: number, a: number, b: number, c: number): void {
        if (evNombre >= EV_MAX) { evPerdus++; return }
        const o = ((evDebut + evNombre) % EV_MAX) * 4
        evTampon[o] = code; evTampon[o + 1] = a; evTampon[o + 2] = b; evTampon[o + 3] = c
        evNombre++
    }

    // première rencontre de la partie : une fois par bit d'astuce, jamais dans une partie pilotée ; le jeu regarde
    // ensuite le bit dans la sauvegarde
    function noterRencontre(bit: number, type: number, i: number): void {
        if (estPilote || ((rencontres >> bit) & 1) != 0) return
        rencontres |= 1 << bit
        signaler(EV_RENCONTRE, bit, type, i)
    }

    export function lancerPartie(modeJeu: ModeJeu, secteur: number, graine: number): void {
        modePartie = modeJeu; secteurActuel = secteur; vagueActuelle = 1; grainePartie = graine == 0 ? 1 : graine
        viderTerrain()
        motif = 0; nibble = 0; enHuitBits = Vagues.huitBits(modeJeu, secteur)
        blocage = 0; comboActuel = 0; palierActuel = 0; fenetreRestante = 0; bascules = 0
        pointsActuels = 0; anneauxActuels = Valeurs.ANNEAUX_MAX; fuites = 0; ratages = 0; impactsTotal = 0; comboMax = 0
        fuiteY = Valeurs.FUITE_Y; alerteY = Valeurs.ALERTE_Y; visibleY = Valeurs.VISIBLE_Y
        arretFenetre = 0; resteFenetre = 0; estPilote = false; ralentiRestantMs = 0; autobitRestantMs = 0
        rencontres = 0; porteurAttendu = false; liberes = 0
        vagueActive = false; finVagueSignalee = true; totalVague = 0
        apparus = 0; pareFeuActif = false; sondesActives = false
        evDebut = 0; evNombre = 0; evPerdus = 0
    }

    // tutoriel : 72 et 50 ; jeu : 80 et 58 (lancerPartie remet les valeurs du jeu)
    export function reglerLignes(yFuite: number, yAlerte: number): void { fuiteY = yFuite; alerteY = yAlerte }
    // y à partir duquel un paquet compte comme visible (jeu : 8 = Valeurs.VISIBLE_Y ; tutoriel : 21, sous la bande de
    // texte ; lancerPartie remet 8)
    export function reglerVisibleY(y: number): void { visibleY = y }

    // ---- générateur de vagues

    function motifDe(t: number, v: number, a: number, impacts: number): number {
        if (t == Paquet.Miroir) return Valeurs.MIROIR_MAX - v             // 15 - n, toujours sur 4 bits
        if (t == Paquet.Xor) return v ^ a
        if (t == Paquet.Double && impacts > 0) return a                   // d'abord la valeur, puis valeur2
        return v
    }

    function bitsDifferents(a: number, b: number): number {
        let x = a ^ b, n = 0
        while (x) { n += x & 1; x >>= 1 }
        return n
    }

    // valeur au hasard dans une classe (d'abord la valeur, puis valeur2) ; pour N4, de bas à haut selon la vague
    function tirerAuSort(classe: number, bas: number, haut: number): void {
        gType = CLASSE_TYPE[classe]; gValeur2 = 0
        gValeur = generateur.entre(classe == 0 ? bas : CLASSE_MIN[classe],
            classe == 0 ? haut : classe == 1 ? gMax8 : CLASSE_MAX[classe])
        if (classe == 4) {                                              // deux valeurs différentes
            gValeur2 = generateur.entre(0, Valeurs.DOUBLE_MAX - 1)
            if (gValeur2 >= gValeur) gValeur2++
        } else if (classe == 5) {                                       // valeur ^ valeur2 ne doit pas donner 0
            gValeur2 = generateur.entre(1, Valeurs.XOR_MAX)
            if (gValeur2 == gValeur) gValeur2 = gValeur2 % Valeurs.XOR_MAX + 1
        } else if (classe == 6) { gIndex = gValeur; gValeur = Vagues.VALEURS_COUPE[gIndex] }
    }

    // « +1 » dans les valeurs permises de la classe, sans tirer au hasard (pour corriger une valeur interdite)
    function augmenter(classe: number, bas: number, haut: number): void {
        const a = classe == 0 ? bas : CLASSE_MIN[classe],
            b = classe == 0 ? haut : classe == 1 ? gMax8 : CLASSE_MAX[classe]
        if (classe == 6) { gIndex = gIndex >= b ? a : gIndex + 1; gValeur = Vagues.VALEURS_COUPE[gIndex]; return }
        gValeur = gValeur >= b ? a : gValeur + 1
        if (gValeur == gValeur2 && (classe == 4 || classe == 5)) gValeur = gValeur >= b ? a : gValeur + 1
    }

    function choisirClasse(r: number, parts: number[], n: number): number {
        let classe = 0, cumul = parts[0]
        while (classe < n - 1 && r >= cumul) { classe++; cumul += parts[classe] }
        return classe
    }

    // Règles strictes : au plus un zéro par dizaine commencée de paquets normaux ; jamais deux fois de suite le même
    // motif attendu. Règle souple : jamais trois grands sauts de suite (4 bits différents, ou 7 et plus en 8 bits) ; on
    // tire une seule fois à nouveau, puis on accepte.
    function estInterdit(normal: boolean, souple: boolean): boolean {
        if (normal && gValeur == 0 && gZeros + 1 > ((gNormaux + 10) / 10 | 0)) return true
        const r = motifDe(gType, gValeur, gValeur2, 0)
        return r == gAvant
            || (souple && gAvant >= 0 && gSerie >= 2 && bitsDifferents(r, gAvant) >= (enHuitBits ? 7 : 4))
    }

    function atoutEnPosition(d: Vagues.DonneesVague, position: number): number {
        return d.atouts[1] == position ? d.atouts[0] : d.atouts[3] == position ? d.atouts[2] : 0
    }

    // Toute la vague au début de la vague : (1) type, (2) valeur, (3) un nouveau tirage si une règle n'est pas tenue,
    // puis correction, (4) couloir, (5) valeur d'un atout. Le nombre de tirages au hasard dépend seulement de la graine
    // (jamais du joueur ni des astuces déjà vues) : la même graine donne toujours la même vague. Paires : chaque
    // Valeurs.PAIRE_CHAQUE-ième apparition emmène le paquet suivant comme deuxième paquet : toujours normal (N4 ou N8
    // selon le mode, sans tirer le type), dans un couloir à au moins PAIRE_ECART_COULOIRS du premier ; jamais à la
    // place d'un atout. multiples16 plus grand que 0 (première vague à 8 bits) : les multiples16 premiers paquets N8
    // sont des multiples de 16.
    function preparerVague(d: Vagues.DonneesVague, graine: number, paires: boolean, multiples16: number): void {
        generateur = new Hasard.Generateur(graine)
        const bas = d.vmin, haut = Math.min(d.vmax, Valeurs.MIROIR_MAX)
        gMax8 = Math.min(d.vmax, Valeurs.N8_MAX)
        let dernierCouloir = (graine & 0xffff) % Valeurs.COULOIRS, groupes = 0, deuxieme = false, n8 = 0
        gAvant = -1; gSerie = 0; gZeros = 0; gNormaux = 0
        totalVague = Math.min(d.nombre, Valeurs.NOMBRE_MAX)
        for (let j = 0; j < totalVague; j++) {
            const atout = deuxieme ? 0 : atoutEnPosition(d, j + 1)
            const classe = deuxieme ? (enHuitBits ? 1 : 0) : choisirClasse(generateur.entre(0, 99), d.parts, 7)
            tirerAuSort(classe, bas, haut)
            if (atout == 0) {
                const normal = classe <= 1
                if (estInterdit(normal, true)) tirerAuSort(classe, bas, haut)
                for (let g = 0; g < 300 && estInterdit(normal, false); g++) augmenter(classe, bas, haut)
                if (classe == 1 && n8++ < multiples16) {
                    gValeur &= 0xf0 // 16, 32, 48 … (la classe 1 commence à 16)
                    // toujours pas deux fois le même motif
                    if (gValeur == gAvant) gValeur = gValeur + 16 > gMax8 ? 16 : gValeur + 16
                }
                if (normal) { gNormaux++; if (gValeur == 0) gZeros++ }
            }
            sPaire[j] = deuxieme ? 1 : 0
            if (deuxieme) { // un couloir à au moins PAIRE_ECART_COULOIRS du premier
                let n = 0
                for (let l = 0; l < Valeurs.COULOIRS; l++) {
                    if (Math.abs(l - dernierCouloir) >= Valeurs.PAIRE_ECART_COULOIRS) n++
                }
                let k = generateur.entre(0, n - 1)
                for (let l = 0; l < Valeurs.COULOIRS; l++) {
                    if (Math.abs(l - dernierCouloir) >= Valeurs.PAIRE_ECART_COULOIRS) {
                        if (k == 0) { dernierCouloir = l; break }
                        k--
                    }
                }
                deuxieme = false
            } else {
                dernierCouloir = (dernierCouloir + 1 + generateur.entre(0, Valeurs.COULOIRS - 2)) % Valeurs.COULOIRS
                groupes++
                deuxieme = paires && groupes % Valeurs.PAIRE_CHAQUE == 0
                    && j + 1 < totalVague && atoutEnPosition(d, j + 2) == 0
            }
            if (atout != 0) {
                gType = atout; gValeur2 = 0; gValeur = generateur.entre(Valeurs.ATOUT_MIN, Valeurs.ATOUT_MAX)
                for (let g = 0; g < 20 && gValeur == gAvant; g++) augmenter(7, 0, 0)
            }
            const r = motifDe(gType, gValeur, gValeur2, 0)
            if (gAvant >= 0) gSerie = bitsDifferents(r, gAvant) >= (enHuitBits ? 7 : 4) ? gSerie + 1 : 0
            gAvant = r
            sType[j] = gType; sValeur[j] = gValeur; sValeur2[j] = gValeur2; sCouloir[j] = dernierCouloir
        }
    }

    function commencerVague(d: Vagues.DonneesVague, graine: number, paires: boolean, multiples16: number): void {
        preparerVague(d, graine, paires, multiples16)
        apparus = 0; attenteApparition = 0; seuilApparition = Valeurs.PREMIERE_APPARITION_MS * 100
        intervalleVague = d.intervalle; vitesseVague = d.v
        fuites = 0; ratages = 0; vagueActive = !estPilote
        finVagueSignalee = false; pareFeuActif = false; sondesActives = false
        arretFenetre = 2 // la fenêtre du combo attend le premier paquet visible
        porteurAttendu = enHuitBits && ((rencontres >> Valeurs.ASTUCE_8BITS) & 1) == 0
    }

    // vague de la campagne (graine venant de Vagues) ; en passant au mode 8 bits, le motif et le nibble repartent de 0
    export function lancerVague(secteur: number, vague: number): void {
        secteurActuel = secteur; vagueActuelle = vague
        const e = Vagues.huitBits(modePartie, secteur)
        if (e != enHuitBits) { enHuitBits = e; motif = 0; nibble = 0 }
        // paires de 1.4 à 3.6 ; la première vague à 8 bits (4.1) commence ses paquets N8 par des multiples de 16
        const premiere8 = e && vague == 1 && !Vagues.huitBits(modePartie, secteur - 1)
        const numero = (secteur - 1) * Valeurs.VAGUES_PAR_SECTEUR + vague
        commencerVague(Vagues.vagueCampagne(secteur, vague), Vagues.graineVague(secteur, vague),
            numero >= Valeurs.PAIRE_VAGUE_MIN && numero <= Valeurs.PAIRE_VAGUE_MAX,
            premiere8 ? Valeurs.N8_RONDS_DEBUT : 0)
    }

    export function lancerVagueInfinie(w: number): void {
        vagueActuelle = w
        if (!enHuitBits) { enHuitBits = true; motif = 0; nibble = 0 }
        commencerVague(Vagues.vagueInfinie(w), Vagues.graineVagueInfinie(grainePartie, w),
            w >= Valeurs.PAIRE_INFINI_MIN, 0)
    }

    // ---- pare-feu

    // campagne : secteur 1 à 5 ; mode infini : secteur = numéro j du pare-feu (vague / 5) ; couche 1 ou 2
    export function lancerPareFeu(secteur: number, couche: number): void {
        const infini = modePartie == ModeJeu.Infini
        const d = infini ? Vagues.pareFeuInfini(secteur) : Vagues.pareFeu(secteur)
        numeroPareFeu = secteur
        if (!infini) secteurActuel = secteur
        generateurCouche1 = new Hasard.Generateur(infini ? Vagues.grainePareFeuInfini(grainePartie, secteur, 1)
            : Vagues.grainePareFeu(secteur, 1))
        generateurCouche2 = new Hasard.Generateur(infini ? Vagues.grainePareFeuInfini(grainePartie, secteur, 2)
            : Vagues.grainePareFeu(secteur, 2))
        totalBriques = Math.min(d.k, Valeurs.BRIQUES_MAX); nbCouches = d.couches; vitesseCouche2 = d.vitesse10C2
        vitessePareFeu10 = couche >= 2 ? d.vitesse10C2 : d.vitesse10
        sondesActives = d.sondes
        sondesMax = infini && secteur >= Valeurs.INFINI_PAREFEU_VITE_J ? Valeurs.SONDES_MAX_INFINI : Valeurs.SONDES_MAX
        vitesseSonde = infini ? Vagues.vagueInfinie(Valeurs.INFINI_PAREFEU_CHAQUE * secteur).v
            : Vagues.vagueCampagne(secteur, Valeurs.VAGUES_PAR_SECTEUR).v
        attenteSonde = 0; couloirSonde = 0
        for (let k = 0; k < 5; k++) partsPareFeu[k] = d.partsTypes[k]
        fuites = 0; ratages = 0
        vagueActive = false
        pareFeuActif = true
        preparerCouche(couche)
    }

    // briques d'une couche : types selon les parts (N4 N8 H M X), valeurs N4 de 1 à 15, jamais deux fois de suite le
    // même motif attendu
    function preparerCouche(couche: number): void {
        numeroCouche = couche
        generateur = couche >= 2 ? generateurCouche2 : generateurCouche1
        gMax8 = Valeurs.N8_MAX // briques N8 du pare-feu : de 16 à 255
        let avant = -1
        for (let s = 0; s < Valeurs.BRIQUES_MAX; s++) {
            bIntacte[s] = 0
            if (s >= totalBriques) continue
            const k = choisirClasse(generateur.entre(0, 99), partsPareFeu, 5)
            const classe = k == 4 ? 5 : k                                  // X est la classe 5 dans tirerAuSort()
            tirerAuSort(classe, 1, Valeurs.MIROIR_MAX)
            for (let g = 0; g < 300 && motifDe(gType, gValeur, gValeur2, 0) == avant; g++) {
                augmenter(classe, 1, Valeurs.MIROIR_MAX)
            }
            avant = motifDe(gType, gValeur, gValeur2, 0)
            bType[s] = gType; bValeur[s] = gValeur; bValeur2[s] = gValeur2; bIntacte[s] = 1
        }
        briqueEnCours = 0
        pareFeuYq = Valeurs.PAREFEU_Y0 * Q
    }

    function chercherBriqueActive(): void {
        briqueEnCours = 0
        while (briqueEnCours < totalBriques && !bIntacte[briqueEnCours]) briqueEnCours++
    }

    // le mur a touché le noyau : les briques qui restent sont mélangées (au hasard, mais toujours pareil pour la même
    // graine), le mur repart à y 10, la brique active est celle de gauche
    function melangerBriques(): void {
        let n = 0
        for (let s = 0; s < totalBriques; s++) if (bIntacte[s]) temp[n++] = s
        for (let k = n - 1; k > 0; k--) {
            const s = temp[k], q = temp[generateur.entre(0, k)]
            const t = bType[s], v = bValeur[s], a = bValeur2[s]
            bType[s] = bType[q]; bValeur[s] = bValeur[q]; bValeur2[s] = bValeur2[q]
            bType[q] = t; bValeur[q] = v; bValeur2[q] = a
        }
        pareFeuYq = Valeurs.PAREFEU_Y0 * Q
        chercherBriqueActive()
    }

    function finirPareFeu(): void {
        pareFeuActif = false; sondesActives = false
        const infini = modePartie == ModeJeu.Infini
        const bonus = infini
            ? Valeurs.INFINI_PAREFEU_BASE + Valeurs.INFINI_PAREFEU_PAR * Valeurs.INFINI_PAREFEU_CHAQUE * numeroPareFeu
            : Valeurs.PAREFEU_PAR_SECTEUR * secteurActuel
        const bonusSysteme = !infini && secteurActuel >= Valeurs.SECTEURS ? Valeurs.BONUS_SYSTEME : 0
        ajouterPoints(bonus + bonusSysteme)
        anneauxActuels = Valeurs.ANNEAUX_MAX
        arretFenetre = 1 // la fenêtre du combo s'arrête jusqu'à la vague suivante
        let retires = 0                                                     // les sondes disparaissent avec le mur
        for (let i = 0; i < N; i++) if (pType[i] != Paquet.Aucun) { retirerPaquet(i); retires++ }
        signaler(EV_PAREFEU_TOMBE, bonus, bonusSysteme, retires)
    }

    function ajouterSonde(): void {
        let n = 0
        for (let i = 0; i < N; i++) if (pType[i] != Paquet.Aucun && (pMarques[i] & M_SONDE)) n++
        const v = generateur.entre(Valeurs.ATOUT_MIN, Valeurs.ATOUT_MAX)    // valeurs des sondes : 1 à 15
        let ln = (couloirSonde + 1 + generateur.entre(0, Valeurs.COULOIRS - 2)) % Valeurs.COULOIRS
        if (n >= sondesMax) return
        for (let k = 0; k < Valeurs.COULOIRS && estCouloirOccupe(ln, Valeurs.APPARITION_Y * Q, -1); k++) {
            ln = (ln + 1) % Valeurs.COULOIRS
        }
        if (estCouloirOccupe(ln, Valeurs.APPARITION_Y * Q, -1)) return
        const i = poser(Paquet.Normal, v, 0, ln, vitesseSonde, SANS_ARRET, M_SONDE)
        if (i < 0) return
        couloirSonde = ln
        signaler(EV_SONDE, i, v, ln)
    }

    // ---- places des paquets

    function retirerPaquet(i: number): void { pType[i] = Paquet.Aucun; liberes |= 1 << i }

    // une place libre, si possible pas une place libérée pendant ce pas (son couloir et son y restent lisibles pour les
    // événements) ; -1 s'il n'y en a pas
    function placeLibre(): number {
        let autre = -1
        for (let i = 0; i < N; i++) {
            if (pType[i] == Paquet.Aucun) {
                if (((liberes >> i) & 1) == 0) return i
                if (autre < 0) autre = i
            }
        }
        return autre
    }

    // vrai si un autre paquet de ce couloir est à moins de ECART_COULOIR_MIN_PX pixels
    function estCouloirOccupe(ln: number, yq: number, sauf: number): boolean {
        for (let i = 0; i < N; i++) {
            if (i == sauf || pType[i] == Paquet.Aucun || pCouloir[i] != ln) continue
            const dy = pYq[i] - yq
            if (dy < Valeurs.ECART_COULOIR_MIN_PX * Q && dy > -Valeurs.ECART_COULOIR_MIN_PX * Q) return true
        }
        return false
    }

    function poser(type: number, valeur: number, valeur2: number, ln: number, v: number, arretY: number,
        marques: number): number {
        const i = placeLibre()
        if (i < 0) return -1
        pType[i] = type; pValeur[i] = valeur; pValeur2[i] = valeur2
        pCouloir[i] = ln; pYq[i] = Valeurs.APPARITION_Y * Q; pV[i] = v
        pImpacts[i] = 0; pMarques[i] = marques; pArret[i] = arretY
        return i
    }

    // tutoriel et intro : pose un paquet à y -2. arretY : il descend jusqu'à ce y et y reste (-1000 = il ne s'arrête
    // pas). Rend son numéro, ou -1.
    export function ajouterPaquet(type: number, valeur: number, valeur2: number, ln: number, v: number,
        arretY: number): number {
        const i = poser(type, valeur, valeur2, ln, v, arretY, estPilote ? M_VISIBLE : 0)
        if (i >= 0) signaler(EV_APPARITION, i, type, valeur)
        return i
    }
    export function reglerArret(i: number, y: number): void { if (i >= 0 && i < N) pArret[i] = y }
    // tutoriel : met le paquet i à y pixels ; au-dessus du y visible, il est caché (pas une cible) jusqu'à ce
    // qu'il descende assez
    export function reglerYPaquet(i: number, y: number): void {
        if (i < 0 || i >= N) return
        pYq[i] = y * Q
        if (y >= visibleY) pMarques[i] |= M_VISIBLE; else pMarques[i] &= ~M_VISIBLE
    }
    // tutoriel : le combo repart de 0 quand une étape est (re)construite (pas de bulle « x2 » dans les étapes 1 à 5)
    export function effacerCombo(): void { comboActuel = 0; palierActuel = 0; fenetreRestante = 0 }
    export function reglerMotif(p: number): void { motif = p & (enHuitBits ? 255 : 15) }
    export function reglerAnneaux(n: number): void { anneauxActuels = Math.max(0, Math.min(Valeurs.ANNEAUX_MAX, n)) }
    export function viderTerrain(): void {
        for (let i = 0; i < N; i++) { pType[i] = Paquet.Aucun; pArret[i] = SANS_ARRET }
    }
    // pilote : pas de vagues, pas d'EV_RENCONTRE (tutoriel, intro)
    export function reglerPilote(pilote: boolean): void { estPilote = pilote; if (pilote) vagueActive = false }

    // ---- règles

    // motif attendu par une cible : le seul endroit où se décide la règle d'impact
    export function motifAttendu(i: number): number {
        if (i == CIBLE_PAREFEU) return motifDe(bType[briqueEnCours], bValeur[briqueEnCours], bValeur2[briqueEnCours], 0)
        return motifDe(pType[i], pValeur[i], pValeur2[i], pImpacts[i])
    }

    // objet visible le plus bas (le plus grand y ; à égalité, le plus petit couloir ; un paquet passe avant le mur) ;
    // compatible : seulement si motifAttendu() == motif
    function plusBas(compatible: boolean): number {
        let cible = -1, cibleY = -100000, cibleCouloir = 99
        for (let i = 0; i < N; i++) {
            if (pType[i] == Paquet.Aucun || (pMarques[i] & M_VISIBLE) == 0
                || (compatible && motifAttendu(i) != motif)) continue
            const y = pYq[i]
            if (y > cibleY || (y == cibleY && pCouloir[i] < cibleCouloir)) {
                cible = i; cibleY = y; cibleCouloir = pCouloir[i]
            }
        }
        if (pareFeuActif && briqueEnCours < totalBriques
            && (!compatible || motifAttendu(CIBLE_PAREFEU) == motif) && pareFeuYq > cibleY) {
            cible = CIBLE_PAREFEU
        }
        return cible
    }
    // numéro de la cible ou -1 (le plus bas = le plus grand y ; à égalité, le plus petit couloir) ; CIBLE_PAREFEU =
    // brique active du pare-feu
    export function ciblePlusBasse(): number { return plusBas(true) }

    // Points de base selon le type de Paquet (POINTS_NORMAL, _HEX, _MIROIR, _DOUBLE, _XOR, _COUPE, POINTS_ATOUT trois
    // fois, POINTS_BRIQUE ; un programme de test compare chaque valeur avec Valeurs) : Aucun 0, Normal 10, Hex 15,
    // Miroir 20, Double 15, Xor 25, Coupe 20, Iem, Ralenti et Autobit 10, PareFeu 50, Sonde 10
    const POINTS_DU_TYPE = hex`000a0f140f19140a0a0a320a`

    function palierDe(c: number): number {
        let t = 0
        for (let k = 0; k < Valeurs.PALIERS_COMBO.length; k++) if (c >= Valeurs.PALIERS_COMBO[k]) t = k + 1
        return t
    }

    function ajouterPoints(p: number): void { pointsActuels = Math.min(Valeurs.POINTS_MAX, pointsActuels + p) }

    // Touche A (les tests l'appellent aussi directement) : impact, raté (blocage de 500 ms) ou refus
    // (aucun paquet visible)
    export function envoyerRayon(): void {
        if (!pareFeuActif && nombreVisibles() == 0) { signaler(EV_REFUS, 0, 0, 0); return }
        const t = ciblePlusBasse()
        if (t < 0) {
            // les bascules depuis le dernier impact restent comptées
            blocage = Valeurs.BLOCAGE_MS; comboActuel = 0; palierActuel = 0; fenetreRestante = 0; ratages++
            if (pareFeuActif) pareFeuYq += Valeurs.PAREFEU_DESCENTE_PX * Q
            signaler(EV_RATAGE, 0, 0, 0)
            noterRencontre(Valeurs.ASTUCE_BLOCAGE, 0, -1)
            return
        }
        const bonus = bascules == 1 ? Valeurs.BONUS_BIT : 0                // exactement une bascule
        const nbBascules = bascules
        bascules = 0
        comboActuel++; impactsTotal++
        if (comboActuel > comboMax) comboMax = comboActuel
        const nouveauPalier = palierDe(comboActuel)
        if (nouveauPalier > palierActuel) signaler(EV_PALIER, nouveauPalier, 0, 0)
        palierActuel = nouveauPalier
        fenetreRestante = Valeurs.FENETRE_COMBO_MS; resteFenetre = 0
        const typeCible = t == CIBLE_PAREFEU ? Paquet.Brique : pType[t]
        const pts = (POINTS_DU_TYPE[typeCible] + bonus) * (palierActuel + 1)
        ajouterPoints(pts)
        if (t == CIBLE_PAREFEU) {
            bIntacte[briqueEnCours] = 0
            // jamais plus haut que y 10
            pareFeuYq = Math.max(Valeurs.PAREFEU_Y0 * Q, pareFeuYq - Valeurs.PAREFEU_RECUL_PX * Q)
            signaler(EV_BRIQUE, briqueEnCours, pts, nbBascules)
            chercherBriqueActive()
            if (briqueEnCours >= totalBriques) {
                if (numeroCouche < nbCouches) {
                    vitessePareFeu10 = vitesseCouche2
                    preparerCouche(numeroCouche + 1)
                    signaler(EV_COUCHE, numeroCouche, 0, 0)
                } else finirPareFeu()
            }
            return
        }
        signaler(EV_IMPACT, t, pts, nbBascules)
        // reste et attend maintenant valeur2
        if (typeCible == Paquet.Double && pImpacts[t] == 0) { pImpacts[t] = 1; return }
        pImpacts[t]++
        retirerPaquet(t)
        if (typeCible == Paquet.Coupe) couper(t)
        else if (typeCible == Paquet.Iem) {
            let masque = 0 // tous les paquets disparaissent, +10 chacun, sans combo
            for (let i = 0; i < N; i++) {
                if (pType[i] != Paquet.Aucun) {
                    retirerPaquet(i); masque |= 1 << i; ajouterPoints(Valeurs.POINTS_IEM_CHACUN)
                }
            }
            signaler(EV_ATOUT, typeCible, t, masque)
        } else if (typeCible == Paquet.Ralenti) {
            ralentiRestantMs = Valeurs.RALENTI_MS; signaler(EV_ATOUT, typeCible, t, 0)
        } else if (typeCible == Paquet.Autobit) {
            autobitRestantMs = Valeurs.AUTOBIT_MS; signaler(EV_ATOUT, typeCible, t, 0)
        }
    }

    // Enfants d'un paquet qui se coupe : haut = le bit le plus fort, à gauche ; bas = le reste, à droite. Couloir
    // occupé -> le prochain couloir libre dans la même direction ; aucun -> pas d'enfant. Une seule place libre ->
    // seulement l'enfant bas ; aucune -> pas d'enfant.
    function couper(t: number): void {
        const v = pValeur[t], ln = pCouloir[t], y = pYq[t]
        let haut = 8
        while ((v & haut) == 0) haut >>= 1
        let libres = 0
        for (let i = 0; i < N; i++) if (pType[i] == Paquet.Aucun && ((liberes >> i) & 1) == 0) libres++
        let iHaut = -1, iBas = -1
        if (libres >= 2) iHaut = ajouterEnfant(haut, ln == 0 ? 0 : ln - 1, -1, t)
        if (libres >= 1) iBas = ajouterEnfant(v - haut, ln == Valeurs.COULOIRS - 1 ? ln : ln + 1, 1, t)
        signaler(EV_COUPE, t, iHaut, iBas)
    }

    function ajouterEnfant(valeur: number, ln: number, sens: number, parent: number): number {
        while (ln >= 0 && ln < Valeurs.COULOIRS && estCouloirOccupe(ln, pYq[parent], parent)) ln += sens
        if (ln < 0 || ln >= Valeurs.COULOIRS) return -1
        const i = poser(Paquet.Normal, valeur, 0, ln, pV[parent], SANS_ARRET, M_VISIBLE | M_ENFANT)
        if (i >= 0) pYq[i] = pYq[parent]
        return i
    }

    // bits bloqués par l'autobit : la case 8 (4 bits) ou tout le nibble du haut (8 bits)
    function masqueVerrou(): number { return autobitRestantMs > 0 ? (enHuitBits ? 0xf0 : 8) : 0 }

    // bascule un bit du nibble actif (bit = 8, 4, 2 ou 1) ; un bit tenu par l'autobit est refusé (pas de bascule)
    export function basculer(bit: number): void {
        const b = enHuitBits && nibble == 1 ? bit << 4 : bit
        if (b & masqueVerrou()) { signaler(EV_REFUS, 1, b, 0); return }
        motif ^= b; bascules++
        signaler(EV_BIT, b, (motif & b) != 0 ? 1 : 0, motif)
    }
    // B en mode 4 bits : tout éteint, compte pour 4 bascules ; rien à éteindre -> rien ne se passe
    export function effacerBits(): void {
        const garde = masqueVerrou()
        if ((motif & ~garde) == 0) return
        const ch = motif & ~garde
        motif &= garde; bascules += Valeurs.BASCULES_EFFACER_4BITS
        signaler(EV_BIT, ch, 0, motif)
    }
    // B en mode 8 bits : l'autre nibble, compte pour 0 bascule
    export function changerNibble(): void {
        nibble = 1 - nibble; bascules += Valeurs.BASCULES_NIBBLE; signaler(EV_NIBBLE, nibble, 0, 0)
    }

    // un pas fixe : ms = 10 ; appuyees = bits des touches (seulement dans le premier pas d'une image) ; vitessePct est
    // la vitesse en pour cent (normale : 100)
    export function avancer(ms: number, appuyees: number, vitessePct: number): void {
        liberes = 0
        // d'abord les horloges en vrai temps : après un raté au pas k, A marche de nouveau au pas k + 50 (500 ms)
        if (blocage > 0) blocage = Math.max(0, blocage - ms)
        // le pare-feu descend : la fenêtre avance de nouveau
        if (arretFenetre != 0 && pareFeuActif && ms > 0 && vitessePct > 0) arretFenetre = 0
        // seulement avec une cible visible
        if (fenetreRestante > 0 && arretFenetre == 0 && (pareFeuActif || nombreVisibles() > 0)) {
            resteFenetre += ms * vitessePct
            const d = Math.idiv(resteFenetre, 100)
            resteFenetre -= d * 100; fenetreRestante -= d
            if (fenetreRestante <= 0) { fenetreRestante = 0; comboActuel = 0; palierActuel = 0 } // sans bruit
        }
        if (ralentiRestantMs > 0) {
            ralentiRestantMs = Math.max(0, ralentiRestantMs - ms)
            if (ralentiRestantMs == 0) signaler(EV_FIN_ATOUT, Paquet.Ralenti, 0, 0)
        }
        if (autobitRestantMs > 0) {
            autobitRestantMs = Math.max(0, autobitRestantMs - ms)
            if (autobitRestantMs == 0) signaler(EV_FIN_ATOUT, Paquet.Autobit, 0, 0)
        }
        if (appuyees) {
            if (appuyees & Touches.GAUCHE) basculer(8)
            if (appuyees & Touches.HAUT) basculer(4)
            if (appuyees & Touches.BAS) basculer(2)
            if (appuyees & Touches.DROITE) basculer(1)
            if (appuyees & Touches.B) { if (enHuitBits) changerNibble(); else effacerBits() }
            if ((appuyees & Touches.A) && blocage == 0) envoyerRayon()   // un A pendant le blocage est perdu
        }
        // les paquets descendent (un paquet arrêté reste à son arretY et clignote encore dans la zone d'alerte)
        const visibleQ = visibleY * Q, alerteQ = alerteY * Q,
            fuiteQ = fuiteY * Q, facteur10 = Math.idiv(ms * vitessePct, 10)
        for (let i = 0; i < N; i++) {
            const t = pType[i]
            if (t == Paquet.Aucun) continue
            const oy = pYq[i], arret = pArret[i] * Q
            let ny = oy + pV[i] * facteur10
            if (arret > SANS_ARRET * Q && ny >= arret) ny = Math.max(oy, arret)
            pYq[i] = ny
            const f = pMarques[i]
            if ((f & M_VISIBLE) == 0 && ny >= visibleQ) {
                pMarques[i] |= M_VISIBLE
                if (arretFenetre == 2) arretFenetre = 0 // premier paquet visible : la fenêtre du combo avance
                const astuce = ASTUCE_DU_TYPE[t]
                if (astuce != 255) noterRencontre(astuce, t, i)
                if (f & M_PORTEUR) noterRencontre(Valeurs.ASTUCE_8BITS, t, i)
            }
            if ((f & M_ALERTE) == 0 && ny >= alerteQ) { pMarques[i] |= M_ALERTE; signaler(EV_ALERTE, i, 0, 0) }
            if (ny >= fuiteQ) {
                retirerPaquet(i)
                // un atout ne coûte pas d'anneau
                if (t >= Paquet.Iem && t <= Paquet.Autobit) signaler(EV_ATOUT_PERDU, i, t, 0)
                else perdreAnneau(i)
            }
        }
        // le pare-feu descend ; une sonde toutes les 4 s (au même rythme que la descente)
        if (pareFeuActif) {
            pareFeuYq += Math.idiv(vitessePareFeu10 * facteur10, 10)
            if (pareFeuYq >= fuiteQ) {
                signaler(EV_PAREFEU_FUITE, 0, 0, 0)
                melangerBriques()
                perdreAnneau(-1)
            }
            if (sondesActives) {
                attenteSonde += ms * vitessePct
                if (attenteSonde >= Valeurs.SONDE_MS * 100) { attenteSonde -= Valeurs.SONDE_MS * 100; ajouterSonde() }
            }
        }
        // apparition de la suite de la vague (la première après 600 ms, puis à chaque intervalle) ; un couloir occupé
        // ou plus de place libre : on attend
        if (vagueActive && apparus < totalVague) {
            attenteApparition += ms * vitessePct
            if (attenteApparition >= seuilApparition
                && !estCouloirOccupe(sCouloir[apparus], Valeurs.APPARITION_Y * Q, -1)) {
                const j = apparus
                const i = poser(sType[j], sValeur[j], sValeur2[j], sCouloir[j], vitesseVague, SANS_ARRET,
                    porteurAttendu && j == 0 ? M_PORTEUR : 0)
                if (i >= 0) {
                    apparus++
                    attenteApparition -= seuilApparition; seuilApparition = intervalleVague * 100
                    signaler(EV_APPARITION, i, sType[j], sValeur[j])
                    if (apparus < totalVague && sPaire[apparus]) ajouterDeuxieme(j)
                }
            }
        }
        if (vagueActive && !finVagueSignalee && apparus >= totalVague && nombre() == 0) {
            finVagueSignalee = true
            arretFenetre = 1 // la fenêtre du combo s'arrête jusqu'à la prochaine cible
            // bonus de la vague et anneau regagné : les règles comptent chaque point, le jeu les montre seulement
            let bonus = 0
            if (fuites == 0) {
                const infini = modePartie == ModeJeu.Infini
                bonus = infini ? Valeurs.INFINI_VAGUE_BASE + Valeurs.INFINI_VAGUE_PAR * vagueActuelle
                    : Valeurs.NICKEL_PAR_SECTEUR * secteurActuel
                if (ratages == 0) bonus += infini ? Valeurs.INFINI_PARFAIT : Valeurs.PARFAIT_PAR_SECTEUR * secteurActuel
                anneauxActuels = Math.min(Valeurs.ANNEAUX_MAX, anneauxActuels + 1)
                ajouterPoints(bonus)
            }
            signaler(EV_VAGUE_FINIE, fuites, ratages, bonus)
        }
        // autobit : les bits bloqués suivent le motif attendu par le paquet le plus bas ou la brique active (ce ne sont
        // pas des bascules)
        const masque = masqueVerrou()
        if (masque) {
            const cibleAutobit = plusBas(false)
            if (cibleAutobit >= 0) {
                const motif2 = (motif & ~masque) | (motifAttendu(cibleAutobit) & masque)
                if (motif2 != motif) {
                    const ch = motif2 ^ motif; motif = motif2
                    signaler(EV_BIT, ch, (motif & ch) != 0 ? 1 : 0, motif)
                }
            }
        }
    }

    // Deuxième paquet d'une paire : à la même hauteur que le paquet j, dans son couloir ou dans le prochain couloir
    // libre à au moins PAIRE_ECART_COULOIRS de j. Pas de couloir libre ou plus de place libre : il est laissé de côté,
    // la vague continue sans lui.
    function ajouterDeuxieme(j: number): void {
        const k = apparus
        apparus++
        for (let n = 0; n < Valeurs.COULOIRS; n++) {
            const ln = (sCouloir[k] + n) % Valeurs.COULOIRS
            if (Math.abs(ln - sCouloir[j]) < Valeurs.PAIRE_ECART_COULOIRS
                || estCouloirOccupe(ln, Valeurs.APPARITION_Y * Q, -1)) continue
            const i = poser(sType[k], sValeur[k], sValeur2[k], ln, vitesseVague, SANS_ARRET, 0)
            if (i >= 0) signaler(EV_APPARITION, i, sType[k], sValeur[k])
            return
        }
    }

    function perdreAnneau(i: number): void {
        comboActuel = 0; palierActuel = 0; fenetreRestante = 0; fuites++
        const avant = anneauxActuels
        if (!Valeurs.SANS_PERTE_ANNEAU && anneauxActuels > 0) anneauxActuels--
        signaler(EV_FUITE, i, anneauxActuels, 0)
        noterRencontre(Valeurs.ASTUCE_FUITE, 0, i)
        if (anneauxActuels == 0 && avant > 0) signaler(EV_NOYAU_PERDU, 0, 0, 0)
    }

    export function motifActuel(): number { return motif }
    export function nibbleActif(): number { return nibble }
    export function huitBits(): boolean { return enHuitBits }
    export function blocageMs(): number { return blocage }
    export function combo(): number { return comboActuel }
    // 0 à 4 (les points sont multipliés par palier + 1)
    export function palier(): number { return palierActuel }
    export function fenetreMs(): number { return fenetreRestante }
    export function basculesDepuisImpact(): number { return bascules }
    export function points(): number { return pointsActuels }
    export function anneaux(): number { return anneauxActuels }
    export function fuitesVague(): number { return fuites }
    export function ratagesVague(): number { return ratages }
    export function totalImpacts(): number { return impactsTotal }
    export function meilleurCombo(): number { return comboMax }
    // nombre de paquets, cachés compris (pour les parcourir : numéros 0 à Valeurs.PAQUETS_MAX - 1 avec estPresent)
    export function nombre(): number {
        let n = 0
        for (let i = 0; i < N; i++) if (pType[i] != Paquet.Aucun) n++
        return n
    }
    // nombre de paquets visibles (y >= y visible)
    export function nombreVisibles(): number {
        let n = 0
        for (let i = 0; i < N; i++) if (pType[i] != Paquet.Aucun && (pMarques[i] & M_VISIBLE) != 0) n++
        return n
    }
    // la fenêtre du combo est arrêtée (entre deux vagues, avant que le pare-feu descende ou sans cible visible)
    export function estFenetreArretee(): boolean { return arretFenetre != 0 || !(pareFeuActif || nombreVisibles() > 0) }
    export function typePaquet(i: number): number { return pType[i] }
    export function valeurPaquet(i: number): number { return pValeur[i] }
    export function valeur2Paquet(i: number): number { return pValeur2[i] }
    export function couloirPaquet(i: number): number { return pCouloir[i] }
    // pixels, arrondis vers le bas (aussi au-dessus de l'écran, où y est négatif). Math.idiv reste un nombre entier ; a
    // / b mettrait un nouveau nombre en mémoire pour chaque paquet à chaque image
    function enPx(q: number): number { return Math.idiv(q + 100 * Q, Q) - 100 }
    export function yPaquet(i: number): number { return enPx(pYq[i]) }
    export function impactsPaquet(i: number): number { return pImpacts[i] }
    export function estEnAlerte(i: number): boolean { return (pMarques[i] & M_ALERTE) != 0 }
    export function estPresent(i: number): boolean { return pType[i] != Paquet.Aucun }
    // sonde du pare-feu
    export function estSonde(i: number): boolean { return (pMarques[i] & M_SONDE) != 0 }
    export function estPareFeuActif(): boolean { return pareFeuActif }
    export function pareFeuY(): number { return enPx(pareFeuYq) }
    export function nbBriques(): number { return totalBriques }
    export function coucheActive(): number { return numeroCouche }
    export function estBriqueIntacte(i: number): boolean { return bIntacte[i] != 0 }
    export function valeurBrique(i: number): number { return bValeur[i] }
    export function typeBrique(i: number): number { return bType[i] }
    export function valeur2Brique(i: number): number { return bValeur2[i] }
    export function briqueActive(): number { return briqueEnCours }
    export function estVagueFinie(): boolean { return vagueActive && finVagueSignalee }
    export function nombreApparus(): number { return apparus }
    export function tailleVague(): number { return totalVague }
    // suite de la vague préparée (pour les tests) : champ 0 type, 1 valeur, 2 valeur2, 3 couloir, 4 paire (1 = deuxième
    // paquet d'une paire) du paquet j
    export function entreeVague(j: number, champ: number): number {
        return champ == 0 ? sType[j] : champ == 1 ? sValeur[j] : champ == 2 ? sValeur2[j]
            : champ == 3 ? sCouloir[j] : sPaire[j]
    }
    export function ralentiMs(): number { return ralentiRestantMs }
    export function autobitMs(): number { return autobitRestantMs }
    export function nombreEvenements(): number { return evNombre }
    // champ 0 code, 1 a, 2 b, 3 c de l'événement i (0 = le plus ancien)
    export function evenement(i: number, champ: number): number {
        return evTampon[((evDebut + i) % EV_MAX) * 4 + champ]
    }
    export function viderEvenements(): void { evDebut = 0; evNombre = 0 }
    export function evenementsPerdus(): number { return evPerdus }
}
