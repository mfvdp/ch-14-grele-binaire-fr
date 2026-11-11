// Les pages du jeu, par-dessus le fond du titre : le choix du secteur (pages[0]) et le mode infini (pages[1]).
// Page des secteurs : un cadre sur tout l'écran, le titre SEL_TITLE à y 6 ; cinq lignes à y = 20 + 15 i avec un symbole
// à (10, y - 1) (sauvé : coche ACCENT, ouvert : cercle de rayon 2 BLANC, fermé : grand cadenas CADRE), « S1 » à « S5 »
// à x 22 (PALE), le nom SEC_i à x 42 (CADRE s'il est fermé), la meilleure vague « V1 » à « V6 » ou « PF » alignée à
// droite à x 150 (PALE), le cadre du choix (6, y - 3) à (154, y + 11) en ACCENT ; à y 99 SEL_LOCKED quand le curseur
// est sur un secteur fermé, à y 108 SEL_KEYS.
//
// Touches seulement par l'état des touches que donne le modèle commun : HAUT et BAS tournent en rond ; une touche tenue
// se répète après 400 ms, puis toutes les 150 ms, mesuré avec Deroulement.age() (l'actualisation d'une page ne reçoit
// pas de dt). Un nouvel appui sur la touche redémarre l'attente. A sur un secteur ouvert ou sauvé ->
// Deroulement.jouer(i + 1), sur un secteur fermé Bruitages.REFUS ; B -> retour au titre. À l'entrée sur la page
// (entree), le choix va sur le plus haut secteur ouvert.
//
// Les textes sont créés une seule fois ; seule la ligne « fermé » change quand le curseur bouge. Les codes et les
// meilleures vagues sont des textes fixes.
//
// pages[1], « Infini » : le choix Infini du menu l'ouvre. Quand le secteur 4 est atteint
// (Progression.dernierSecteurOuvert() >= Valeurs.INFINI_SECTEUR, le mode 8 bits est alors connu), le mode infini
// commence tout de suite (Deroulement.jouer(100) ; la page ne dessine rien pendant cette image). Avant, elle montre le
// titre « Infini », le grand cadenas et SEL_LOCKED avec 3 (« Termine le secteur 3 ») ; A ou B -> retour au titre.

namespace Pages {
    const CODES = ["S1", "S2", "S3", "S4", "S5"]
    // Progression.meilleureVague : 0 à 7 (7 = pare-feu atteint)
    const MEILLEURES = ["", "V1", "V2", "V3", "V4", "V5", "V6", "PF"]
    const noms: string[] = ["", "", "", "", ""]
    let choix = 0
    let textesPrets = false, choixFerme = -1
    let texteTitre = "", texteTouches = "", texteFerme = ""
    let repeteSens = 0, repeteMs = 0

    function estOuvert(i: number): boolean { return Valeurs.TOUT_OUVERT || i + 1 <= Progression.dernierSecteurOuvert() }

    function preparerTextes(): void {
        if (!textesPrets) {
            textesPrets = true
            for (let i = 0; i < Valeurs.SECTEURS; i++) noms[i] = Textes.texte("SEC_" + (i + 1))
            texteTitre = Textes.texte("SEL_TITLE")
            texteTouches = Textes.texte("SEL_KEYS")
            choixFerme = -1
        }
        // « Termine le secteur {0} » : le secteur juste avant le secteur fermé (c'est toujours vrai)
        if (choixFerme != choix) { choixFerme = choix; texteFerme = Textes.remplir("SEL_LOCKED", choix) }
    }

    function deplacer(d: number): void {
        choix = (choix + d + Valeurs.SECTEURS) % Valeurs.SECTEURS
        Son.jouer(Son.MENU_DEPLACER)
    }

    let infiniPret = false
    let texteInfini = "", texteInfiniFerme = "", texteRetour = ""

    function estInfiniOuvert(): boolean {
        return Valeurs.TOUT_OUVERT || Progression.dernierSecteurOuvert() >= Valeurs.INFINI_SECTEUR
    }

