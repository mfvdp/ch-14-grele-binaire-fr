// Le plan du tutoriel pour le cadre du modèle commun : TutorielJeu.plan (un Tutoriel.Plan).
// Le cadre du modèle commun s'occupe de la bande de texte (y 0 à 22), des points de progrès, du symbole de touche qui
// clignote à (149, 97), de « Super ! » avec sa pause, des messages « Encore ! » quand on recommence, de la limite de 40
// secondes par étape, de la page finale (A -> Deroulement.jouer(0) = campagne au secteur 1, B -> titre), de l'arrêt
// (tenir B une seconde et demie) et de la pause (« Quitter tutoriel »).
//
// Ce plan donne seulement le monde de chaque étape et quand elle est réussie : Jeu construit le monde de l'étape
// (Jeu.chargerEtapeTuto : console 8 pixels plus haut, paquets arrêtés) et signale les événements des règles par ses
// fonctions du tutoriel (apresImpact, apresRatage, apresFuite, apresBascule) ; le plan en fait Tutoriel.progresser,
// reessayer ou afficherMessage et dessine les flèches d'aide des étapes 1 et 3.
//
// Étapes :
// - 1 : allumer le bit 8.
// - 2 : toucher le 8 (mauvais motif -> TUT_WRONG, le paquet attend).
// - 3 : toucher le 5 (flèches au-dessus des cases 4 et 1).
// - 4 : toucher le 7 avec exactement une bascule (plus -> on recommence avec TUT_MOREBITS ; B compte pour 4 bascules).
// - 5 : toucher le 12 avant le 3 (le 3 d'abord -> on recommence avec TUT_LOWEST).
// - 6 : six paquets ; un paquet sur le noyau est permis, le deuxième fait recommencer la vague.
// On reconstruit l'étape après le retour de Jeu.actualiser (jamais pendant que Jeu lit ses événements). L'astuce
// clignote après 15 s sans réussite dans les étapes 1 à 5. Rien n'est enregistré (le tutoriel ne compte pas).

namespace TutorielJeu {
    // numéros des étapes (1 à 6 à l'écran)
    const ETAPE_BIT = 0, ETAPE_RAYON = 1, ETAPE_NOMBRE = 2, ETAPE_UN_BIT = 3, ETAPE_PROCHE = 4, ETAPE_VAGUE = 5
    const PAQUETS_VAGUE = 6                      // étape 6 : valeurs 9 11 3 7 5 13 (Jeu.chargerEtapeTuto)
    const PROCHE_DABORD = 12                     // étape 5 : le paquet le plus bas
    const FLECHES_DANSE_MS = 600                 // étape 3 : les flèches montent et descendent de 1 pixel

    let etapeConstruite = 0                      // étape pour laquelle le monde a été construit
    let etapeMs = 0                              // temps passé dans l'étape depuis la (re)construction du monde
    let clignoteMs = 0                           // prochain clignotement de l'astuce (étapes 1 à 5)
    // reconstruire le monde de l'étape après Jeu.actualiser (on recommence)
    let aRecharger = false
    let directionAppuyee = false                 // étape 1 : une flèche a été appuyée (l'aide des flèches s'arrête)
    let impacts = 0, fuites = 0                  // étape 6

    function estEtapeActive(etape: number): boolean { return Tutoriel.estEnJeu() && Tutoriel.etape() == etape }

    function apresImpact(i: number, bascules: number): void {
        const etape = Tutoriel.etape()
        if (!Tutoriel.estEnJeu()) return
        if (etape == ETAPE_RAYON || etape == ETAPE_NOMBRE) Tutoriel.progresser()
        else if (etape == ETAPE_UN_BIT) {
            if (bascules == 1) Tutoriel.progresser()
            else { Tutoriel.reessayer("TUT_MOREBITS"); aRecharger = true }  // le motif revient à 0101, un nouveau 7
        } else if (etape == ETAPE_PROCHE) {
            // après le rayon, le motif est la valeur du paquet qu'on vient de toucher (paquets normaux :
            // motif attendu = valeur)
            if (Jeu.vue().motif == PROCHE_DABORD) Tutoriel.progresser()
            else { Tutoriel.reessayer("TUT_LOWEST"); aRecharger = true }    // les deux paquets reviennent, motif 0111
        } else if (etape == ETAPE_VAGUE) { impacts++; Tutoriel.progresser() }
    }

    function apresRatage(): void {
        const etape = Tutoriel.etape()
        // blocage comme dans le jeu
        if (Tutoriel.estEnJeu() && etape >= ETAPE_RAYON && etape <= ETAPE_PROCHE) Tutoriel.afficherMessage("TUT_WRONG")
    }

