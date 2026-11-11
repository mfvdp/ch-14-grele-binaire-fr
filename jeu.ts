// Une partie : les phases, le pas fixe de 10 ms et ce que le jeu fait des événements des règles. Ce fichier est
// construit sur Regles. Réponses aux événements : bruitages (Bruitages), bandeaux et bulles (Ecran), étincelles, rayon,
// gel, secousse, cercles de l'IEM, première rencontre (bits des astuces et 1,5 s de frein). Il dessine aussi le
// terrain, le pare-feu, les paquets et la console avec Dessins, prépare les étapes du tutoriel et dessine le fond
// de l'écran titre.
//
// Ce que main.ts utilise : lancer, actualiser, dessiner, vue, resultat, arreter, objetsTest. actualiser renvoie
// Evenement.Fin quand la phase est Fin (noyau perdu ou système sauvé terminé) ; main.ts appelle alors
// Deroulement.finirPartie avec resultat().
//
// Règles de ce fichier : chaque horloge est une somme de pas de 10 ms (jamais d'images). Les touches appuyées pendant
// une image vont dans le premier pas (enAttente). A envoie un rayon seulement dans les phases Vague et PareFeu, hors du
// gel ; ailleurs et pendant le blocage, l'appui est perdu (pas gardé pour plus tard). Les flèches et B arrivent
// toujours aux règles : on peut basculer les bits pendant le blocage, le gel, la perte du noyau et les cartes. Pas de
// gel pour un impact normal. Pendant le gel et la perte du noyau, les règles sont immobiles (Regles.avancer reçoit zéro
// ms : seuls les bits changent). La secousse bouge seulement le terrain (jamais le panneau ni la console). Pas de flash
// sur tout l'écran. Un texte est créé seulement quand sa valeur change. Le seul enregistrement est
// Progression.enregistrerSecteur ; les données changées pendant la partie peuvent aussi être enregistrées
// si on l'interrompt.

namespace Jeu {
    export enum Evenement { Rien, Fin }

    // Pour Panneau (toujours le même objet, rien de nouveau n'est créé). tempsMs = horloge de la partie (elle s'arrête
    // pendant la pause), auPareFeu = la partie s'est finie à un pare-feu, pointsSecteur = points gagnés
    // dans ce secteur.
    export class Vue {
        phase: number; secteur: number; vague: number
        vagueInfinie: number; points: number; combo: number; palier: number
        fenetrePct: number; motif: number; nibble: number
        huitBits: boolean; anneaux: number; nbBriques: number; briquesRestantes: number
        ralentiMs: number; autobitMs: number; bloque: boolean; detail: number; modeJeu: number
        tempsMs: number; auPareFeu: boolean; pointsSecteur: number
        constructor() {
            this.phase = 0; this.secteur = 1; this.vague = 1
            this.vagueInfinie = 0; this.points = 0; this.combo = 0; this.palier = 0
            this.fenetrePct = 0; this.motif = 0; this.nibble = 0
            this.huitBits = false; this.anneaux = 3; this.nbBriques = 0; this.briquesRestantes = 0
            this.ralentiMs = 0; this.autobitMs = 0; this.bloque = false; this.detail = 1; this.modeJeu = 0
            this.tempsMs = 0; this.auPareFeu = false; this.pointsSecteur = 0
        }
    }

    // Fonctions du tutoriel : TutorielJeu les met ici, et le jeu les appelle après les événements des règles pendant le
    // tutoriel. apresImpact reçoit les bascules faites depuis le (re)début de l'étape ; celles faites pendant le
    // message de réussite ne comptent pas.
    export let apresImpact: (i: number, bascules: number) => void = undefined
    export let apresRatage: () => void = undefined
    export let apresFuite: () => void = undefined
    export let apresBascule: (motif: number) => void = undefined

    const PAS = Noyau.PAS_MS
    const DIRECTIONS = Touches.GAUCHE | Touches.DROITE | Touches.HAUT | Touches.BAS
    const PALIERS = ["x1", "x2", "x3", "x4", "x5"]
    const ASTUCES = ["HINT_HEX", "HINT_MIRROR", "HINT_DOUBLE", "HINT_XOR", "HINT_8BIT", "HINT_SPLIT",
        "HINT_EMP", "HINT_OVER", "HINT_AUTO", "HINT_BOSS", "HINT_JAM", "HINT_LEAK"]
    // 16 directions : cosinus x 100 en nombres de 8 bits avec signe (sinus = numéro + 12, modulo 16)
    const COSINUS16 = hex`645c472600dab9a49ca4b9da0026475c`
    // étape 6 du tutoriel : valeurs et couloirs des six paquets
    const TUTO_VALEURS = hex`090b0307050d`
    const TUTO_COULOIRS = hex`020401030500`
    // tutoriel : les bulles restent sous la bande de texte du modèle commun (y 0 à 22)
    const TUTO_BULLE_Y = 24
    // « PARFAIT ! » au-dessus du bandeau « NICKEL ! » (y 44 à 60), qui cacherait y 50
    const PARFAIT_Y = 34
    // un bandeau normal qu'on a demandé peut rester visible aussi longtemps
    const EFFACEMENT_MS = Noyau.BANDEAU_MS + 100

    const v = new Vue()
    let modeJeu = ModeJeu.FondTitre
    let enCours = false
    let secteur = 1, vague = 1, vagueInfinie = 0, detail = 1, pointsDebutSecteur = 0, auPareFeu = false
    // cadreAlarme : noyau perdu, un cadre avec le Calliope Hacker couvre le terrain
    let phase = Phase.CompteARebours, phaseMs = 0, cadreAlarme = false
    let tempsAccumule = 0, enAttente = 0, aJoue = false, numeroPas = 0, dureePartieMs = 0
    // effets (tous en ms, comptés en pas de 10 ms)
    let gelMs = 0, freinMs = 0, rayonMs = 0, rayonX = 0
    let rayonY = 0, flashMs = 0, iemMs = 0, fuiteMs = 0, fuiteX = 0
    // texte de la dernière bulle de points ; bord droit de la brique touchée, et position du paquet touché dans ce pas
    let texteBulle = "", bulleBriqueX = -1, impactX = -1, impactY = 0
    let secousseMs = 0, secousseDureeMs = 1, secousseForce = 0,
        bulleMs = 0, effacementMs = 0, parfaitMs = 0, murY = 0
    let tutoRestants = 0, tutoMs = 0, basculesAvantEtape = 0
    // Étincelles (e = étincelle) : position en 1/1000 de pixel, vitesse en 1/1000 de pixel par pas, vie en ms, couleur,
    // devant = par-dessus la console
    const eX: number[] = [], eY: number[] = [], eVX: number[] = []
    const eVY: number[] = [], eVie: number[] = [], eCouleur: number[] = []
    const eDevant: boolean[] = []
    // textes des bulles « +20 » ou « +25 BIT » : un par valeur, 24 places réutilisées à tour de rôle
    const valeursBulles: number[] = [], textesBulles: string[] = []
    let prochaineBulle = 0

