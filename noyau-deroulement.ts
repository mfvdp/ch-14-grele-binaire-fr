// Modèle commun : le déroulement du programme (démarrage, menus, boucle principale) sous forme d'une seule
// machine à états. Une seule scène, pas de pushScene, pas de lutins de la machine : tout est dessiné dans
// game.onPaint, directement sur l'écran, et game.runtime() est la seule horloge.
//
// Le déroulement :
//   Demarrage -> Intro (scènes du jeu sur une ligne du temps ; A ou B passe à la carte du studio après 500 ms)
//   -> carte du studio « Calliope Hacker présente » (A ou B après 1,5 s)
//   -> carte du titre (nom du jeu dessiné par le jeu, jingle)
//   -> ChoixTutoriel (A : tutoriel, B : continuer ; seulement à la première visite du titre après l'allumage,
//      et seulement si le jeu a un tutoriel)
//   -> menu du titre (les choix du jeu).
// Depuis le titre : Jeu, Tutoriel, Classement, Intro ou une Page.
// Jeu ou Tutoriel -> Pause (touche Menu : Reprendre, Recommencer ou Quitter tutoriel, Volume, Menu principal).
// Jeu -> (le jeu appelle Deroulement.finirPartie) -> Initiales (5 meilleurs) -> FinPartie -> rejouer (A) ou titre (B).
// Pause -> Recommencer ou Menu principal pendant une partie : ce que la partie a gagné est d'abord noté comme pour
// une partie finie (jeu.sortiePartie) ; si les points entrent dans les 5 meilleurs, on demande les initiales, puis
// le choix suit. Seul main.ts du jeu a des commandes au premier niveau : il appelle une fois Deroulement.lancer(jeu).

namespace Anim {
    // avancement de x entre a et b, en pour mille, limité à 0 à 1000
    export function progres(x: number, a: number, b: number): number {
        if (x <= a) return 0
        if (x >= b) return 1000
        return Math.idiv((x - a) * 1000, b - a)
    }
    export function adoucirFin(p: number): number {
        const q = 1000 - p; return 1000 - Math.idiv(Math.idiv(q * q, 1000) * q, 1000)
    }
    export function adoucirDebut(p: number): number { return Math.idiv(p * p, 1000) }
    export function adoucirDebutFin(p: number): number {
        if (p < 500) return Math.idiv(2 * p * p, 1000)
        const q = 1000 - p
        return 1000 - Math.idiv(2 * q * q, 1000)
    }
    export function melanger(a: number, b: number, p: number): number { return a + Math.idiv((b - a) * p, 1000) }
    // onde en triangle 0 … 1000 … 0 avec la période donnée
    export function triangle(x: number, periode: number): number {
        const h = periode >> 1
        const phase = x % periode
        return Math.idiv((phase < h ? phase : periode - phase) * 1000, h)
    }
    // racine carrée arrondie vers le bas, en nombres entiers (pas de nombres à virgule sur l'appareil)
    export function racine(n: number): number {
        if (n <= 0) return 0
        let x = n, y = (n + 1) >> 1
        while (y < x) { x = y; y = (x + Math.idiv(n, x)) >> 1 }
        return x
    }
    // couleur partout hors d'un cercle (cx, cy, r) dans la zone de l'image y 12 à 107, par lignes de 2 pixels
    export function dessinerIris(cx: number, cy: number, r: number, couleur: number): void {
        for (let y = 12; y < 108; y += 2) {
            const dy = y + 1 - cy
            if (dy >= r || -dy >= r) { Ecran.surface().fillRect(0, y, 160, 2, couleur); continue }
            const demiLargeur = racine(r * r - dy * dy)
            if (cx - demiLargeur > 0) Ecran.surface().fillRect(0, y, cx - demiLargeur, 2, couleur)
            if (cx + demiLargeur < 160)
                Ecran.surface().fillRect(cx + demiLargeur, y, 160 - cx - demiLargeur, 2, couleur)
        }
    }
}

namespace Deroulement {
    export enum Etat {
        Demarrage, Intro, Studio, Titre, ChoixTutoriel, Tutoriel,
        Jeu, Pause, Initiales, FinPartie, Classement, Page
    }

    // Actions du menu du titre
    export const ACTION_JOUER = 0, ACTION_TUTORIEL = 1, ACTION_CLASSEMENT = 2, ACTION_INTRO = 4, ACTION_PAGE = 5
    export interface ElementMenu {
        cle: string                    // clé du catalogue (11 caractères au plus)
        action: number                 // ACTION_*
        valeur?: number                // ACTION_JOUER : valeur pour debutPartie ; ACTION_PAGE : numéro dans jeu.pages
    }

    export interface Scene {
        ms: number                                         // durée de la scène en ms
        // t = temps de l'intro, local = ms depuis le début de la scène
        dessin: (t: number, local: number) => void
        // premier sous-titre (clé du catalogue, 26 caractères au plus), écrit lettre par lettre
        ligne?: string
        ligneMs?: number                                   // il commence ligneMs après le début de la scène
        ligne2?: string                                    // deuxième sous-titre, si on veut (bande y 86 à 107)
        ligne2Ms?: number
    }

    // Une page du jeu ouverte depuis le menu du titre (dessinée sur le fond du titre, par exemple le
    // choix d'un niveau).
    export interface Page {
        entree?: () => void
        // true = retour au menu du titre (ou appelle Deroulement.jouer)
        actualisation: (i: Touches.EtatTouches) => boolean
        dessin: () => void
    }

    export interface Resultat { points: number; detail: number; estClasse?: boolean }

    export interface DescriptionJeu {
        catalogue?: { [cle: string]: string }              // le catalogue des textes du jeu (un texte par clé)
        demarrage?: () => void                             // après le noyau : images, palettes, données du jeu
        apparence?: (m: number) => void                    // palette et couleur de fond pour l'état m (sans flash)
        scenesIntro?: Scene[]                              // scènes de l'intro ; sans scènes, la carte du studio suit
        // recette : appels à Son.ajouterNote(...) au temps de l'intro
        musiqueIntro?: () => void
        debutIntro?: () => void                            // l'intro commence (palette, etc.)
        finIntro?: () => void
        // la carte du titre commence avec l'apparition (avant le jingle)
        debutTitre?: () => void
        // fond et nom du jeu (Deroulement.dessinerNomJeu aide)
        dessinTitre: (tempsTitre: number, menuVisible: boolean) => void
        motifTitre?: number[]                              // hauteurs des notes du jingle (Son.motifTitre), 0 = silence
        tempsTitreMs?: number
        ligneTitre?: () => string                          // ligne sous le nom du jeu ; sinon « RECORD n INI »
        menu: ElementMenu[]                                // 1 à 8 choix (6 à 8 : deux colonnes), 11 caractères au plus
        pages?: Page[]
        debutPartie: (valeur: number) => void
        // peut appeler Deroulement.finirPartie(...) à la fin
        actualisationPartie: (dt: number, i: Touches.EtatTouches) => void
        dessinPartie: () => void
        // la pause s'ouvre (enlever les palettes de flash, arrêter les boucles)
        pausePartie?: () => void
        // la pause se ferme avec Reprendre et retourne au jeu ou au tutoriel
        reprisePartie?: () => void
        sortiePartie?: () => Resultat                      // quand on quitte par la pause (recommencer, titre) :
                                                           // fais tes propres comptes (données de sauvegarde) et
                                                           // rends le résultat à noter, ou null
        tutoriel?: Tutoriel.Plan
        // paires étiquette et valeur (2 au plus) au-dessus des points
        lignesFinPartie?: (o: Sauvegarde.Issue) => string[]
        recordFinPartie?: (points: number) => number       // record du mode AVANT cette partie (>= 0) pour la
                                                           // ligne « Record » et le clignotement NOUVEAU RECORD ;
                                                           // -1 = pas de ligne ; appelé une fois dans
                                                           // Deroulement.finirPartie avant Sauvegarde.inscrirePoints
                                                           // (absent : Sauvegarde.record)
        texteDetail?: (v: number) => string                // texte du détail dans le classement ("" = aucun)
        objetsTest?: () => number                          // nombre d'objets du jeu pour la ligne de diagnostic
    }

    let g: DescriptionJeu = null
    let etatEnCours = Etat.Demarrage
    let pauseDepuis = Etat.Jeu
    let ageEtat = 0
    let derniereImage = 0
    let tutorielPropose = false
    let valeurChoisie = 0
    let issue: Sauvegarde.Issue = null
    let recordAvantPartie = -2            // record avant la partie, -1 = pas de ligne, -2 = pas de fonction
                                          // (choisi seulement dans finirPartie : on entre dans Etat.FinPartie
                                          // seulement après finirPartie)
    const APRES_FIN_PARTIE = 0, APRES_RECOMMENCER = 1, APRES_TITRE = 2
    let apresInitiales = APRES_FIN_PARTIE
    let horlogeTitre = 0
    let apparitionTitreEnCours = false
    let volumePause = 0
    let numeroPage = 0
    let ips = 0, images = 0, horlogeImages = 0, derniereDureeImage = 0