    export const infini: Deroulement.Page = {
        actualisation: (i: Touches.EtatTouches) => {
            if (estInfiniOuvert()) { Deroulement.jouer(Valeurs.VALEUR_INFINI); return false }
            if (i.appuye & (Touches.A | Touches.B)) { Son.jouer(Son.MENU_RETOUR); return true }
            return false
        },
        dessin: () => {
            if (estInfiniOuvert()) return
            if (!infiniPret) {
                infiniPret = true
                texteInfini = Textes.texte("MENU_ENDLESS")
                texteInfiniFerme = Textes.remplir("SEL_LOCKED", Valeurs.INFINI_SECTEUR - 1)
                texteRetour = Textes.texte("BACK")
            }
            Ecran.dessinerCadre(8, 46, 152, 106) // sous le nom du jeu, comme la question du tutoriel
            Ecran.ecrireAuMilieu(texteInfini, Valeurs.INFINI_TITRE_Y, Dessins.ACCENT)
            screen.drawTransparentImage(Dessins.icone(Dessins.ICONE_GRAND_CADENAS), 78, Valeurs.INFINI_ICONE_Y)
            Ecran.ecrireAuMilieu(texteInfiniFerme, Valeurs.INFINI_FERME_Y, Dessins.BLANC)
            Ecran.ecrireAuMilieu(texteRetour, Valeurs.INFINI_RETOUR_Y, Dessins.PALE)
        }
    }

    export const secteurs: Deroulement.Page = {
        entree: () => {
            choix = Math.max(1, Math.min(Valeurs.SECTEURS, Progression.dernierSecteurOuvert())) - 1
            repeteSens = 0
        },
        actualisation: (i: Touches.EtatTouches) => {
            const instant = Deroulement.age()
            if (i.appuye & Touches.HAUT) {
                deplacer(-1); repeteSens = -1; repeteMs = instant + Valeurs.CHOIX_ATTENTE_MS
            } else if (i.appuye & Touches.BAS) {
                deplacer(1); repeteSens = 1; repeteMs = instant + Valeurs.CHOIX_ATTENTE_MS
            } else if (repeteSens != 0
                && (i.tenu & (repeteSens < 0 ? Touches.HAUT : Touches.BAS))) {
                if (instant >= repeteMs) { deplacer(repeteSens); repeteMs = instant + Valeurs.CHOIX_REPETE_MS }
            } else repeteSens = 0
            if (i.appuye & Touches.A) {
                if (estOuvert(choix)) { Son.jouer(Son.MENU_OK); Deroulement.jouer(choix + 1); return false }
                Son.jouer(Bruitages.REFUS)
            } else if (i.appuye & Touches.B) { Son.jouer(Son.MENU_RETOUR); return true }
            return false
        },
        dessin: () => {
            preparerTextes()
            Ecran.dessinerCadre(0, 0, 160, 120)
            Ecran.ecrireAuMilieu(texteTitre, Valeurs.CHOIX_TITRE_Y, Dessins.ACCENT)
            for (let i = 0; i < Valeurs.SECTEURS; i++) {
                const y = Valeurs.CHOIX_LIGNE_Y0 + Valeurs.CHOIX_LIGNE_DY * i
                const ouvert = estOuvert(i)
                if (Progression.estSauve(i + 1)) {
                    screen.drawTransparentImage(Dessins.icone(Dessins.ICONE_COCHE), Valeurs.CHOIX_ICONE_X, y - 1)
                } else if (ouvert) {
                    screen.drawCircle(Valeurs.CHOIX_ICONE_X + 3, y + 3, 2, Dessins.BLANC)
                } else {
                    screen.drawTransparentImage(Dessins.icone(Dessins.ICONE_GRAND_CADENAS),
                        Valeurs.CHOIX_ICONE_X + 1, y - 1)
                }
                screen.print(CODES[i], Valeurs.CHOIX_CODE_X, y, Dessins.PALE, image.font8)
                screen.print(noms[i], Valeurs.CHOIX_NOM_X, y, ouvert ? Dessins.BLANC : Dessins.CADRE, image.font8)
                const b = MEILLEURES[Math.min(Valeurs.VAGUE_PAREFEU, Progression.meilleureVague(i + 1))]
                if (b.length > 0) {
                    screen.print(b, Valeurs.CHOIX_DROITE_X - b.length * Noyau.LARGEUR_LETTRE,
                        y, Dessins.PALE, image.font8)
                }
                if (i == choix) {
                    screen.drawRect(Valeurs.CHOIX_CADRE_X0, y - 3, Valeurs.CHOIX_CADRE_X1 - Valeurs.CHOIX_CADRE_X0, 14,
                        Dessins.ACCENT)
                }
            }
            if (!estOuvert(choix)) Ecran.ecrireAuMilieu(texteFerme, Valeurs.CHOIX_FERME_Y, Dessins.PALE)
            Ecran.ecrireAuMilieu(texteTouches, Valeurs.CHOIX_TOUCHES_Y, Dessins.PALE)
        }
    }
}