    function changerPhase(p: number): void {
        phase = p; phaseMs = 0
        if (Valeurs.JOURNAL_REGLES) console.log("S" + numeroPas + " P" + p)
    }

    function xCouloir(l: number): number { return Valeurs.PAQUET_X0 + Valeurs.COULOIR_L * l }
    function estTuto(): boolean { return modeJeu == ModeJeu.Tutoriel }
    function decalage(): number { return estTuto() ? Valeurs.TUTO_DECALAGE : 0 }

    // Campagne : secteur 1 à 5 ; Infini : secteur = 0 ; Tutoriel ; FondTitre : fond de l'écran titre (pas de
    // partie, pas d'actualisation)
    export function lancer(m: ModeJeu, s: number, graine: number): void {
        modeJeu = m; tempsAccumule = 0; enAttente = 0; aJoue = false
        numeroPas = 0; dureePartieMs = 0; auPareFeu = false; cadreAlarme = false
        secteur = Math.max(1, Math.min(Valeurs.SECTEURS, s)); vague = 1; vagueInfinie = 0; pointsDebutSecteur = 0
        viderEffets()
        Regles.lancerPartie(m, m == ModeJeu.Infini ? 0 : secteur, graine)
        Regles.viderEvenements()
        enCours = m != ModeJeu.FondTitre
        if (m == ModeJeu.Tutoriel) {
            Regles.reglerLignes(Valeurs.TUTO_FUITE_Y, Valeurs.TUTO_ALERTE_Y)
            Regles.reglerVisibleY(Valeurs.TUTO_VISIBLE_Y) // caché sous la bande de texte = pas une cible
            Regles.reglerPilote(true)
            Dessins.appliquerSecteur(1)
            changerPhase(Phase.Vague)
            return
        }
        // la palette de la partie se met ici : le modèle commun appelle appliquerApparence (Jeu) avant debutPartie
        if (m == ModeJeu.Infini) {
            secteur = 0; vagueInfinie = 1; detail = Valeurs.DETAIL_INFINI_BASE + 1
            Dessins.appliquerSecteur(Valeurs.SECTEURS)
        } else if (m == ModeJeu.Campagne) {
            detail = secteur
            if (Valeurs.TEST_VAGUE > 0) vague = Math.min(Valeurs.VAGUES_PAR_SECTEUR, Valeurs.TEST_VAGUE)
            Dessins.appliquerSecteur(secteur)
            Progression.noterPaletteTitre(secteur)
        }
        if (enCours) lancerCompteARebours()
    }

    function viderEffets(): void {
        gelMs = 0; freinMs = 0; rayonMs = 0; flashMs = 0
        iemMs = 0; fuiteMs = 0; secousseMs = 0; bulleMs = 0; effacementMs = 0
        parfaitMs = 0; tutoRestants = 0; basculesAvantEtape = 0
        for (let k = 0; k < Valeurs.MAX_ETINCELLES; k++) {
            eX[k] = 0; eY[k] = 0; eVX[k] = 0; eVY[k] = 0; eVie[k] = 0; eCouleur[k] = 0; eDevant[k] = false
        }
    }

    function lancerCompteARebours(): void {
        changerPhase(Phase.CompteARebours)
        pointsDebutSecteur = Regles.points()
        Ecran.afficherBandeau(modeJeu == ModeJeu.Infini ? "ENDLESS_IN" : remplirLigne("#S", "SECTOR_N", secteur),
            Ecran.BANDEAU_PRIORITE)
        Son.jouer(Bruitages.COMPTE_A_REBOURS)
    }

    // Bandeau avec un nombre (SECTOR_N, WAVE_CLEAN) : on remplit le trou {0} et on range le texte comme une ligne du
    // catalogue sous la clé id. Le modèle commun lit le texte d'un bandeau seulement quand il le dessine : la ligne
    // doit donc exister dans le catalogue.
    function remplirLigne(id: string, cle: string, valeur: number): string {
        const ligne = TextesJeu.catalogue[cle], a = "" + valeur
        let texte = "", depuis = 0
        while (true) {
            const p = ligne.indexOf("{0}", depuis)
            if (p < 0) break
            texte += ligne.substr(depuis, p - depuis) + a
            depuis = p + 3
        }
        TextesJeu.catalogue[id] = texte + ligne.substr(depuis, ligne.length - depuis)
        return id
    }

    export function arreter(): void {
        enCours = false; Regles.viderTerrain(); Regles.reglerPilote(false); viderEffets()
    }

    // pas fixe de 10 ms : les appuis de l'image vont dans le premier pas ; s'il n'y a pas de pas dans cette
    // image, ils attendent
    export function actualiser(dt: number, i: Touches.EtatTouches): Evenement {
        if (!enCours) return Evenement.Rien
        if (i.appuye) aJoue = true
        enAttente |= i.appuye
        tempsAccumule += dt
        let n = 0
        while (tempsAccumule >= PAS && n < Noyau.MAX_PAS_PAR_IMAGE) {
            faireUnPas(); tempsAccumule -= PAS; n++
        }
        if (tempsAccumule >= PAS) tempsAccumule = 0                        // le reste est jeté (image trop longue)
        return phase == Phase.Fin ? Evenement.Fin : Evenement.Rien
    }