    function estAppuye(i: Touches.EtatTouches, bit: number): boolean { return (i.appuye & bit) != 0 }

    // ============================================================ ce que les jeux peuvent appeler

    // Lance le modèle avec les fonctions du jeu. À appeler une fois, depuis main.ts du jeu (au premier niveau).
    export function lancer(description: DescriptionJeu): void {
        g = description
        if (g.catalogue) Textes.reglerCatalogueJeu(g.catalogue)
        Sauvegarde.charger()
        Son.preparer()
        scene.setBackgroundColor(ReglagesJeu.COULEUR_FOND)
        image.setPalette(ReglagesJeu.PALETTE)
        if (g.demarrage) g.demarrage()
        Touches.preparer()
        derniereImage = game.runtime()
        game.onUpdate(traiterImage)
        game.onPaint(dessiner)
        if (Noyau.TEST_ETAT_DEPART >= 0) sauterPourTest(Noyau.TEST_ETAT_DEPART)
        else finirDemarrage()
    }

    export function etatActuel(): number { return etatEnCours }
    export function age(): number { return ageEtat }
    export function tempsTitre(): number { return horlogeTitre }
    export function derniereIssue(): Sauvegarde.Issue { return issue }
    export function valeurPartie(): number { return valeurChoisie }

    // Lance une partie avec une valeur (niveau, défi …). On peut aussi l'appeler depuis une Page.
    export function jouer(valeur: number): void {
        valeurChoisie = valeur
        issue = null
        Ecran.effacer()
        if (g.apparence) g.apparence(Etat.Jeu)
        g.debutPartie(valeur)
        entrer(Etat.Jeu)
    }

    // Le jeu termine une partie (après sa propre animation de fin) : note les points et le détail (dans les 5
    // meilleurs, sauf si classe = false), joue le motif de fin et montre les Initiales (5 meilleurs) ou la fin de
    // partie. Remplis avant les données de sauvegarde du jeu. jeu.recordFinPartie (si elle existe) est appelée
    // exactement une fois ici, avant toute note.
    export function finirPartie(points: number, detail: number, estClasse?: boolean): void {
        recordAvantPartie = g.recordFinPartie ? g.recordFinPartie(Math.max(0, Math.floor(points))) : -2
        if (estClasse === false) {
            Sauvegarde.enregistrer()
            issue = { nouveauRecord: false, rang: -1, points: Math.max(0, Math.floor(points)), detail: detail }
        } else issue = Sauvegarde.inscrirePoints(points, detail)
        apresInitiales = APRES_FIN_PARTIE
        Son.jouer(Son.FIN_PARTIE)
        entrer(issue.rang >= 0 ? Etat.Initiales : Etat.FinPartie)
    }

    // Ouvre jeu.pages[i] depuis n'importe quel état (souvent depuis le jeu ou une autre page) : résultat, atelier,
    // carte … La page rend true dans actualisation() pour aller au titre, ou appelle elle-même
    // Deroulement.ouvrirPage(j) ou Deroulement.jouer(valeur). Un numéro hors limites est ignoré. Palette : celle du
    // titre, comme sur la carte du titre.
    export function ouvrirPage(i: number): void {
        if (!g.pages || i < 0 || i >= g.pages.length) return
        numeroPage = i
        Ecran.effacer()
        appliquerApparence(Etat.Titre)
        entrer(Etat.Page)
    }

    // Retour à la carte du titre (avec l'animation du nom et le jingle).
    export function allerAuTitre(): void { afficherTitre(true) }

    // ============================================================ machine à états

    function entrer(m: Etat): void {
        const avant = etatEnCours
        if (m == Etat.Pause && (avant == Etat.Jeu || avant == Etat.Tutoriel)) {
            pauseDepuis = avant
            volumePause = Son.cran()
        }
        if (Noyau.JOURNAL_ETAT) console.log("MODE " + m + " from=" + avant + " ms=" + control.millis())
        etatEnCours = m
        ageEtat = 0
        Touches.oublier()
        switch (m) {
            case Etat.Pause:
                // enlever les palettes de flash du jeu
                if (avant == Etat.Jeu || avant == Etat.Tutoriel) {
                    if (g.pausePartie) g.pausePartie()
                }
                appliquerApparence(pauseDepuis)
                ouvrirPause(pauseDepuis == Etat.Tutoriel)
                break
            case Etat.Initiales:
                ouvrirInitiales(issue ? issue.rang : 0, issue ? issue.points : 0)
                break
            case Etat.Page:
                if (g.pages && g.pages[numeroPage].entree) g.pages[numeroPage].entree()
                break
            default:
                break
        }
    }

    function appliquerApparence(m: Etat): void {
        if (g.apparence) g.apparence(m)
        else {
            image.setPalette(ReglagesJeu.PALETTE)
            scene.setBackgroundColor(ReglagesJeu.COULEUR_FOND)
        }
    }

    function finirDemarrage(): void {
        if (Noyau.INTRO) lancerIntro()
        else afficherTitre(true)
    }

    function aUneIntro(): boolean { return !!g.scenesIntro && g.scenesIntro.length > 0 }

    function lancerIntro(): void {
        introMs = 0
        if (aUneIntro()) for (const s of g.scenesIntro) introMs += s.ms
        tempsCinema = aUneIntro() ? Math.min(Noyau.INTRO_DEPART_MS, introMs) : 0
        cinemaDernier = game.runtime()
        for (let i = 0; i < 2; i++) { cleLigne[i] = ""; longueurLigne[i] = 0 }
        preparerStudio()
        if (aUneIntro()) {
            if (g.debutIntro) g.debutIntro()
            Son.lancerMusique(g.musiqueIntro)
            entrer(Etat.Intro)
        } else lancerStudio()
    }

    function lancerStudio(): void {
        tempsCinema = introMs
        if (g.finIntro) g.finIntro()
        appliquerApparence(Etat.Studio)           // l'apparence du jeu s'applique quand même (sa propre préparation) …
        // … puis la palette fixe du studio ; afficherTitre remet celle du titre
        image.setPalette(PALETTE_STUDIO)
        scene.setBackgroundColor(S_ENCRE)
        Son.jouerJingleStudio()
        entrer(Etat.Studio)
    }

    // Titre. avecApparition = animation du nom, jingle, menu après Noyau.TITRE_APPARITION_MS.
    function afficherTitre(avecApparition: boolean): void {
        appliquerApparence(Etat.Titre)
        Ecran.effacer()
        if (avecApparition) {
            choixTitre = 0
            titreARefaire = true
            horlogeTitre = 0
            apparitionTitreEnCours = true
            if (g.debutTitre) g.debutTitre()
            Son.jouerMotifTitre(g.motifTitre, g.tempsTitreMs)
        } else apparitionTitreEnCours = false
        entrer(Etat.Titre)
    }

    function lancerTutoriel(): void {
        if (!g.tutoriel) { afficherTitre(false); return }
        Ecran.effacer()
        if (g.apparence) g.apparence(Etat.Tutoriel)
        Tutoriel.lancer(g.tutoriel)
        entrer(Etat.Tutoriel)
    }

    // Écrit « #volume » quand le menu de pause se ferme, seulement si le cran de volume a changé.
    function fermerPause(): void {
        if (Son.cran() != volumePause) {
            Sauvegarde.enregistrerVolume(Son.valeurVolume())
            volumePause = Son.cran()
        }
    }

    // Pause -> Recommencer ou Menu principal pendant une partie : garder ce que la partie a gagné, demander les
    // initiales si elle entre dans les 5 meilleurs, puis faire le choix.
    function quitterPartie(ensuite: number): void {
        const r = g.sortiePartie ? g.sortiePartie() : null
        // données du jeu, écrites seulement si elles ont changé
        if (!r || !(r.points > 0)) { if (g.sortiePartie) Sauvegarde.enregistrer() }
        else {
            if (r.estClasse === false) {
                Sauvegarde.enregistrer()
                issue = null
            } else {
                issue = Sauvegarde.inscrirePoints(r.points, r.detail)
                if (issue.rang >= 0) {
                    apresInitiales = ensuite
                    entrer(Etat.Initiales)
                    return
                }
            }
        }
        finirSortie(ensuite)
    }

    function finirSortie(ensuite: number): void {
        if (ensuite == APRES_RECOMMENCER) jouer(valeurChoisie)
        else if (ensuite == APRES_TITRE) afficherTitre(true)
        else entrer(Etat.FinPartie)
    }