    function apresFuite(): void {
        if (!estEtapeActive(ETAPE_VAGUE)) return
        fuites++
        if (fuites >= 2) { Tutoriel.reessayer(); aRecharger = true } // 3 anneaux, la vague recommence, le motif reste
    }

    function apresBascule(motif: number): void { directionAppuyee = true }

    function construire(etape: number): void {
        etapeConstruite = etape
        etapeMs = 0
        clignoteMs = Valeurs.TUTO_CLIGNOTE_MS
        aRecharger = false
        directionAppuyee = false
        impacts = 0; fuites = 0
        Jeu.chargerEtapeTuto(etape)
    }

    // étape 1 : les quatre flèches s'allument l'une après l'autre (< ^ v >, 300 ms chacune) jusqu'au premier appui
    function montrerFleches(): void {
        const k = Math.idiv(etapeMs, Valeurs.TUTO_FLECHE_MS) % 4
        const x = Valeurs.CASE4_X0 + Valeurs.CASE4_DX * k + Valeurs.FLECHE4_DX,
            y = Valeurs.CONSOLE_Y - Valeurs.TUTO_DECALAGE + 15
        screen.drawRect(x - 2, y - 2, 11, 9, Dessins.JAUNE)
    }

    // étape 3 : petites flèches au-dessus des cases 4 et 1 (les bits encore à allumer), au-dessus de la ligne du
    // noyau, jusqu'à l'impact
    function montrerFlechesCases(): void {
        const motif = Jeu.vue().motif
        const y = Valeurs.LIGNE_NOYAU_Y - Valeurs.TUTO_DECALAGE - 6 - (Math.idiv(etapeMs, FLECHES_DANSE_MS) & 1)
        for (let k = 1; k < 4; k += 2) {
            if (motif & (8 >> k)) continue
            const cx = Valeurs.CASE4_X0 + Valeurs.CASE4_DX * k + (Valeurs.CASE4_L >> 1)
            for (let r = 0; r < 4; r++) screen.fillRect(cx - 3 + r, y + r, 7 - 2 * r, 1, Dessins.JAUNE)
        }
    }

    export const plan: Tutoriel.Plan = {
        etapes: [
            { titre: "TUT_1", astuce: "TUT_1H", but: 1, touche: "<",
                estFaite: () => (Jeu.vue().motif & 8) != 0 },
            { titre: "TUT_2", astuce: "TUT_2H", but: 1, touche: "A" },
            { titre: "TUT_3", astuce: "TUT_3H", but: 1, touche: "A" },
            { titre: "TUT_4", astuce: "TUT_4H", but: 1, touche: "v" },
            { titre: "TUT_5", astuce: "TUT_5H", but: 1, touche: "A" },
            { titre: "TUT_6", astuce: "TUT_6H", but: PAQUETS_VAGUE, touche: "A",
                estFaite: () => impacts + fuites >= PAQUETS_VAGUE },
        ],
        debut: () => {
            Jeu.apresImpact = apresImpact; Jeu.apresRatage = apresRatage
            Jeu.apresFuite = apresFuite; Jeu.apresBascule = apresBascule
            Jeu.lancer(ModeJeu.Tutoriel, 1, Valeurs.TUTO_GRAINE)
            Jeu.reglerPilote(true)
        },
        debutEtape: (etape: number) => { construire(etape) },
        actualisation: (dt: number, i: Touches.EtatTouches, etape: number) => {
            etapeMs += dt
            Jeu.actualiser(dt, i)
            if (aRecharger && Tutoriel.estEnJeu()) construire(etapeConstruite)
            aRecharger = false
            if (etape < ETAPE_VAGUE && Tutoriel.estEnJeu() && etapeMs >= clignoteMs) {
                Tutoriel.faireClignoterAstuce()
                clignoteMs += Valeurs.TUTO_CLIGNOTE_MS
            }
        },
        dessin: (etape: number) => {
            Jeu.dessiner()
            Panneau.dessiner(Jeu.vue(), true)
            if (etape == ETAPE_BIT && !directionAppuyee && Tutoriel.estEnJeu()) montrerFleches()
            else if (etape == ETAPE_NOMBRE && Tutoriel.estEnJeu()) montrerFlechesCases()
            Ecran.dessinerParDessus()
        },
        fin: () => {
            Jeu.arreter()
            Jeu.apresImpact = undefined; Jeu.apresRatage = undefined
            Jeu.apresFuite = undefined; Jeu.apresBascule = undefined
        },
        bandeY: 0,
        toucheX: Valeurs.TUTO_TOUCHE_X,
        toucheY: Valeurs.TUTO_TOUCHE_Y,
        toucheQuitter: Touches.B,
        texteQuitter: "TUT_ABORT_B",
    }
}