    function faireUnPas(): void {
        const appuyees = enAttente
        enAttente = 0
        numeroPas++; dureePartieMs += PAS; phaseMs += PAS
        avancerEffets()
        if (phase == Phase.Fin) return
        const enJeu = phase == Phase.Vague || phase == Phase.PareFeu
        // Gel et noyau perdu : les règles sont immobiles (0 ms : horloges, descente, apparitions), seuls les bits
        // réagissent. Sinon, vitesse en pour cent : 0 pendant l'entrée glissée du pare-feu ; frein d'astuce 30 %,
        // Overclock 50 % (les deux se multiplient). L'horloge du frein avance avec son bandeau (1500 ms) et s'arrête
        // seulement pendant un gel : elle ne déborde donc jamais sur la vague suivante.
        const immobile = gelMs > 0 || phase == Phase.NoyauPerdu
        let vitesse = 100
        if (immobile || phase == Phase.ArriveePareFeu) vitesse = 0
        else {
            if (freinMs > 0) vitesse = Valeurs.FREIN_ASTUCE_PCT
            if (Regles.ralentiMs() > 0) vitesse = Math.idiv(vitesse * Valeurs.RALENTI_PCT, 100)
        }
        if (!immobile && freinMs > 0) {
            freinMs -= PAS
            if (Valeurs.JOURNAL_REGLES && freinMs <= 0) console.log("S" + numeroPas + " H-")
        }
        const aPermis = enJeu && gelMs == 0
        if (gelMs > 0) gelMs -= PAS
        if (Regles.estPareFeuActif()) murY = Regles.pareFeuY()
        Regles.avancer(immobile ? 0 : PAS, aPermis ? appuyees : appuyees & ~Touches.A, vitesse)
        lireEvenements(appuyees)
        if (tutoRestants > 0) avancerVagueTuto()
        switch (phase) {
            case Phase.CompteARebours:
                if (phaseMs >= Valeurs.COMPTE_A_REBOURS_MS) {
                    if (modeJeu == ModeJeu.Campagne && Valeurs.TEST_VAGUE >= 7) faireEntrerPareFeu()
                    else lancerVague()
                }
                break
            case Phase.VagueFinie:
                if (phaseMs >= Valeurs.VAGUE_FINIE_MS) {
                    if (modeJeu == ModeJeu.Infini) {
                        if ((vagueInfinie % Valeurs.INFINI_PAREFEU_CHAQUE) == 0) faireEntrerPareFeu()
                        else { vagueInfinie++; detail = Valeurs.DETAIL_INFINI_BASE + vagueInfinie; lancerVague() }
                    } else if (vague >= Valeurs.VAGUES_PAR_SECTEUR) faireEntrerPareFeu()
                    else { vague++; lancerVague() }
                }
                break
            case Phase.ArriveePareFeu:
                if (phaseMs >= Valeurs.ARRIVEE_PAREFEU_MS) {
                    changerPhase(Phase.PareFeu)
                    // premier pare-feu : le bandeau arrive en même temps que le frein du mur
                    afficherAstuce(Valeurs.ASTUCE_PAREFEU)
                }
                break
            case Phase.PareFeuTombe:
                if (phaseMs >= Valeurs.PAREFEU_TOMBE_MS) {
                    if (modeJeu == ModeJeu.Infini) {
                        vagueInfinie++; detail = Valeurs.DETAIL_INFINI_BASE + vagueInfinie; lancerCompteARebours()
                    } else if (secteur >= Valeurs.SECTEURS) {
                        Progression.enregistrerSecteur(secteur)               // un seul enregistrement par secteur
                        detail = Valeurs.DETAIL_CAMPAGNE_FINIE
                        Ecran.effacer() // pas de bandeau sur la carte
                        changerPhase(Phase.SystemeSauve)
                        Dessins.appliquerCarte(secteur) // couleurs de la figure dans la carte
                        Son.jouer(Bruitages.SYSTEME_SAUVE)
                    } else {
                        Progression.enregistrerSecteur(secteur)
                        Ecran.effacer() // pas de bandeau sur la carte
                        changerPhase(Phase.SecteurSauve)
                        Dessins.appliquerCarte(secteur + 1) // palette du secteur suivant dans la carte,
                                                    // avec les couleurs de la figure
                        Son.jouer(Bruitages.SECTEUR_SAUVE)
                    }
                }
                break
            case Phase.SecteurSauve:
                if (phaseMs >= Valeurs.SECTEUR_SAUVE_MS
                    || (phaseMs >= Valeurs.CARTE_PASSER_MS && (appuyees & Touches.A))) {
                    secteur++; vague = 1; detail = secteur
                    Dessins.appliquerSecteur(secteur) // une fois par secteur : aussi après une pause pendant la carte
                    lancerCompteARebours()
                }
                break
            case Phase.SystemeSauve:
                if (phaseMs >= Valeurs.SYSTEME_SAUVE_MS
                    || (phaseMs >= Valeurs.SYSTEME_PASSER_MS && (appuyees & (Touches.A | Touches.B)))) {
                    changerPhase(Phase.Fin)
                }
                break
            case Phase.NoyauPerdu:
                // le cadre couvre le terrain : on peut changer la palette maintenant
                if (!cadreAlarme && phaseMs >= Valeurs.FIGURE_ALARME_MS) {
                    cadreAlarme = true
                    Dessins.appliquerCarte(secteur > 0 ? secteur : Valeurs.SECTEURS)
                }
                if (phaseMs >= Valeurs.NOYAU_PERDU_MS) changerPhase(Phase.Fin)
                break
        }
    }

    function lancerVague(): void {
        if (modeJeu == ModeJeu.Infini) Regles.lancerVagueInfinie(vagueInfinie)
        else {
            Regles.lancerVague(secteur, vague)
            if (vague > Progression.meilleureVague(secteur)) Progression.noterMeilleureVague(secteur, vague)
        }
        changerPhase(Phase.Vague)
    }

    // le pare-feu entre en glissant depuis y -14 pendant que le mur des règles attend à y 10 (vitesse 0) ; l'astuce du
    // pare-feu arrive en phase PareFeu
    function faireEntrerPareFeu(): void {
        changerPhase(Phase.ArriveePareFeu)
        if (modeJeu == ModeJeu.Campagne) Progression.noterMeilleureVague(secteur, Valeurs.VAGUE_PAREFEU)
        Regles.lancerPareFeu(modeJeu == ModeJeu.Infini
            ? Math.idiv(vagueInfinie, Valeurs.INFINI_PAREFEU_CHAQUE) : secteur, 1)
        murY = Regles.pareFeuY()
        if (Ecran.afficherBandeau("BOSS_IN", Ecran.BANDEAU_PRIORITE)) effacementMs = EFFACEMENT_MS
        Son.jouer(Bruitages.PAREFEU_ARRIVE)
    }

    function glissementY(): number {
        return Anim.melanger(Valeurs.PAREFEU_ENTREE_Y, Valeurs.PAREFEU_Y0,
            Anim.adoucirFin(Anim.progres(phaseMs, 0, Valeurs.ARRIVEE_PAREFEU_MS)))
    }