    function traiterImage(): void {
        const instant = game.runtime()
        const dt = Math.min(Noyau.MAX_DUREE_IMAGE_MS, Math.max(0, instant - derniereImage)); derniereImage = instant
        actualiser(dt, Touches.lire())
    }

    function actualiser(dt: number, i: Touches.EtatTouches): void {
        ageEtat += dt
        derniereDureeImage = dt
        images++
        horlogeImages += dt
        if (horlogeImages >= 1000) { ips = images; images = 0; horlogeImages -= 1000 }
        // les bandeaux restent figés pendant que le menu de pause est affiché
        if (etatEnCours != Etat.Pause) Ecran.actualiser(dt)
        if (etatEnCours == Etat.Titre || etatEnCours == Etat.ChoixTutoriel
            || etatEnCours == Etat.Classement || etatEnCours == Etat.Page) horlogeTitre += dt

        switch (etatEnCours) {
            case Etat.Demarrage:
                break
            case Etat.Intro:
                if (actualiserCinema(i.appuye)) {
                    Son.arreterTout()
                    lancerStudio()
                }
                break
            case Etat.Studio:
                if (actualiserCinema(i.appuye)) {
                    Son.arreterTout()
                    afficherTitre(true)
                }
                break
            case Etat.Titre: {
                if (apparitionTitreEnCours) {
                    if (horlogeTitre < Noyau.TITRE_APPARITION_MS) break
                    apparitionTitreEnCours = false
                    if (!tutorielPropose && g.tutoriel) {
                        tutorielPropose = true
                        entrer(Etat.ChoixTutoriel)
                        break
                    }
                }
                const k = actualiserTitre(i)
                if (k >= 0) {
                    const element = g.menu[k]
                    if (element.action == ACTION_JOUER) jouer(element.valeur === undefined ? 0 : element.valeur)
                    else if (element.action == ACTION_TUTORIEL) lancerTutoriel()
                    else if (element.action == ACTION_CLASSEMENT) entrer(Etat.Classement)
                    else if (element.action == ACTION_INTRO) { if (Noyau.INTRO) lancerIntro() }
                    else if (element.action == ACTION_PAGE && g.pages
                        && element.valeur !== undefined && element.valeur < g.pages.length) {
                        ouvrirPage(element.valeur)
                    }
                }
                break
            }
            case Etat.ChoixTutoriel:
                if (estAppuye(i, Touches.A)) { Son.jouer(Son.MENU_OK); lancerTutoriel() }
                else if (estAppuye(i, Touches.B)) { Son.jouer(Son.MENU_RETOUR); afficherTitre(false) }
                break
            case Etat.Tutoriel: {
                if (estAppuye(i, Touches.MENU)) { entrer(Etat.Pause); break }
                const e = Tutoriel.actualiser(dt, i)
                if (e == Tutoriel.Evenement.Termine) jouer(0)
                else if (e == Tutoriel.Evenement.Abandonne) afficherTitre(true)
                break
            }
            case Etat.Jeu:
                if (estAppuye(i, Touches.MENU)) { entrer(Etat.Pause); break }
                g.actualisationPartie(dt, i)
                break
            case Etat.Pause: {
                const a = actualiserPause(i)
                if (a == PAUSE_REPRENDRE) {
                    fermerPause()
                    const retour = pauseDepuis
                    entrer(retour)
                    if (g.reprisePartie) g.reprisePartie()      // retour au jeu ou au tutoriel (pendant de pausePartie)
                    derniereImage = game.runtime()
                } else if (a == PAUSE_RECOMMENCER) {
                    fermerPause()
                    quitterPartie(APRES_RECOMMENCER)               // Recommencer existe seulement pendant une partie
                } else if (a == PAUSE_TITRE) {
                    fermerPause()
                    if (pauseDepuis == Etat.Tutoriel) {
                        Tutoriel.arreter()
                        afficherTitre(true)
                    } else quitterPartie(APRES_TITRE)
                }
                break
            }
            case Etat.Initiales: {
                if (ageEtat <= Noyau.FIN_PARTIE_BLOCAGE_MS) break
                const s = actualiserInitiales(i)
                if (s) {
                    if (issue) Sauvegarde.noterInitiales(issue.rang, s)
                    finirSortie(apresInitiales)
                }
                break
            }
            case Etat.FinPartie:
                if (ageEtat > Noyau.FIN_PARTIE_BLOCAGE_MS && estAppuye(i, Touches.A)) jouer(valeurChoisie)
                else if (ageEtat > Noyau.FIN_PARTIE_BLOCAGE_MS && estAppuye(i, Touches.B)) afficherTitre(true)
                break
            case Etat.Classement:
                if (estAppuye(i, Touches.A) || estAppuye(i, Touches.B)) {
                    Son.jouer(Son.MENU_RETOUR); afficherTitre(false)
                }
                break
            case Etat.Page:
                if (g.pages[numeroPage].actualisation(i) && etatEnCours == Etat.Page) afficherTitre(false)
                break
        }
    }

    function dessiner(): void {
        switch (etatEnCours) {
            case Etat.Intro:
            case Etat.Studio:
                dessinerCinema()
                break
            case Etat.Titre:
                g.dessinTitre(horlogeTitre, !apparitionTitreEnCours)
                if (!apparitionTitreEnCours) dessinerTitreMenu()
                break
            case Etat.ChoixTutoriel:
                g.dessinTitre(horlogeTitre, false)
                // sous un nom du jeu sur deux lignes (dessinerNomJeu depuis y 8 à 12 finit au plus à y 44)
                Ecran.dessinerCadre(8, 46, 152, 106)
                Ecran.ecrireAuMilieu(Textes.texte("TUT_Q"), 56, ReglagesJeu.COULEUR_ACCENT)
                Ecran.surface().fillRect(20, 67, 120, 1, ReglagesJeu.COULEUR_CADRE)
                Ecran.ecrireAuMilieu(Textes.texte("TUT_YES"), 74, ReglagesJeu.COULEUR_TEXTE)
                Ecran.ecrireAuMilieu(Textes.texte("TUT_NO"), 88, ReglagesJeu.COULEUR_PALE)
                break
            case Etat.Classement:
                g.dessinTitre(horlogeTitre, false)
                dessinerClassement()
                break
            case Etat.Page:
                g.dessinTitre(horlogeTitre, false)
                g.pages[numeroPage].dessin()
                break
            case Etat.Tutoriel:
                Tutoriel.dessiner()
                break
            case Etat.Jeu:
                g.dessinPartie()
                break
            case Etat.Pause:
                if (pauseDepuis == Etat.Tutoriel) Tutoriel.dessiner()
                else g.dessinPartie()
                dessinerPause()
                break
            case Etat.Initiales:
                g.dessinPartie()
                dessinerInitiales()
                break
            case Etat.FinPartie:
                g.dessinPartie()
                dessinerFinPartie(Math.idiv(ageEtat, 500) % 2 == 0)
                break
            default:
                break
        }
        if (Noyau.DIAGNOSTIC) Ecran.dessinerDiagnostic(ips, derniereDureeImage, etatEnCours,
            g.objetsTest ? g.objetsTest() : 0)
    }

    // Noyau.TEST_ETAT_DEPART : sauter tout de suite dans un état, pour tester une seule partie du programme.
    function sauterPourTest(m: number): void {
        tutorielPropose = true
        switch (m) {
            case Etat.Intro: case Etat.Studio: lancerIntro(); if (m == Etat.Studio) lancerStudio(); break
            case Etat.Titre: afficherTitre(false); break
            case Etat.ChoixTutoriel: afficherTitre(false); entrer(Etat.ChoixTutoriel); break
            case Etat.Tutoriel: lancerTutoriel(); break
            case Etat.Jeu: jouer(0); break
            case Etat.Pause: jouer(0); entrer(Etat.Pause); break
            case Etat.Initiales:
                jouer(0)
                issue = { nouveauRecord: true, rang: 0, points: 123, detail: 0 }
                entrer(Etat.Initiales)
                break
            case Etat.FinPartie:
                jouer(0)
                issue = { nouveauRecord: false, rang: -1, points: 42, detail: 0 }
                entrer(Etat.FinPartie)
                break
            case Etat.Classement: afficherTitre(false); entrer(Etat.Classement); break
            default: finirDemarrage(); break
        }
    }

    // ============================================================ cadre de l'intro et carte du studio

    let introMs = 0
    // ligne du temps de l'intro et de la carte du studio en ms (la carte commence à introMs)
    let tempsCinema = 0
    let cinemaDernier = 0
    const cleLigne = ["", ""]
    const longueurLigne = [0, 0]
    const texteLigne = ["", ""]
    // lettres de la carte du studio, calculées une seule fois
    let studioPret = false
    const lettres1: string[] = []
    const lettres2: string[] = []
    const lettreX1: number[] = []
    const lettreX2: number[] = []
    let studioX1 = 0, studioX2 = 0

