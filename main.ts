// Le point de départ : ce fichier donne les fonctions du jeu au modèle commun. Avec les bruitages de bruitages.ts
// (Bruitages.X = bruitage(…)), c'est le seul fichier avec des commandes au premier niveau. Le modèle commun
// (noyau-deroulement.ts) s'occupe de l'intro, de la carte du studio avec le Calliope Hacker, du titre, de la question
// du tutoriel, du menu, de la pause, des initiales, de la fin de partie et du classement.
//
// Attention à deux mots qui se ressemblent : Noyau.… (avec une majuscule, par exemple Noyau.PAS_MS) est l'espace de
// noms des valeurs de base du modèle commun ; ses autres briques sont dans Deroulement, Ecran, Son, Touches … Le noyau
// en minuscules (ANNEAUX_MAX, dessinerNoyau, Phase.NoyauPerdu …) est le noyau du jeu, celui que tu protèges.
//
// Valeur pour debutPartie : de 0 à 5, la campagne à partir du secteur max(valeur, 1) (0 vient de la fin du tutoriel,
// Deroulement.jouer(0)) ; 100, le mode infini (Valeurs.VALEUR_INFINI). Jeu.actualiser renvoie Evenement.Fin quand la
// partie est finie ; main.ts donne alors le résultat à Deroulement.finirPartie. Le jeu ne donne pas de fonction
// ligneTitre au modèle (elle remplacerait la ligne du record à y 45) : à y 108, dessinerTitre écrit lui-même la ligne
// du secteur et de la vague (par exemple « S5 . V17 »).

let modePartie = ModeJeu.Campagne

Deroulement.lancer({
    catalogue: TextesJeu.catalogue,
    demarrage: () => { Dessins.preparer(); Regles.preparer() },
    apparence: Dessins.appliquerApparence,
    scenesIntro: Cinema.scenesIntro, musiqueIntro: Bruitages.ecrireMusiqueIntro,
    debutIntro: Cinema.commencerIntro, finIntro: Cinema.arreterIntro,
    debutTitre: Cinema.commencerTitre, dessinTitre: Cinema.dessinerTitre,
    motifTitre: Bruitages.MOTIF_TITRE, tempsTitreMs: Bruitages.TEMPS_TITRE_MS,
    menu: [
        { cle: "MENU_SECTORS", action: Deroulement.ACTION_PAGE, valeur: 0 }, // la liste des secteurs (Pages.secteurs)
        // le mode infini, ouvert à partir du secteur 4 (Pages.infini)
        { cle: "MENU_ENDLESS", action: Deroulement.ACTION_PAGE, valeur: 1 },
        { cle: "MENU_TUTORIAL", action: Deroulement.ACTION_TUTORIEL },
        { cle: "MENU_SCORES", action: Deroulement.ACTION_CLASSEMENT },
        { cle: "MENU_INTRO", action: Deroulement.ACTION_INTRO }, // revoir l'intro
    ],
    pages: [Pages.secteurs, Pages.infini],
    debutPartie: (valeur: number) => {
        if (valeur >= Valeurs.VALEUR_INFINI && Valeurs.TEST_SECTEUR == 0) {
            modePartie = ModeJeu.Infini
            Jeu.lancer(modePartie, 0, Hasard.nouvelleGraine())
        } else {   // valeur 0 = fin du tutoriel (Deroulement.jouer(0)) -> secteur 1
            modePartie = ModeJeu.Campagne
            Jeu.lancer(modePartie, valeur >= Valeurs.VALEUR_INFINI ? Valeurs.TEST_SECTEUR : Math.max(1, valeur), 0)
        }
    },
    actualisationPartie: (dt: number, i: Touches.EtatTouches) => {
        if (Jeu.actualiser(dt, i) == Jeu.Evenement.Fin) {
            const r = Jeu.resultat()
            Deroulement.finirPartie(r.points, r.detail, r.estClasse)
        }
    },
    dessinPartie: () => { Jeu.dessiner(); Panneau.dessiner(Jeu.vue(), false); Ecran.dessinerParDessus() },
    pausePartie: () => { },
    reprisePartie: () => { },
    sortiePartie: () => {           // pause -> recommencer ou retour au titre
        // note le meilleur combo et la meilleure vague (deux appels font la même chose qu'un seul)
        const r = Jeu.resultat()
        if (r.estClasse !== false) { // recordFinPartie ne passe pas par ici : on note donc le record nous-mêmes
            if (modePartie == ModeJeu.Infini) {
                if (r.points > Progression.recordInfini()) Progression.noterRecordInfini(r.points)
            } else if (r.points > Progression.recordCampagne()) Progression.noterRecordCampagne(r.points)
        }
        Jeu.arreter()
        return r
    },
    tutoriel: TutorielJeu.plan,
    lignesFinPartie: Panneau.lignesFinPartie,
    recordFinPartie: Panneau.recordFinPartie,
    texteDetail: Panneau.texteDetail,
    objetsTest: Jeu.objetsTest,
})