    // Première rencontre : une fois par bit de la sauvegarde, bandeau et 1,5 s de frein ; jamais dans le tutoriel. Un
    // de nos bandeaux qui est en train de disparaître (NICKEL, ou l'arrivée du pare-feu à sa fin) ne doit pas
    // revenir après l'astuce.
    function afficherAstuce(bit: number): void {
        if (estTuto() || Progression.astuceVue(bit)) return
        Progression.noterAstuce(bit)
        if (effacementMs > 0 && Ecran.nombreBandeaux() <= 1) Ecran.effacer()
        effacementMs = 0
        Ecran.afficherBandeau(ASTUCES[bit], Ecran.BANDEAU_INTERROMPRE)
        // on entend encore RATAGE et FUITE
        if (bit != Valeurs.ASTUCE_BLOCAGE && bit != Valeurs.ASTUCE_FUITE) Son.jouer(Bruitages.ASTUCE)
        freinMs = Valeurs.FREIN_ASTUCE_MS
        if (Valeurs.JOURNAL_REGLES) console.log("S" + numeroPas + " H" + bit)
    }

    // ---- effets

    function secouer(d: number[]): void {
        if (secousseMs > 0 && d[1] < secousseForce) return
        secousseMs = d[0]; secousseDureeMs = d[0]; secousseForce = d[1]
    }

    function montrerRayon(x: number, y: number): void { rayonMs = Valeurs.RAYON_MS; rayonX = x; rayonY = y }

    // Bulle de points à un paquet : x dans le terrain ; y assez bas pour que la montée de 10 pixels finisse à y 12
    // (dans le tutoriel : sous la bande de texte du modèle commun). Une bulle ne doit jamais monter dans la bande du
    // panneau ni dans la bande de texte.
    function afficherBulle(s: string, cx: number, y: number): void {
        const w = s.length * Noyau.LARGEUR_LETTRE
        Ecran.afficherBulle(s,
            Math.max(Valeurs.BULLE_X_MIN, Math.min(Valeurs.BULLE_X_MAX - w, cx - (w >> 1))),
            Math.max((estTuto() ? TUTO_BULLE_Y : Valeurs.BULLE_Y_MIN) + Noyau.BULLE_MONTEE, y))
        bulleMs = Noyau.BULLE_MS
    }

    function textePoints(pts: number, bit: boolean): string {
        const code = bit ? -pts : pts
        for (let k = 0; k < valeursBulles.length; k++) if (valeursBulles[k] == code) return textesBulles[k]
        const s = bit ? "+" + pts + " BIT" : "+" + pts
        if (valeursBulles.length < 24) {
            valeursBulles.push(code); textesBulles.push(s)
        } else {
            valeursBulles[prochaineBulle] = code; textesBulles[prochaineBulle] = s
            prochaineBulle = (prochaineBulle + 1) % 24
        }
        return s
    }

    // n étincelles à (x, y) ; ecart = décalage x au hasard de 0 à ecart ; versHaut = seulement vers le haut
    function faireGerbe(x: number, y: number, n: number, ms: number, c1: number, c2: number, ecart: number,
        versHaut: boolean, devant: boolean): void {
        const max = Valeurs.ALLEGEMENT >= 1 ? 12 : Valeurs.MAX_ETINCELLES       // allègement : moins d'étincelles
        for (let j = 0; j < n; j++) {
            let k = 0
            for (let q = 1; q < max; q++) if (eVie[q] < eVie[k]) k = q          // une place libre, ou la plus ancienne
            const d = versHaut ? randint(9, 15) : randint(0, 15)
            const sp = randint(Valeurs.E_VITESSE_MIN, Valeurs.E_VITESSE_MAX)
            eX[k] = (x + (ecart > 0 ? randint(0, ecart) : 0)) * 1000; eY[k] = y * 1000
            eVX[k] = Math.idiv(sp * COSINUS16.getNumber(NumberFormat.Int8LE, d), 10)
            eVY[k] = Math.idiv(sp * COSINUS16.getNumber(NumberFormat.Int8LE, (d + 12) & 15), 10)
            eVie[k] = ms; eCouleur[k] = (j & 1) ? c2 : c1; eDevant[k] = devant
        }
    }

    // un pas de 10 ms pour chaque horloge d'effet (les effets avancent aussi pendant le gel)
    function avancerEffets(): void {
        for (let k = 0; k < Valeurs.MAX_ETINCELLES; k++) {
            if (eVie[k] <= 0) continue
            eVie[k] -= PAS
            eX[k] += eVX[k]; eY[k] += eVY[k]
            // 120 pixels par seconde au carré = 12/1000 de pixel en plus de vitesse à chaque pas
            eVY[k] += Math.idiv(Valeurs.E_GRAVITE, 10)
        }
        if (rayonMs > 0) rayonMs -= PAS
        if (flashMs > 0) flashMs -= PAS
        if (iemMs > 0) iemMs -= PAS
        if (fuiteMs > 0) fuiteMs -= PAS
        if (secousseMs > 0) secousseMs -= PAS
        if (bulleMs > 0) bulleMs -= PAS
        if (effacementMs > 0) effacementMs -= PAS
        if (parfaitMs > 0) {
            parfaitMs -= PAS
            if (parfaitMs <= 0) {
                const s = Textes.texte("PERFECT")
                Ecran.afficherBulle(s, Ecran.milieuX(s), PARFAIT_Y)
                bulleMs = Noyau.BULLE_MS
                Son.jouer(Bruitages.PARFAIT)
            }
        }
    }