    function preparerStudio(): void {
        if (studioPret) return
        studioPret = true
        const nom1 = Textes.NOM_STUDIO_1, nom2 = Textes.NOM_STUDIO_2
        for (let i = 0; i < nom1.length; i++) {
            lettres1.push(nom1.charAt(i))
            lettreX1.push(Ecran.largeurGrand(nom1.substr(0, i + 1), 2) - Ecran.largeurGrand(lettres1[i], 2))
        }
        for (let i = 0; i < nom2.length; i++) {
            lettres2.push(nom2.charAt(i))
            lettreX2.push(Ecran.largeurGrand(nom2.substr(0, i + 1), 2) - Ecran.largeurGrand(lettres2[i], 2))
        }
        studioX1 = (160 - Ecran.largeurGrand(nom1, 2)) >> 1
        studioX2 = (160 - Ecran.largeurGrand(nom2, 2)) >> 1
    }

    // Temps de l'intro en ms (pour les scènes du jeu qui en ont besoin en dehors de dessiner).
    export function tempsIntro(): number { return tempsCinema }

    // true = cette partie est finie (intro -> carte du studio, carte du studio -> titre).
    // La ligne du temps suit game.runtime() (la vraie horloge, par pas d'au plus Noyau.INTRO_MAX_PAS_MS) et pas
    // la durée d'image limitée à 50 ms : l'intro garde ainsi sa durée et reste en accord avec la musique, même
    // quand l'appareil saute des images.
    function actualiserCinema(bitsAppuyes: number): boolean {
        const instant = game.runtime()
        let pas = instant - cinemaDernier
        cinemaDernier = instant
        if (pas < 0) pas = 0
        if (pas > Noyau.INTRO_MAX_PAS_MS) pas = Noyau.INTRO_MAX_PAS_MS
        tempsCinema += pas
        const passer = (bitsAppuyes & (Touches.A | Touches.B)) != 0
        if (etatEnCours == Etat.Intro) {
            if (passer && tempsCinema >= Noyau.PASSER_APRES_MS) return true
            Son.actualiserMusique(tempsCinema)
            return tempsCinema >= introMs
        }
        const tempsStudio = tempsCinema - introMs
        if (passer && tempsStudio >= Noyau.STUDIO_PASSER_MS) return true
        return tempsStudio >= Noyau.STUDIO_MS
    }

    function dessinerCinema(): void {
        if (etatEnCours == Etat.Intro) {
            let debutScene = 0
            for (let k = 0; k < g.scenesIntro.length; k++) {
                const scene = g.scenesIntro[k]
                if (tempsCinema < debutScene + scene.ms || k == g.scenesIntro.length - 1) {
                    scene.dessin(tempsCinema, tempsCinema - debutScene)
                    dessinerSousTitre(scene, debutScene)
                    break
                }
                debutScene += scene.ms
            }
        } else dessinerStudio(tempsCinema - introMs)
        dessinerBandes()
    }

    // texte qui s'écrit à la machine (1 caractère toutes les Noyau.FRAPPE_MS_PAR_CARACTERE), gardé de côté par
    // emplacement (pas de nouveau texte à chaque image)
    function texteTape(emplacement: number, cle: string, debutMs: number): string {
        const entier = Textes.texte(cle)
        const n = Math.idiv(tempsCinema - debutMs, Noyau.FRAPPE_MS_PAR_CARACTERE) + 1
        if (n >= entier.length) return entier
        if (n <= 0) return ""
        if (cleLigne[emplacement] != cle || longueurLigne[emplacement] != n) {
            cleLigne[emplacement] = cle
            longueurLigne[emplacement] = n
            texteLigne[emplacement] = entier.substr(0, n)
        }
        return texteLigne[emplacement]
    }

    // on centre le texte entier, pour que la machine à écrire écrive de gauche à droite
    function ecrireTape(emplacement: number, cle: string, debutMs: number, y: number, couleur: number): void {
        const entier = Textes.texte(cle)
        const s = texteTape(emplacement, cle, debutMs)
        if (s.length == 0) return
        Ecran.surface().print(s, (160 - entier.length * 6) >> 1, y, couleur, image.font8)
    }

    // Bande des sous-titres d'une scène : elle monte depuis y 108 (une ligne : haut 92, deux lignes : haut 86), puis
    // le texte s'écrit.
    function dessinerSousTitre(scene: Scene, debutScene: number): void {
        if (!scene.ligne) return
        const t0 = debutScene + (scene.ligneMs === undefined ? 0 : scene.ligneMs)
        if (tempsCinema < t0) return
        const deux = !!scene.ligne2
        const haut = deux ? 86 : 92
        const y0 = Anim.melanger(108, haut,
            Anim.adoucirFin(Anim.progres(tempsCinema, t0, t0 + Noyau.SOUS_TITRE_GLISSE_MS)))
        Ecran.surface().fillRect(0, y0, 160, 108 - y0, ReglagesJeu.COULEUR_FOND)
        const debut = t0 + Noyau.SOUS_TITRE_GLISSE_MS
        if (tempsCinema < debut) return
        ecrireTape(0, scene.ligne, debut, deux ? 87 : 96, ReglagesJeu.COULEUR_TEXTE)
        const moment2 = debutScene + (scene.ligne2Ms === undefined ? 1000 : scene.ligne2Ms)
        if (deux && tempsCinema >= moment2) ecrireTape(1, scene.ligne2, moment2, 97, ReglagesJeu.COULEUR_TEXTE)
    }

    // Bandes noires du cinéma, astuce pour passer (seulement quand A ou B passe vraiment), barre d'avancement sur
    // l'intro et la carte du studio. Couleurs : les rôles du jeu dans l'intro, les numéros fixes du studio
    // sur la carte.
    function dessinerBandes(): void {
        const studio = etatEnCours == Etat.Studio
        const encre = studio ? S_ENCRE : ReglagesJeu.COULEUR_FOND
        const texte = studio ? S_BLANC : ReglagesJeu.COULEUR_TEXTE
        Ecran.surface().fillRect(0, 0, 160, 12, encre)
        Ecran.surface().fillRect(0, 108, 160, 12, encre)
        const tempsStudio = tempsCinema - introMs
        if ((etatEnCours == Etat.Intro && tempsCinema >= Noyau.PASSER_APRES_MS)
            || (studio && tempsStudio >= Noyau.STUDIO_PASSER_MS)) {
            const passer = Textes.texte("SKIP")
            Ecran.ecrireMalin(passer, (160 - passer.length * 6) >> 1, 109, texte)
        }
        // barre d'avancement à y 118 : une astuce en font8 avec un accent (y 109 à 115) garde 2 pixels d'écart
        const total = introMs + Noyau.STUDIO_MS
        Ecran.surface().fillRect(12, 118, 136, 1, studio ? S_GRIS : ReglagesJeu.COULEUR_CADRE)
        Ecran.surface().fillRect(12, 118, Math.idiv(136 * Math.min(tempsCinema, total), total), 1, texte)
    }

    // ============================================================ la figure du Calliope Hacker
    // Le Calliope Hacker apparaît dans chaque jeu, au moins dans l'intro. C'est une image en pixels de 64 sur 40 :
    // une personne en sweat à capuche, vue de dos, à son bureau, avec un écran plein de code, une Calliope mini
    // (étoile, LED en cœur) et le GameKit, une chaise et des baskets turquoise, un chat qui dort et un sac à dos
    // turquoise. Elle est dessinée avec les numéros fixes de PALETTE_STUDIO ; un jeu qui montre la figure ailleurs
    // choisit lui-même cette palette (ou remplace les numéros par ses propres couleurs).
    // Les constantes S_ sont les couleurs du studio. Les numéros de la palette :
    //   0 transparent, 1 blanc, 2 jaune, 3 turquoise, 4 turquoise foncé, 5 bleu clair, 6 bleu, 7 rouge,
    //   8 bois, 9 bois foncé, 10 gris clair, 11 gris, 12 mur éclairé, 13 sweat noir, 14 peau, 15 encre de la carte.
    export const PALETTE_STUDIO = hex`000000ffffffffd23f2ee6d613998f7fd4ff2f6fe0ef3b45c58a4c7a4a26a7b0c6565d782b396607070be8a07a1a2038`
    export const HACKER = img`
        . . . . . . . . . . . . . . . . d d d d d . . . . . . . . . . . . . . . c . . . . . . . . . . . . . . . . . . . . . . . . . . .
        . . . . . . . . . . . . . . d d d d d d d 5 . . . . . c . c . b b b b b b b b b b b b b b b b b b b b b b . . . . . . . . . . .
        . . . . . . . . . . . . . d b b d d d d d d 5 . c . c . c . c d d d d d d d d d d d d d d d d d d d d d d . . . . . . . . . . .
        . . . . . . . . . . . . d b d d d d d d d d d 5 . c . c c c c d d f f f f f f f f f f f f f f f f f f d d . . . . . . . . . . .
        . . . . . . . . . . . . d b d d d d d d d d d 5 c c c c c c c d d f 5 5 5 5 5 5 f f f f f f f f f f f d d . c . . . . . . . . .
        . . . . . . . . . . . d b d d d d d d d d d d d 5 c c c c c c d d f f f f f f f f f f f f f f f f f f d d c . c . . . . . . . .
        . . . . . . . . . . . d d d d d d d d d d d d d 5 c c c c c c d d f f f 2 2 2 2 2 2 2 2 2 f f f f f f d d . c . c . . . . . . .
        . . . . . . . . . . . d d d d d d d d d d d d d 5 c c c c c c d d f f f f f f f f f f f f f f f f f f d d c c c . c . . . . . .
        . . . . . . . . . . . d d d d d d d d d d d d d 5 c c c c c c d d f f f 3 3 3 3 3 f f f f f f f f f f d d c c c c . c . . . . .
        . . . . . . . . . . . d d d d d d d d d d d d d 5 c c c c c c d d f f f f f f f f f f f f f f f f f f d d c c 2 2 c . c 2 2 . .
        . . . . . . . . . . . b d d d d d d d d d d d d 5 c c c c c c d d f f f f f 7 7 7 7 7 7 7 7 f f f f f d d c c 2 6 6 6 6 6 2 . .
        . . . . . . . . . . d d b d d d d d d d d d d d d 5 c c c c c d d f f f f f f f f f f f f f f f f f f d d c 6 6 6 6 6 6 6 6 6 .
        . . . . . . . . . d d d d b b d d d d d d d d d d d 5 c c c c d d f f f 5 5 5 5 5 5 5 5 5 5 5 f f f f d d 2 6 6 6 7 6 7 6 6 6 2
        . . . . . . d d d d d d d d d b b b b d d d d d d d d 5 c c c d d f f f f f f f f f f f f f f f f f f d d 2 6 6 6 7 7 7 6 6 6 2
        . . . . . d 3 3 3 3 3 3 d d d d d d d d d d d d d d d d 5 c c d d f 6 6 6 6 f f f f f f f f f f f f f d d c 6 6 6 6 7 6 6 6 6 .
        . . . . d 3 3 3 3 3 3 3 3 d d d d d d d d d d d d d d d d 5 c d d d d d d d d d d d d d d d d d d d d d d c c 2 6 6 6 6 6 2 . c
        . . . . d 3 3 3 3 3 3 3 4 d d d d d d d d d d d d b d d d d 5 d d d d d d d d d d d d d d d d d d d d d d c c 2 2 c d c 2 2 c .
        . . . . d 3 3 3 3 3 3 3 4 d d d d d d d d d d d d d b d d d d 5 c c c c c c c c c b b b c c c c c c c c c c c c c c c c . c . .
        . . . . d 4 3 3 3 3 3 3 4 d d d d d d d d d d d d d d b d d d d d e e c c c b b b b b b b b b c c c c c c c c c c c c . c . c .
        . . . . d 4 3 3 3 3 3 3 4 d d d d d d d d d d d d d d d b d d d d e e d d d 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9
        . . . . d 4 3 3 3 3 3 3 4 d d d d d d d d d d d d d d d d 6 b 5 b 3 b 7 b d 8 8 8 8 8 8 8 8 8 8 d d d d d d d d d d d d 8 8 8 8
        . . . . d 4 3 3 3 3 3 3 4 d d d d d d d d d d d d d d d 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 d d 1 d d a b a d 7 d 7 d d 8 8 8
        . . . . d 4 4 3 3 3 3 4 4 d d d d d d d d d d d d d d d 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 d 1 1 1 d d d d d 7 d 7 d d 8 8 8
        . . . . d 4 4 3 3 3 3 4 4 d d d d d d d d d d d d d d d d 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 d 1 d d d d d d d d d d 8 8 8 8
        . . . . . d 4 4 3 3 4 4 d d d d d d d d d d d d d d d d d d d d 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9
        . . . . . d 4 4 4 4 4 4 4 d d d d d d d d d d d d d d d d d d d d b 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9
        . . . . . . d 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 d d d d d d d d d d d d c c c c c c c c c c c b b c c . c . c . c . . b a a a a a a
        . . . . . . . d d d d d d d d d d d d d d d d d d d d d d d d d d d c c c c c c c c c c c b b c . c . c . . . . . b a a a a a a
        . . . . . . . . . . . . . . . . . d d . d d d d d . c d d d d d b . c . c . c . c . c . c b b . c . . . . . . . . b a a a a a a
        . . . . . . . . . . . . . . . . . d d . d d d d d . . c d d d d b c . c . c . c . c . c . b b . . 4 3 3 3 4 . . . b a b b b b a
        . . . . . . . . . . . . . . . . . d d . d d d d d . . . d d d d b . . . c . . . . . . . . b b . 4 3 3 3 3 3 4 . . b a a a a a a
        . . . . . . . . . . . . . . . . . d d 3 3 3 3 3 3 3 . . d d d d b . . . . . . . . . . . . b b . 4 3 d d d 3 4 . . b a a a a a a
        . . d . . . d . . . . . . . . . . d d 3 1 3 3 3 3 3 . . d d d d b . . . . . . . . . . . . b b . 4 3 3 3 3 3 4 . . b a a a a a a
        . . d d . d d . . . . . . . . . . d d 1 1 1 1 1 1 1 . . d d d d b . . . . . . . . . . . . b b . 4 3 3 3 3 3 4 . . b a b b b b a
        . d 1 1 1 1 1 d 1 1 . . . . . . . d d . . . . . . . . 3 3 3 3 3 3 3 3 . . . . . . . . . . b b . 4 3 b b b 3 4 . . b a a a a a a
        . 1 1 d 1 1 1 1 1 1 1 d d d d d d d d d d d d d d . 3 3 1 3 3 3 3 3 3 3 . . . . . . . . . b b . 4 3 3 3 3 3 4 . . b a a a a a a
        d 1 1 1 1 1 1 d d 1 1 . . . . d d . . . . . . d d . 1 1 1 1 1 1 1 1 1 1 . . . . . . . . . b b . 4 3 3 3 3 3 4 . . b a a a a a a
        4 3 3 3 3 3 3 3 3 3 4 . . . . b b . . . . . . b b . . . . . . . . . . . . . . . . . . . . b b . . 4 4 4 4 4 . . . b a b b b b a
        . 4 4 4 4 4 4 4 4 4 . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . b a a a a a a
        . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . b a a a a a a
    `
    // Dessine HACKER avec son coin en haut à gauche en (x, y) ; la palette, c'est à celui qui appelle de la choisir.
    export function dessinerHacker(x: number, y: number): void {
        Ecran.surface().drawTransparentImage(HACKER, x, y)
    }

    const S_BLANC = 1, S_JAUNE = 2, S_TURQUOISE = 3, S_TURQUOISE_FONCE = 4,
        S_BLEU = 6, S_GRIS = 11, S_NOIR = 13, S_ENCRE = 15
    // figure sur la carte (64 sur 40, y 14 à 53, nom du studio à partir de y 56)
    const HX = 48, HY = 14