    // événements des règles -> bruitages, bandeaux, bulles, étincelles, fonctions du tutoriel ; appuyees = bits des
    // touches appuyées dans ce pas
    function lireEvenements(appuyees: number): void {
        const n = Regles.nombreEvenements()
        let nouveauPalier = 0
        const t = estTuto(), ligneY = Valeurs.LIGNE_NOYAU_Y - decalage()
        for (let k = 0; k < n; k++) {
            const code = Regles.evenement(k, 0), a = Regles.evenement(k, 1),
                b = Regles.evenement(k, 2), c = Regles.evenement(k, 3)
            if (Valeurs.JOURNAL_REGLES) console.log("S" + numeroPas + " E" + code + " " + a + " " + b + " " + c)
            if (code == Regles.EV_IMPACT) {
                const x = xCouloir(Regles.couloirPaquet(a)) + 11, y = Regles.yPaquet(a)
                montrerRayon(x, y + 6)
                faireGerbe(x, y + 6, Valeurs.E_IMPACT, Valeurs.E_IMPACT_MS,
                    Dessins.BORD_PAQUET, Dessins.BLANC, 0, false, false)
                // tutoriel : les bascules depuis le début de l'étape, bulle sans multiplication (« +25 BIT »)
                const fl = t ? Math.max(0, c - basculesAvantEtape) : c
                if (t) basculesAvantEtape = 0
                if (fl == 1) Son.jouer(Bruitages.BONUS)
                else Bruitages.jouerImpact(Regles.palier() + 1)
                texteBulle = textePoints(t ? Valeurs.POINTS_NORMAL + (fl == 1 ? Valeurs.BONUS_BIT : 0) : b, fl == 1)
                // une sonde touchée près du mur : la bulle part sous le mur et ne monte jamais sur le
                // chiffre d'une brique
                const py = Regles.estPareFeuActif()
                    ? Math.max(y, murY + Valeurs.BRIQUE_H + Noyau.BULLE_MONTEE) : y
                afficherBulle(texteBulle, x, py)
                impactX = x; impactY = py
                if (!t) Progression.ajouterPaquets(1)
                if (apresImpact) apresImpact(a, fl)
            } else if (code == Regles.EV_RATAGE) {
                Son.jouer(Bruitages.RATAGE)
                if (apresRatage) apresRatage()
            } else if (code == Regles.EV_FUITE) {
                Son.jouer(Bruitages.FUITE)
                flashMs = Valeurs.FUITE_EFFET_MS
                if (a >= 0) {
                    fuiteX = xCouloir(Regles.couloirPaquet(a)); fuiteMs = Valeurs.FUITE_FONTE_MS
                    faireGerbe(fuiteX + 2, ligneY - 1, Valeurs.E_FUITE,
                        Valeurs.E_FUITE_MS, Dessins.DANGER, Dessins.DANGER, 18, true, false)
                    secouer(Valeurs.SECOUSSE_FUITE)
                }
                if (apresFuite) apresFuite()
            } else if (code == Regles.EV_BIT) {
                if ((appuyees & Touches.B) && !Regles.huitBits()) Son.jouer(Bruitages.EFFACEMENT)
                // les changements de l'autobit ne font pas de bruit
                else if (appuyees & DIRECTIONS) Son.jouer(b ? Bruitages.BIT_ALLUME : Bruitages.BIT_ETEINT)
                if (apresBascule) apresBascule(c)
            } else if (code == Regles.EV_NIBBLE) Son.jouer(Bruitages.NIBBLE)
            else if (code == Regles.EV_ALERTE) Son.jouer(Bruitages.ALERTE)
            else if (code == Regles.EV_REFUS) Son.jouer(Bruitages.REFUS)
            else if (code == Regles.EV_FIN_ATOUT) Son.jouer(Bruitages.FIN_ATOUT)
            else if (code == Regles.EV_PALIER) nouveauPalier = a
            else if (code == Regles.EV_COUPE) {
                Son.jouer(Bruitages.COUPE)
                const sx = xCouloir(Regles.couloirPaquet(a)) + 11, sy = Regles.yPaquet(a)
                faireGerbe(sx, sy + 6, Valeurs.E_COUPE, Valeurs.E_IMPACT_MS,
                    Dessins.JAUNE, Dessins.JAUNE, 0, false, false)
                // les enfants apparaissent à côté, à la même hauteur : les points 12 pixels au-dessus, ou sous les
                // enfants si la limite du panneau repousserait la bulle sur eux
                afficherBulle(texteBulle, sx,
                    sy - Valeurs.BULLE_COUPE_DY >= Valeurs.BULLE_Y_MIN + Noyau.BULLE_MONTEE
                        ? sy - Valeurs.BULLE_COUPE_DY : sy + Valeurs.PAQUET_H + Noyau.BULLE_MONTEE)
            } else if (code == Regles.EV_ATOUT) {
                if (a == Paquet.Iem) {
                    Son.jouer(Bruitages.IEM)
                    iemMs = Valeurs.CERCLE_IEM_MS
                    secouer(Valeurs.SECOUSSE_IEM)
                    for (let i = 0; i < Valeurs.PAQUETS_MAX; i++) {
                        if ((c >> i) & 1) {
                            faireGerbe(xCouloir(Regles.couloirPaquet(i)) + 11,
                                Regles.yPaquet(i) + 6, 2, Valeurs.E_IMPACT_MS,
                                Dessins.BORD_PAQUET, Dessins.BLANC, 0, false, false)
                        }
                    }
                } else Son.jouer(a == Paquet.Ralenti ? Bruitages.RALENTI : Bruitages.AUTOBIT)
            } else if (code == Regles.EV_ATOUT_PERDU) {
                faireGerbe(xCouloir(Regles.couloirPaquet(a)) + 2, ligneY - 1, 4,
                    Valeurs.E_IMPACT_MS, Dessins.BIT_ALLUME, Dessins.BIT_ALLUME, 18, true, false)
            } else if (code == Regles.EV_BRIQUE) {
                const x = xBrique(a) + 12
                montrerRayon(x, murY + 6)
                faireGerbe(x, murY + 6, Valeurs.E_BRIQUE, Valeurs.E_BRIQUE_MS, Dessins.ACCENT, Dessins.ACCENT,
                    0, false, false)
                // au-dessus du mur, alignée à droite sur la brique touchée : le texte couvre seulement des briques déjà
                // tombées (elles tombent de gauche à droite), jamais un chiffre encore là
                bulleBriqueX = xBrique(a) + Valeurs.BRIQUE_L
                afficherBulleBrique(textePoints(b, c == 1))
                gelMs = Valeurs.GEL_BRIQUE_MS
                Son.jouer(Bruitages.BRIQUE)
            } else if (code == Regles.EV_COUCHE) {
                Ecran.afficherBandeau("BOSS_LAYER", Ecran.BANDEAU_PRIORITE)
                Son.jouer(Bruitages.DEUXIEME_COUCHE)
            } else if (code == Regles.EV_PAREFEU_FUITE) {
                secouer(Valeurs.SECOUSSE_PAREFEU_FUITE)
                faireGerbe(xBrique(0), ligneY - 1, Valeurs.E_FUITE,
                    Valeurs.E_FUITE_MS, Dessins.DANGER, Dessins.DANGER,
                    26 * Regles.nbBriques() - 2, true, false)
            } else if (code == Regles.EV_PAREFEU_TOMBE && !t) {
                changerPhase(Phase.PareFeuTombe)
                Ecran.effacer() // les bandeaux en attente n'arrivent jamais sur la carte
                effacementMs = 0
                Ecran.afficherBandeau("BOSS_DOWN", Ecran.BANDEAU_PRIORITE)
                Son.jouer(Bruitages.PAREFEU_TOMBE)
                secouer(Valeurs.SECOUSSE_PAREFEU_TOMBE)
                faireGerbe(xBrique(0), murY + 6, Valeurs.E_PAREFEU,
                    Valeurs.E_PAREFEU_MS, Dessins.ACCENT, Dessins.JAUNE,
                    26 * Regles.nbBriques() - 2, false, false)
                afficherBulle(textePoints(a + b, false), 80, murY)
            } else if (code == Regles.EV_VAGUE_FINIE && !t && phase == Phase.Vague) {
                changerPhase(Phase.VagueFinie)
                if (a == 0) {   // pas de fuite : « NICKEL ! +n » (et « PARFAIT ! » 300 ms plus tard)
                    const pb = b == 0
                        ? (modeJeu == ModeJeu.Infini ? Valeurs.INFINI_PARFAIT : Valeurs.PARFAIT_PAR_SECTEUR * secteur)
                        : 0
                    if (Ecran.afficherBandeau(remplirLigne("#W", "WAVE_CLEAN", c - pb))) effacementMs = EFFACEMENT_MS
                    Son.jouer(Bruitages.NICKEL)
                    if (b == 0) parfaitMs = Valeurs.PARFAIT_RETARD_MS
                }
            } else if (code == Regles.EV_NOYAU_PERDU && !t) {
                auPareFeu = phase == Phase.ArriveePareFeu || phase == Phase.PareFeu
                changerPhase(Phase.NoyauPerdu)
                Ecran.effacer()
                Ecran.afficherBandeau("GO_CORE", Ecran.BANDEAU_INTERROMPRE)
                Son.jouer(Bruitages.NOYAU_PERDU)
                gelMs = Valeurs.GEL_NOYAU_PERDU_MS
                secouer(Valeurs.SECOUSSE_NOYAU_PERDU)
                faireGerbe(Valeurs.NOYAU_CX, Valeurs.NOYAU_CY - decalage(),
                    Valeurs.E_NOYAU, Valeurs.E_NOYAU_MS, Dessins.DANGER, Dessins.DANGER, 0, false, true)
            } else if (code == Regles.EV_RENCONTRE) afficherAstuce(a)
        }
        Regles.viderEvenements()
        if (nouveauPalier > 0) { // « x2 » à « x5 » passe avant la bulle des points
            // pare-feu : à la place de la bulle des points de l'impact (brique ou sonde), jamais sur le chiffre d'une
            // brique encore là
            if (bulleBriqueX >= 0) afficherBulleBrique(PALIERS[nouveauPalier])
            else if (impactX >= 0 && Regles.estPareFeuActif()) afficherBulle(PALIERS[nouveauPalier], impactX, impactY)
            else Ecran.afficherBulle(PALIERS[nouveauPalier], Valeurs.BULLE_COMBO_X,
                Valeurs.BULLE_COMBO_Y + (t ? 14 : 0)) // de y 22 à y 12, jamais dans le panneau
            bulleMs = Noyau.BULLE_MS
            Son.jouer(Bruitages.COMBO_PLUS)
        }
        bulleBriqueX = -1; impactX = -1
    }