    // Carte du studio (temps comptés depuis le début de la carte, tempsCarte). Palette fixe du studio (lancerStudio).
    // De 0 à 500 ms, la figure monte depuis le bas ; l'écran reste noir jusqu'à 600 ms, s'allume en blanc (l'écran
    // seulement), et à partir de 680 ms le code de HACKER s'écrit encore et encore (curseur 30 ms par colonne, 6 lignes
    // de 18 colonnes, puis 360 ms complet) ; les LED en cœur du Calliope mini s'éteignent ligne par ligne, par pas
    // de 128 ms (quatre états). Les deux continuent jusqu'à la fin de la carte : l'image ne reste jamais figée (deux
    // images à 200 ou 300 ms d'écart diffèrent toujours).
    function dessinerStudio(tempsCarte: number): void {
        const s = Ecran.surface()
        s.fillRect(0, 12, 160, 96, S_ENCRE)
        dessinerHacker(HX, HY)
        if (tempsCarte < 680) s.fillRect(HX + 33, HY + 3, 18, 12, tempsCarte < 600 ? S_NOIR : S_BLANC)
        else {
            const p = Math.idiv(tempsCarte - 680, 30) % 120
            if (p < 108) {
                const trait = Math.idiv(p, 18), colonne = p % 18
                s.fillRect(HX + 33 + colonne, HY + 4 + 2 * trait, 18 - colonne, 1, S_ENCRE)
                s.fillRect(HX + 33, HY + 5 + 2 * trait, 18, 10 - 2 * trait, S_ENCRE)
            }
        }
        const b = (tempsCarte >> 7) & 3
        if (b > 0) s.fillRect(HX + 57, HY + 12, 3, b ^ (b >> 1), S_BLEU)
        const cache = Anim.melanger(40, 0, Anim.adoucirFin(Anim.progres(tempsCarte, 0, 500)))
        if (cache > 0) s.fillRect(HX, HY, 64, cache, S_ENCRE)
        // CALLIOPE arrive d'en haut, HACKER d'en bas, lettre par lettre (65 ms d'écart)
        for (let i = 0; i < lettres1.length; i++) {
            const t0 = 300 + i * 65
            if (tempsCarte < t0) break
            const y = Anim.melanger(-16, 56, Anim.adoucirFin(Anim.progres(tempsCarte, t0, t0 + 380)))
            Ecran.ecrireGrand(lettres1[i], studioX1 + lettreX1[i], y, 2, S_BLANC, S_TURQUOISE_FONCE)
        }
        for (let i = 0; i < lettres2.length; i++) {
            const t0 = 650 + i * 65
            if (tempsCarte < t0) break
            const y = Anim.melanger(124, 72, Anim.adoucirFin(Anim.progres(tempsCarte, t0, t0 + 380)))
            Ecran.ecrireGrand(lettres2[i], studioX2 + lettreX2[i], y, 2, S_BLANC, S_TURQUOISE_FONCE)
        }
        // deux traits d'étincelles passent une fois sur le nom
        dessinerReflet(tempsCarte, 1600, 600, 24, 136, 53)
        dessinerReflet(tempsCarte, 1900, 600, 136, 24, 69)
        // trait et PRÉSENTE (un mot de 11 lettres est complet à 1,4 s, avant que A ou B puisse quitter
        // la carte à 1,5 s)
        if (tempsCarte >= 900) {
            const w = Anim.melanger(0, 60, Anim.adoucirFin(Anim.progres(tempsCarte, 900, 1200)))
            s.fillRect(80 - (w >> 1), 88, w, 1, S_TURQUOISE)
        }
        if (tempsCarte >= 1000) ecrireTape(0, "PRESENTS", introMs + 1000, 92, S_JAUNE)
        // l'iris se ferme
        if (tempsCarte >= Noyau.STUDIO_MS - 700)
            Anim.dessinerIris(80, 60, Anim.melanger(110, 0,
                Anim.adoucirDebut(Anim.progres(tempsCarte, Noyau.STUDIO_MS - 700, Noyau.STUDIO_MS))), S_ENCRE)
    }

    function dessinerReflet(tempsCarte: number, t0: number, duree: number, x0: number, x1: number, y: number): void {
        if (tempsCarte < t0 || tempsCarte >= t0 + duree) return
        const x = Anim.melanger(x0, x1, Anim.adoucirDebutFin(Anim.progres(tempsCarte, t0, t0 + duree)))
        Ecran.surface().drawLine(x, y, x + 5, y + 18, S_BLANC)
        Ecran.surface().drawLine(x + 1, y, x + 6, y + 18, S_JAUNE)
        Ecran.surface().drawLine(x - 2, y - 1, x + 2, y - 1, S_BLANC)
        Ecran.surface().drawLine(x, y - 3, x, y + 1, S_BLANC)
    }

    // ============================================================ aide pour le nom du jeu au titre

    // Nom du jeu au titre, pour dessinTitre : ReglagesJeu.TITRE en grande police, un mot par ligne (2 lignes au plus ;
    // un « | » dans le titre choisit la coupure à la main), centré entre x0 et x1 (sinon toute la largeur, de 0 à 160),
    // à l'échelle 2 si une ligne tient dans x1 - x0 - 4 pixels, sinon à l'échelle 1.
    // Il tombe d'en haut en 600 ms avec un petit rebond, puis un reflet passe une fois dessus.
    // y0 = haut de la ligne 1 (à l'échelle 2, la ligne 2 commence à y0 + 17). Rend le y du bas.
    let lignesTitre: string[] = null
    export function dessinerNomJeu(tempsTitre: number, y0: number, couleur: number, ombre: number,
        couleurReflet: number, x0: number = 0, x1: number = 160): number {
        if (!lignesTitre) {
            lignesTitre = []
            const mots = ReglagesJeu.TITRE.split(ReglagesJeu.TITRE.indexOf("|") >= 0 ? "|" : " ")
            if (mots.length <= 2) for (const w of mots) lignesTitre.push(w)
            else {
                const moitie = Math.idiv(mots.length + 1, 2)
                let a = "", b = ""
                for (let k = 0; k < mots.length; k++) {
                    if (k < moitie) a += (a.length ? " " : "") + mots[k]
                    else b += (b.length ? " " : "") + mots[k]
                }
                lignesTitre.push(a); lignesTitre.push(b)
            }
        }
        let decalage = 0
        if (tempsTitre < 600)
            decalage = Anim.melanger(-34, 0, Anim.adoucirFin(Anim.progres(tempsTitre, 0, 600)))
        else if (tempsTitre < 760) decalage = -Math.idiv(Anim.triangle(tempsTitre - 600, 160) * 2, 1000)
        let y = y0, ecart = 0
        for (const s of lignesTitre) {
            const sc = Ecran.largeurGrand(s, 2) <= x1 - x0 - 4 ? 2 : 1
            // deux lignes : au moins 2 pixels entre l'ombre et la ligne suivante
            y += ecart
            Ecran.ecrireGrand(s, (x0 + x1 - Ecran.largeurGrand(s, sc)) >> 1, y + decalage, sc, couleur, ombre)
            y += sc * 8
            // sc = échelle ; l'ombre finit à 7 * sc + 1 : écart 0 (échelle 1) ou 1 (échelle 2)
            ecart = 3 - sc
        }
        if (tempsTitre >= 800 && tempsTitre < 1300) {
            const refletX = Anim.melanger(x0 + Math.idiv(30 * (x1 - x0), 160), x1 - Math.idiv(34 * (x1 - x0), 160),
                Anim.adoucirDebutFin(Anim.progres(tempsTitre, 800, 1300)))
            Ecran.surface().drawLine(refletX, y0 - 1, refletX + 6, y - 1, couleurReflet)
            Ecran.surface().drawLine(refletX + 1, y0 - 1, refletX + 7, y - 1, ReglagesJeu.COULEUR_TEXTE)
        }
        return y
    }

    // ============================================================ menu du titre

    let choixTitre = 0
    let titreMs = 0
    let dernierTempsTitre = 0
    let titreARefaire = true
    let titreRecord = -1, titreInitiales = "", titreTexte = ""
    let menuMesure = false, menuX = 14
    // Deux colonnes (6 à 8 choix), 11 caractères font8 au plus chacun (66 pixels). Plaquette de x-2 à x+6*longueur ;
    // flèche « > » du choix actuel : 5 pixels à partir de x-8 (x-7 quand elle balance d'un pixel), ombre un pixel
    // plus à droite. À gauche, x 10 : flèche de 2 à 6, plaquette de 8 à 76. À droite, x 90 : flèche de 82 à 86 ou
    // de 83 à 87, donc 5 ou 6 pixels libres à côté d'une plaquette de gauche de 11 caractères ; plaquette de 88 à 156
    // (l'écran va jusqu'à 159). Le bloc entier va de 2 à 156, centré.
    const MENU_X_GAUCHE = 10, MENU_X_DROITE = 90

    function aDeuxColonnes(): boolean { return g.menu.length > 5 }

    // Rend le numéro du choix validé, ou -1.
    function actualiserTitre(i: Touches.EtatTouches): number {
        const n = g.menu.length
        if (n == 0) return -1
        let choix = choixTitre
        if (!aDeuxColonnes()) {
            if (estAppuye(i, Touches.HAUT)) choix = (choix + n - 1) % n
            if (estAppuye(i, Touches.BAS)) choix = (choix + 1) % n
        } else {
            let colonne = choix >> 2, ligne = choix & 3
            const lignes = colonne == 0 ? Math.min(4, n) : n - 4
            if (estAppuye(i, Touches.HAUT)) ligne = (ligne + lignes - 1) % lignes
            if (estAppuye(i, Touches.BAS)) ligne = (ligne + 1) % lignes
            if (estAppuye(i, Touches.GAUCHE) || estAppuye(i, Touches.DROITE)) {
                colonne = 1 - colonne
                const lignes2 = colonne == 0 ? Math.min(4, n) : n - 4
                if (ligne >= lignes2) ligne = lignes2 - 1
            }
            choix = colonne * 4 + ligne
        }
        if (choix != choixTitre) { choixTitre = choix; titreMs = 0; Son.jouer(Son.MENU_DEPLACER) }
        if (estAppuye(i, Touches.A)) { Son.jouer(Son.MENU_OK); return choixTitre }
        return -1
    }

    function refaireTexteTitre(): void {
        if (g.ligneTitre) {
            if (!titreARefaire) return
            titreARefaire = false
            titreTexte = g.ligneTitre()
            return
        }
        const initiales = Sauvegarde.liste.length > 0 ? Sauvegarde.liste[0].initiales : ""
        if (!titreARefaire && titreRecord == Sauvegarde.record && titreInitiales == initiales) return
        titreARefaire = false
        titreRecord = Sauvegarde.record
        titreInitiales = initiales
        titreTexte = Sauvegarde.record > 0
            ? Textes.texte("BEST") + " " + Sauvegarde.record + (initiales.length > 0 ? " " + initiales : "") : ""
    }

    function dessinerTitreMenu(): void {
        refaireTexteTitre()
        const instant = game.runtime()
        titreMs += Math.max(0, Math.min(50, instant - dernierTempsTitre))
        dernierTempsTitre = instant
        if (titreTexte.length > 0)
            Ecran.ecrireMalinAvecOmbre(titreTexte, Ecran.milieuX(titreTexte), 45, ReglagesJeu.COULEUR_TEXTE)
        if (!menuMesure) {
            // une colonne : bord gauche du choix le plus large, centré
            menuMesure = true
            let w = 0
            for (const element of g.menu) w = Math.max(w, Textes.texte(element.cle).length)
            menuX = (160 - w * Noyau.LARGEUR_LETTRE) >> 1
        }
        const balancer = Math.idiv(titreMs, 300) % 2    // la flèche bouge d'un pixel toutes les 300 ms
        const deux = aDeuxColonnes()
        for (let k = 0; k < g.menu.length; k++) {
            const x = deux ? (k < 4 ? MENU_X_GAUCHE : MENU_X_DROITE) : menuX
            const y = 56 + (deux ? (k & 3) : k) * 12
            const s = Textes.texte(g.menu[k].cle)
            // chaque choix est posé sur une petite plaquette (lisible sur une scène de titre qui bouge) ; le choix
            // actuel en couleur d'accent
            const choix = k == choixTitre
            Ecran.surface().fillRect(x - 2, y - 2, s.length * Noyau.LARGEUR_LETTRE + 3, 11,
                choix ? ReglagesJeu.COULEUR_ACCENT : ReglagesJeu.COULEUR_FOND)
            if (choix) Ecran.ecrireAvecOmbre(">", x - 8 + balancer, y, ReglagesJeu.COULEUR_ACCENT)
            Ecran.surface().print(s, x, y,
                choix ? ReglagesJeu.COULEUR_ACCENT_TEXTE : ReglagesJeu.COULEUR_TEXTE, image.font8)
        }
    }

    // ============================================================ pause

    const PAUSE_RIEN = 0, PAUSE_REPRENDRE = 1, PAUSE_RECOMMENCER = 2, PAUSE_TITRE = 4
    const PAUSE_LIGNES = 4, PAUSE_LIGNE_VOLUME = 2
    const PAUSE_TEXTES_PARTIE = ["PA_RESUME", "PA_RESTART", "PA_VOLUME", "PA_QUIT"]
    const PAUSE_TEXTES_TUTORIEL = ["PA_RESUME", "PA_TUT_QUIT", "PA_VOLUME", "PA_QUIT"]
    let choixPause = 0
    let pauseDansTutoriel = false

    function ouvrirPause(dansTutoriel: boolean): void {
        choixPause = 0
        pauseDansTutoriel = dansTutoriel
    }

    function reglerVolume(l: number): void {
        if (l < 0 || l >= Son.nombreCrans() || l == Son.cran()) return
        Son.reglerCran(l)
        Son.jouer(Son.MENU_DEPLACER)       // un petit son au nouveau cran
    }

    function actualiserPause(i: Touches.EtatTouches): number {
        if (estAppuye(i, Touches.HAUT)) {
            choixPause = (choixPause + PAUSE_LIGNES - 1) % PAUSE_LIGNES; Son.jouer(Son.MENU_DEPLACER)
        }
        if (estAppuye(i, Touches.BAS)) {
            choixPause = (choixPause + 1) % PAUSE_LIGNES; Son.jouer(Son.MENU_DEPLACER)
        }
        if (choixPause == PAUSE_LIGNE_VOLUME) {
            if (estAppuye(i, Touches.GAUCHE)) reglerVolume(Son.cran() - 1)
            if (estAppuye(i, Touches.DROITE)) reglerVolume(Son.cran() + 1)
        }
        if (estAppuye(i, Touches.B) || estAppuye(i, Touches.MENU)) {
            Son.jouer(Son.MENU_RETOUR); return PAUSE_REPRENDRE
        }
        if (estAppuye(i, Touches.A)) {
            if (choixPause == PAUSE_LIGNE_VOLUME) {
                // A fait tourner de 0 à 4
                Son.reglerCran((Son.cran() + 1) % Son.nombreCrans())
                Son.jouer(Son.MENU_DEPLACER)
                return PAUSE_RIEN
            }
            Son.jouer(Son.MENU_OK)
            if (choixPause == 0) return PAUSE_REPRENDRE
            if (choixPause == 1) return pauseDansTutoriel ? PAUSE_TITRE : PAUSE_RECOMMENCER
            return PAUSE_TITRE
        }
        return PAUSE_RIEN
    }

    function dessinerPause(): void {
        Ecran.dessinerCadre(16, 18, 144, 104)
        Ecran.ecrireAuMilieu(Textes.texte("PA_TITLE"), 24, ReglagesJeu.COULEUR_ACCENT)
        const cles = pauseDansTutoriel ? PAUSE_TEXTES_TUTORIEL : PAUSE_TEXTES_PARTIE
        for (let k = 0; k < PAUSE_LIGNES; k++) {
            const y = 36 + k * 11
            const choix = k == choixPause
            if (choix) Ecran.surface().print(">", 22, y, ReglagesJeu.COULEUR_ACCENT, image.font8)
            Ecran.surface().print(Textes.texte(cles[k]), 30, y,
                choix ? ReglagesJeu.COULEUR_ACCENT : ReglagesJeu.COULEUR_TEXTE, image.font8)
        }
        // volume : 4 barres de 4 sur 6 pixels (texte = allumée, cadre = éteinte), cran 0 = toutes éteintes
        const volumeY = 36 + PAUSE_LIGNE_VOLUME * 11
        for (let b = 0; b < Son.nombreCrans() - 1; b++)
            Ecran.surface().fillRect(112 + b * 6, volumeY, 4, 6,
                b < Son.cran() ? ReglagesJeu.COULEUR_TEXTE : ReglagesJeu.COULEUR_CADRE)
        if (choixPause == PAUSE_LIGNE_VOLUME) {
            Ecran.surface().print("<", 104, volumeY - 1, ReglagesJeu.COULEUR_ACCENT, image.font5)
            Ecran.surface().print(">", 136, volumeY - 1, ReglagesJeu.COULEUR_ACCENT, image.font5)
        }
        const texteTouches = Textes.texte("PA_KEYS")
        Ecran.ecrireMalin(texteTouches, Ecran.milieuX(texteTouches), 93, ReglagesJeu.COULEUR_PALE)
    }

    // ============================================================ initiales

    // Haut et bas changent la lettre (de A à Z et retour ; si on tient, répétition après 400 ms toutes les 150 ms), A
    // valide et passe à la suivante, B revient d'une lettre. Après le troisième A, on rend les initiales. Au départ, ce
    // sont les dernières initiales tapées sur cet appareil (Sauvegarde.dernieresInitiales), sinon « AAA » : le même
    // joueur valide avec A A A.
    let police2: image.Font = null
    const lettres = [0, 0, 0]
    const texteLettres = ["A", "A", "A"]
    let positionInitiale = 0
    let sensTenu = 0, momentRepetition = 0
    let initialesClignoteT = 0
    let initialesInfo = ""

    function policeDouble(): image.Font {
        if (!police2) police2 = image.scaledFont(image.font8, 2)
        return police2
    }

    function ouvrirInitiales(rang: number, points: number): void {
        const dernier = Sauvegarde.dernieresInitiales
        for (let k = 0; k < 3; k++) {
            const c = dernier.length == 3 ? dernier.charCodeAt(k) - 65 : 0
            lettres[k] = c >= 0 && c < 26 ? c : 0
            texteLettres[k] = String.fromCharCode(65 + lettres[k])
        }
        positionInitiale = 0
        sensTenu = 0
        initialesClignoteT = game.runtime()
        initialesInfo = "#" + (rang + 1) + "  " + points
    }