    // bulle alignée à droite sur bulleBriqueX, ses 6 pixels (font5 et l'ombre) juste au-dessus des flammes du mur
    // (limite du panneau : départ à y 22 ou plus bas)
    function afficherBulleBrique(s: string): void {
        Ecran.afficherBulle(s, Math.max(Valeurs.BULLE_X_MIN, bulleBriqueX - s.length * Noyau.LARGEUR_LETTRE),
            Math.max(Valeurs.BULLE_Y_MIN + Noyau.BULLE_MONTEE, murY - Valeurs.FLAMMES_DY - 6))
        bulleMs = Noyau.BULLE_MS
    }

    function xBrique(s: number): number { return 80 - ((26 * Regles.nbBriques() - 2) >> 1) + 26 * s }

    // ---- dessin (dans cet ordre)

    // décor du terrain, pare-feu, paquets (les sondes devant le mur), rayon, étincelles, cercles de l'IEM, fuite, fond
    // du panneau, console, étincelles de devant, cartes ; pas les textes du panneau (Panneau.dessiner)
    export function dessiner(): void {
        const t = estTuto(), sh = decalage()
        let dx = 0, dy = 0
        if (secousseMs > 0) {
            // le décalage vient du numéro du pas : il change avec les règles et reste immobile pendant la pause (rien
            // ne tremble sous le cadre)
            const a = Math.idiv(secousseForce * secousseMs + secousseDureeMs - 1, secousseDureeMs), w = 2 * a + 1
            dx = ((numeroPas * 7) % w) - a; dy = ((numeroPas * 13 + 5) % w) - a
        }
        screen.fillRect(0, Valeurs.LIGNE_DONNEES_Y1 + dy, 160, 1, Dessins.LIGNES)
        screen.fillRect(0, Valeurs.LIGNE_DONNEES_Y2 + dy, 160, 1, Dessins.LIGNES)
        const wy = Valeurs.LIGNE_ALERTE_Y - sh + dy
        // allègement : ligne pleine
        if (Valeurs.ALLEGEMENT >= 1) screen.fillRect(0, wy, 160, 1, Dessins.ACCENT_SOMBRE)
        else {
            for (let k = 0; k < Valeurs.TIRETS_ALERTE; k++) {
                screen.fillRect(dx + 2 * Valeurs.TIRET_ALERTE * k, wy, Valeurs.TIRET_ALERTE, 1, Dessins.ACCENT_SOMBRE)
            }
        }
        const clignote = (dureePartieMs % (2 * Valeurs.ALERTE_CLIGNOTE_MS)) < Valeurs.ALERTE_CLIGNOTE_MS
        if (Regles.estPareFeuActif()) {
            const k = Regles.nbBriques(), x0 = xBrique(0) + dx
            const y = (phase == Phase.ArriveePareFeu ? glissementY() : Regles.pareFeuY()) + dy
            Dessins.dessinerFlammes(x0, 26 * k - 2, y - Valeurs.FLAMMES_DY)
            const active = Regles.briqueActive()
            for (let s = 0; s < k; s++) if (Regles.estBriqueIntacte(s))
                Dessins.dessinerBrique(x0 + 26 * s, y, Regles.typeBrique(s),
                    Regles.valeurBrique(s), Regles.valeur2Brique(s), s == active, clignote)
        }
        const ralenti = Regles.ralentiMs() > 0
        for (let i = 0; i < Valeurs.PAQUETS_MAX; i++) {
            if (!Regles.estPresent(i)) continue
            Dessins.dessinerPaquet(xCouloir(Regles.couloirPaquet(i)) + dx, Regles.yPaquet(i) + dy,
                Regles.typePaquet(i), Regles.valeurPaquet(i), Regles.valeur2Paquet(i),
                Regles.impactsPaquet(i), Regles.estEnAlerte(i) && clignote, ralenti)
        }
        const ligneY = Valeurs.LIGNE_NOYAU_Y - sh
        if (fuiteMs > 0) {  // le paquet s'enfonce dans la ligne du noyau
            const h = Math.idiv(Valeurs.PAQUET_H * fuiteMs + Valeurs.FUITE_FONTE_MS - 1,
                Valeurs.FUITE_FONTE_MS)
            screen.fillRect(fuiteX + dx, ligneY - h, Valeurs.PAQUET_L, h, Dessins.CORPS_PAQUET)
            screen.fillRect(fuiteX + dx, ligneY - h, Valeurs.PAQUET_L, 1, Dessins.DANGER)
        }
        if (rayonMs > 0) Dessins.dessinerRayon(rayonX + dx, rayonY + dy)
        dessinerEtincelles(false, dx, dy)
        if (iemMs > 0) {
            const g = Math.idiv(Valeurs.CERCLE_IEM_PLUS * (Valeurs.CERCLE_IEM_MS - iemMs), Valeurs.CERCLE_IEM_MS)
            screen.drawCircle(80, ligneY, Valeurs.CERCLE_IEM_R0 + g, Dessins.BLANC)
            screen.drawCircle(80, ligneY, Valeurs.CERCLE_IEM_R0 + Valeurs.CERCLE_IEM_DR + g, Dessins.LUEUR_NOYAU)
            screen.drawCircle(80, ligneY, Valeurs.CERCLE_IEM_R0 + 2 * Valeurs.CERCLE_IEM_DR + g, Dessins.ACCENT)
        }
        if (Valeurs.MONTRER_COULOIRS) montrerCouloirs()
        if (!t) {
            screen.fillRect(0, 0, 160, Valeurs.PANNEAU_H - 1, Dessins.ENCRE)
            screen.fillRect(0, Valeurs.PANNEAU_H - 1, 160, 1, Dessins.CADRE)
        }
        dessinerConsole(Valeurs.CONSOLE_Y - sh)
        dessinerEtincelles(true, 0, 0)
        // noyau perdu et fin de partie : le Calliope Hacker voit l'alarme (le bandeau « NOYAU PERDU ! » est
        // par-dessus). Dessiné après les étincelles de devant, et seulement sur le terrain (y 10 à 91).
        if (cadreAlarme) {
            Ecran.dessinerCadre(0, Valeurs.TERRAIN_Y0, 160, Valeurs.LIGNE_NOYAU_Y)
            Dessins.dessinerHackerCarte(Valeurs.FIGURE_ALARME_X, Valeurs.FIGURE_ALARME_Y, false, true, phaseMs)
        }
        if (phase == Phase.SecteurSauve) Panneau.dessinerCarte(vue(), 0, phaseMs)
        else if (phase == Phase.SystemeSauve) Panneau.dessinerCarte(vue(), 1, phaseMs)
    }