    function changerLettre(direction: number): void {
        lettres[positionInitiale] = (lettres[positionInitiale] + 26 + direction) % 26
        texteLettres[positionInitiale] = String.fromCharCode(65 + lettres[positionInitiale])
        initialesClignoteT = game.runtime()
        Son.jouer(Son.MENU_DEPLACER)
    }

    function actualiserInitiales(i: Touches.EtatTouches): string {
        const instant = game.runtime()
        let direction = 0
        if (estAppuye(i, Touches.HAUT)) {
            direction = 1; sensTenu = 1; momentRepetition = instant + Noyau.INITIALES_REPETER_APRES_MS
        } else if (estAppuye(i, Touches.BAS)) {
            direction = -1; sensTenu = -1; momentRepetition = instant + Noyau.INITIALES_REPETER_APRES_MS
        } else if (sensTenu != 0 && (i.tenu & (sensTenu > 0 ? Touches.HAUT : Touches.BAS))) {
            if (instant >= momentRepetition) {
                direction = sensTenu; momentRepetition = instant + Noyau.INITIALES_REPETER_MS
            }
        } else sensTenu = 0
        if (direction != 0) changerLettre(direction)
        if (estAppuye(i, Touches.A)) {
            Son.jouer(Son.MENU_OK)
            sensTenu = 0
            if (positionInitiale >= 2) return texteLettres[0] + texteLettres[1] + texteLettres[2]
            positionInitiale++
            initialesClignoteT = instant
        } else if (estAppuye(i, Touches.B) && positionInitiale > 0) {
            positionInitiale--
            sensTenu = 0
            initialesClignoteT = instant
            Son.jouer(Son.MENU_RETOUR)
        }
        return null
    }

    function dessinerInitiales(): void {
        Ecran.dessinerCadre(12, 28, 148, 96)
        Ecran.ecrireAuMilieu(Textes.texte("INI_TITLE"), 34, ReglagesJeu.COULEUR_TEXTE)
        const f = policeDouble()
        const t = game.runtime() - initialesClignoteT
        for (let k = 0; k < 3; k++) {
            const x = 56 + k * 16
            const actif = k == positionInitiale
            Ecran.surface().drawRect(x, 50, 16, 18, actif ? ReglagesJeu.COULEUR_ACCENT : ReglagesJeu.COULEUR_CADRE)
            const c = actif ? ReglagesJeu.COULEUR_TEXTE
                : (k < positionInitiale ? ReglagesJeu.COULEUR_ACCENT : ReglagesJeu.COULEUR_PALE)
            Ecran.surface().print(texteLettres[k], x + 2, 51, c, f)
            if (actif && Math.idiv(t, 400) % 2 == 0) {
                Ecran.surface().fillRect(x + 7, 46, 2, 1, ReglagesJeu.COULEUR_ACCENT)
                Ecran.surface().fillRect(x + 6, 47, 4, 1, ReglagesJeu.COULEUR_ACCENT)
                Ecran.surface().fillRect(x + 6, 69, 4, 1, ReglagesJeu.COULEUR_ACCENT)
                Ecran.surface().fillRect(x + 7, 70, 2, 1, ReglagesJeu.COULEUR_ACCENT)
            }
        }
        Ecran.ecrireAuMilieu(initialesInfo, 74, ReglagesJeu.COULEUR_ACCENT, true)
        Ecran.ecrireAuMilieu(Textes.texte("INI_KEYS"), 84, ReglagesJeu.COULEUR_PALE, true)
    }

    // ============================================================ fin de partie

    let finIssue: Sauvegarde.Issue = null
    let finLignes: string[] = []
    let finPoints = "", finRecord = "", finRang = ""
    let finNouveau = false

    function preparerFinPartie(): void {
        finIssue = issue
        finLignes = g.lignesFinPartie && issue ? g.lignesFinPartie(issue) : []
        finPoints = issue ? "" + issue.points : "0"
        const recordAvant = recordAvantPartie
        finRecord = recordAvant < -1 ? (Sauvegarde.record > 0 ? "" + Sauvegarde.record : "-")
            : recordAvant < 0 ? "" : "" + recordAvant
        finNouveau = issue
            && (recordAvant < -1 ? issue.nouveauRecord : recordAvant >= 0 && issue.points > recordAvant)
        finRang = issue && issue.rang >= 0 ? "" + (issue.rang + 1) : ""
    }

    function dessinerFinPartie(clignote: boolean): void {
        if (issue != finIssue || finPoints.length == 0) preparerFinPartie()
        Ecran.dessinerCadre(4, 18, 156, 108)
        Ecran.ecrireAuMilieu(Textes.texte("GO_TITLE"), 24, ReglagesJeu.COULEUR_ACCENT)
        let y = 40
        for (let k = 0; k + 1 < finLignes.length && k < 4; k += 2) {
            Ecran.ecrireLigne(finLignes[k], finLignes[k + 1], y, 12, 148)
            y += 12
        }
        Ecran.ecrireLigne(Textes.texte("GO_SCORE"), finPoints, y, 12, 148)
        y += 12
        if (finNouveau) {
            if (clignote) Ecran.ecrireAuMilieu(Textes.texte("NEW_BEST"), y, ReglagesJeu.COULEUR_ACCENT)
            y += 12
        } else if (finRecord.length > 0) {
            Ecran.ecrireLigne(Textes.texte("GO_BEST"), finRecord, y, 12, 148)
            y += 12
        }
        if (finRang.length > 0) Ecran.ecrireLigne(Textes.texte("GO_RANK"), finRang, y, 12, 148)
        const texteTouches = Textes.texte("GO_KEYS")
        // font5 (5 pixels de haut) à y 99 ; en font8 (8 pixels) une ligne plus haut, pour ne pas toucher le cadre
        Ecran.ecrireMalin(texteTouches, Ecran.milieuX(texteTouches),
            Ecran.estAscii(texteTouches) ? 99 : 97, ReglagesJeu.COULEUR_TEXTE)
    }

    // ============================================================ classement

    const listeRang: string[] = []
    const listePoints: string[] = []
    const listeDetail: string[] = []
    const listeInitiales: string[] = []
    let listeParties = -1, listeVide = ""

    // Refait les lignes gardées seulement quand le nombre de parties ou les initiales d'une ligne ont changé (pas de
    // texte à chaque image).
    function refaireClassement(): void {
        let pareil = listeParties == Sauvegarde.parties && listeRang.length == Sauvegarde.liste.length
        for (let k = 0; pareil && k < Sauvegarde.liste.length; k++)
            if (listeInitiales[k] != Sauvegarde.liste[k].initiales) pareil = false
        if (pareil) return
        listeParties = Sauvegarde.parties
        while (listeRang.length > 0) { listeRang.pop(); listePoints.pop(); listeDetail.pop(); listeInitiales.pop() }
        for (let k = 0; k < Sauvegarde.liste.length; k++) {
            const e = Sauvegarde.liste[k]
            listeInitiales.push(e.initiales)
            listeRang.push((k + 1) + " " + e.initiales)
            listePoints.push("" + e.points)
            listeDetail.push(g.texteDetail ? g.texteDetail(e.detail) : "")
        }
        listeVide = Textes.remplir("SC_EMPTY", ReglagesJeu.CLASSEMENT_MIN_POINTS)
    }

    function dessinerClassement(): void {
        refaireClassement()
        Ecran.dessinerCadre(0, 0, 160, 120)
        Ecran.ecrireAuMilieu(Textes.texte("SC_TITLE"), 6, ReglagesJeu.COULEUR_ACCENT)
        if (listeRang.length == 0) Ecran.ecrireAuMilieu(listeVide, 44, ReglagesJeu.COULEUR_PALE)
        for (let k = 0; k < listeRang.length; k++) {
            const y = 22 + k * 14
            const c = k == 0 ? ReglagesJeu.COULEUR_ACCENT : ReglagesJeu.COULEUR_TEXTE
            Ecran.surface().print(listeRang[k], 14, y, c, image.font8)
            Ecran.surface().print(listePoints[k], 104 - listePoints[k].length * Noyau.LARGEUR_LETTRE,
                y, c, image.font8)
            if (listeDetail[k].length > 0)
                Ecran.surface().print(listeDetail[k], 148 - listeDetail[k].length * Noyau.LARGEUR_LETTRE,
                    y, ReglagesJeu.COULEUR_PALE, image.font8)
        }
        Ecran.ecrireAuMilieu(Textes.texte("BACK"), 108, ReglagesJeu.COULEUR_PALE, true)
    }
}