    function dessinerEtincelles(devant: boolean, dx: number, dy: number): void {
        for (let k = 0; k < Valeurs.MAX_ETINCELLES; k++)
            if (eVie[k] > 0 && eDevant[k] == devant) {
                screen.setPixel(Math.idiv(eX[k], 1000) + dx, Math.idiv(eY[k], 1000) + dy, eCouleur[k])
            }
    }

    // phase de la pulsation de la ligne du noyau et du disque : pour mille du cycle de 1000 ms (allègement : immobile)
    function pulsationActuelle(t: number): number {
        return Valeurs.ALLEGEMENT >= 1 ? 500 : Math.idiv((t % Valeurs.PULSATION_MS) * 1000, Valeurs.PULSATION_MS)
    }

    // console à partir de y (94 ; tutoriel 86) : ligne du noyau, noyau, cases, flèches, barre, statut
    function dessinerConsole(y: number): void {
        const bloque = Regles.blocageMs() > 0, p = pulsationActuelle(dureePartieMs)
        screen.fillRect(0, y, 160, 120 - y, Dessins.ENCRE)
        if (flashMs > 0) screen.fillRect(0, y - 2, 160, 2, Dessins.DANGER)    // noyau touché : rouge pendant 300 ms
        else Dessins.dessinerLigneNoyau(y - 2, bloque, p)
        Dessins.dessinerNoyau(Valeurs.NOYAU_CX,
            y + Valeurs.NOYAU_CY - Valeurs.CONSOLE_Y, Regles.anneaux(), p, flashMs > 0)
        Dessins.dessinerCases(Regles.motifActuel(), Regles.huitBits(), Regles.nibbleActif(), Regles.autobitMs() > 0,
            bloque ? (((dureePartieMs >> 5) & 1) ? 1 : -1) : 0, y)
        Dessins.dessinerStatut(Valeurs.STATUT_X,
            y + Valeurs.STATUT_Y - Valeurs.CONSOLE_Y, Regles.ralentiMs(), Regles.autobitMs())
    }

    // Valeurs.MONTRER_COULOIRS : bords des couloirs et motif attendu de chaque paquet en binaire
    function montrerCouloirs(): void {
        for (let l = 0; l <= Valeurs.COULOIRS; l++) {
            screen.fillRect(Valeurs.COULOIR_X0 + Valeurs.COULOIR_L * l - 1,
                Valeurs.TERRAIN_Y0, 1, Valeurs.TERRAIN_Y1 - Valeurs.TERRAIN_Y0, Dessins.LIGNES)
        }
        for (let i = 0; i < Valeurs.PAQUETS_MAX; i++) {
            if (!Regles.estPresent(i)) continue
            const r = Regles.motifAttendu(i)
            let s = ""
            for (let b = Regles.huitBits() ? 7 : 3; b >= 0; b--) s += (r >> b) & 1
            screen.print(s, xCouloir(Regles.couloirPaquet(i)), Regles.yPaquet(i) - 6, Dessins.JAUNE, image.font5)
        }
    }

    export function vue(): Vue {
        v.phase = phase; v.secteur = secteur; v.vague = vague
        v.vagueInfinie = vagueInfinie; v.points = Regles.points(); v.combo = Regles.combo()
        v.palier = Regles.palier(); v.fenetrePct = Math.idiv(Regles.fenetreMs() * 100, Valeurs.FENETRE_COMBO_MS)
        v.motif = Regles.motifActuel()
        v.nibble = Regles.nibbleActif(); v.huitBits = Regles.huitBits()
        v.anneaux = Regles.anneaux(); v.nbBriques = Regles.nbBriques()
        let restantes = 0
        if (Regles.estPareFeuActif()) {
            for (let s = 0; s < Regles.nbBriques(); s++) if (Regles.estBriqueIntacte(s)) restantes++
        }
        v.briquesRestantes = restantes
        v.ralentiMs = Regles.ralentiMs(); v.autobitMs = Regles.autobitMs()
        v.bloque = Regles.blocageMs() > 0; v.detail = detail; v.modeJeu = modeJeu
        v.tempsMs = dureePartieMs; v.auPareFeu = auPareFeu; v.pointsSecteur = Regles.points() - pointsDebutSecteur
        return v
    }

    // { points, detail, estClasse } pour sortiePartie et finirPartie. detail vaut 1 à 6 en campagne et 100 + vague en
    // mode infini, estClasse vaut false si on n'a touché à rien. Note aussi les statistiques (meilleur combo, meilleure
    // vague du mode infini) : on peut l'appeler deux fois sans souci.
    export function resultat(): Deroulement.Resultat {
        if (modeJeu != ModeJeu.Tutoriel) {
            // le meilleur combo est gardé sur 16 bits (U16) dans la sauvegarde
            if (Regles.meilleurCombo() > Progression.recordCombo()) Progression.noterRecordCombo(Regles.meilleurCombo())
            if (modeJeu == ModeJeu.Infini && vagueInfinie > Progression.recordVague()) {
                Progression.noterRecordVague(vagueInfinie)
            }
        }
        return { points: Regles.points(), detail: detail, estClasse: aJoue }
    }

    // une carte est visible (Panneau ne dessine alors pas les valeurs)
    export function estCouvert(): boolean { return phase == Phase.SecteurSauve || phase == Phase.SystemeSauve }

    // il faut la palette de la carte avec les couleurs de la figure (appliquerApparence après une pause) : carte de
    // secteur, carte de fin, cadre du noyau perdu
    export function estCarteVisible(): boolean {
        return phase == Phase.SecteurSauve || phase == Phase.SystemeSauve || cadreAlarme
    }

    // paquets + briques du pare-feu + étincelles + 1 pendant qu'une bulle monte
    export function objetsTest(): number {
        let n = Regles.nombre() + (bulleMs > 0 ? 1 : 0)
        if (Regles.estPareFeuActif()) for (let s = 0; s < Regles.nbBriques(); s++) if (Regles.estBriqueIntacte(s)) n++
        for (let k = 0; k < Valeurs.MAX_ETINCELLES; k++) if (eVie[k] > 0) n++
        return n
    }

    // ---- tutoriel

    // Prépare l'étape 0 à 5 du tutoriel (TUT_1 à TUT_6), 6 = page finale ; aussi quand on recommence une étape (la même
    // chose encore). 3 anneaux à chaque étape ; les paquets arrêtés descendent à TUTO_V_ARRET et s'arrêtent à leur
    // arretY (ils clignotent encore dans la zone d'alerte).
    export function chargerEtapeTuto(etape: number): void {
        Regles.viderTerrain()
        Regles.reglerAnneaux(Valeurs.ANNEAUX_MAX)
        tutoRestants = 0
        basculesAvantEtape = Regles.basculesDepuisImpact() // les bascules d'avant l'étape ne comptent pas
        // pas de « x2 » dans les étapes 1 à 5 : « +25 BIT » reste visible
        Regles.effacerCombo()
        if (etape == 0 || etape == 2) Regles.reglerMotif(0) // les étapes 1 et 3 commencent à 0000
        else if (etape == 3) Regles.reglerMotif(5)      // étape 4 : 0101 (aussi quand on recommence)
        else if (etape == 4) Regles.reglerMotif(7)      // étape 5 : 0111
        // les paquets arrêtés partent de TUTO_DEPART_Y et sortent de sous la bande de texte : on peut les viser au
        // bout d'une seconde
        if (etape == 1) poserPaquetArrete(8, 2, Valeurs.TUTO_V_ARRET, Valeurs.TUTO_ARRET_Y)
        else if (etape == 2) poserPaquetArrete(5, 3, Valeurs.TUTO_V_ARRET, Valeurs.TUTO_ARRET_Y)
        else if (etape == 3) poserPaquetArrete(7, 2, Valeurs.TUTO_V_ARRET, Valeurs.TUTO_ARRET_Y)
        else if (etape == 4) {
            poserPaquetArrete(3, 1, Valeurs.TUTO_V_ARRET, 30)
            // le 12 descend plus vite : il est le plus bas dès que les deux sont visibles (il s'arrête à y 56, dans
            // la zone d'alerte)
            poserPaquetArrete(12, 4, Valeurs.TUTO_VAGUE_V, Valeurs.TUTO_ALERTE_Y + 6)
        } else if (etape == 5) {
            tutoRestants = TUTO_VALEURS.length; tutoMs = Valeurs.TUTO_VAGUE_ECART_MS // premier paquet au pas suivant
        }
        Regles.viderEvenements()
    }

    function poserPaquetArrete(valeur: number, couloir: number, v: number, arretY: number): void {
        Regles.reglerYPaquet(Regles.ajouterPaquet(Paquet.Normal, valeur, 0, couloir, v, arretY), Valeurs.TUTO_DEPART_Y)
    }

    // étape 6 : six paquets, un toutes les 2500 ms, à 10 pixels par seconde, sans arrêt (depuis y -2 : on peut les
    // viser dès qu'ils sont visibles sous la bande)
    function avancerVagueTuto(): void {
        tutoMs += PAS
        if (tutoMs < Valeurs.TUTO_VAGUE_ECART_MS) return
        tutoMs = 0
        const j = TUTO_VALEURS.length - tutoRestants
        Regles.reglerYPaquet(Regles.ajouterPaquet(Paquet.Normal,
            TUTO_VALEURS[j], 0, TUTO_COULOIRS[j], Valeurs.TUTO_VAGUE_V, -1000),
            Valeurs.APPARITION_Y)
        tutoRestants--
    }

    export function reglerPilote(pilote: boolean): void { Regles.reglerPilote(pilote) }

    // ---- titre
    // console et noyau pour dessinerTitre : quatre cases sombres, trois anneaux, pulsation, pas de paquets
    export function dessinerFondTitre(tempsTitre: number): void {
        const y = Valeurs.CONSOLE_Y, p = pulsationActuelle(tempsTitre)
        screen.fillRect(0, y, 160, 120 - y, Dessins.ENCRE)
        Dessins.dessinerLigneNoyau(y - 2, false, p)
        Dessins.dessinerNoyau(Valeurs.NOYAU_CX, Valeurs.NOYAU_CY, Valeurs.ANNEAUX_MAX, p, false)
        Dessins.dessinerCases(0, false, 0, false, 0, y)
    }
}
