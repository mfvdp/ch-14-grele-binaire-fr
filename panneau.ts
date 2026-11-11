// Le panneau (la bande du haut), les cartes de secteur et de fin, les lignes de fin de partie, le détail du classement
// et la ligne du titre. Il lit Jeu.vue(), Progression et Textes ; il ne change jamais la partie. Chaque texte est créé
// de nouveau seulement s'il a pu changer (une nouvelle valeur), jamais à chaque image ; la police est toujours donnée.
//
// recordFinPartie note le record du mode tel qu'il était AVANT la partie ; quand on quitte par la pause, c'est
// sortiePartie dans main.ts qui le note.

namespace Panneau {
    const CODES = ["S1", "S2", "S3", "S4", "S5"]
    const PALIERS = ["x1", "x2", "x3", "x4", "x5"]
    let derniersPoints = -1, textePoints = ""
    let derniereSomme = -1, texteSomme = ""
    let derniereVague = -1, texteVague = ""
    let dernierCombo = -1, texteCombo = "" // nombre du combo à partir de x5
    let texteInfini = "", infiniPret = false  // « Infini » sur la carte après le pare-feu 3
    // textes des cartes (créés de nouveau seulement si la sorte de carte ou la valeur change)
    let derniereSorte = -1, derniereValeurCarte = -1, dernierSecteurCarte = -1
    let texteTitre = "", textePointsCarte = "", texteLigne = "", texteScore = ""

    // Bande du panneau, y 0 à 9 (le fond est dessiné par Jeu.dessiner). Dans le tutoriel, somme et combo à x 118, à
    // droite des cases.
    export function dessiner(v: Jeu.Vue, tutoriel: boolean): void {
        if (v.motif != derniereSomme) { derniereSomme = v.motif; texteSomme = "=" + v.motif }
        const textePalier = PALIERS[Math.max(0, Math.min(4, v.palier))],
            tc = v.palier > 0 ? Dessins.JAUNE : Dessins.PALE
        if (tutoriel) {
            screen.print(texteSomme, Valeurs.TUTO_SOMME_X, Valeurs.TUTO_SOMME_Y, Dessins.BLANC, image.font8)
            screen.print(textePalier, Valeurs.TUTO_SOMME_X, Valeurs.TUTO_COMBO_Y, tc, image.font8)
            return
        }
        const infini = v.modeJeu == ModeJeu.Infini
        if (infini) {
            if (v.vagueInfinie != derniereVague) {
                derniereVague = v.vagueInfinie
                texteVague = Textes.remplir("HUD_WAVE", v.vagueInfinie)
            }
            screen.print(texteVague, Valeurs.PANNEAU_SECTEUR_X, Valeurs.PANNEAU_TEXTE_Y, Dessins.PALE, image.font8)
        } else {
            screen.print(CODES[Math.max(0, Math.min(4, v.secteur - 1))],
                Valeurs.PANNEAU_SECTEUR_X, Valeurs.PANNEAU_TEXTE_Y, Dessins.PALE, image.font8)
        }
        const pareFeu = (v.phase >= Phase.ArriveePareFeu && v.phase <= Phase.PareFeuTombe)
            || (v.phase >= Phase.NoyauPerdu && v.auPareFeu)
        if (pareFeu) {
            // pare-feu : flamme + barre des briques qui restent dans cette couche (DANGER sur CADRE)
            const barre = Valeurs.PANNEAU_BRIQUES_INFINI
            const bx = infini ? barre[0] : Valeurs.PANNEAU_BRIQUES_X, bw = infini ? barre[2] : Valeurs.PANNEAU_BRIQUES_L
            screen.drawTransparentImage(Dessins.icone(Dessins.ICONE_FLAMME),
                infini ? Valeurs.PANNEAU_FLAMME_X_INFINI : Valeurs.PANNEAU_FLAMME_X, Valeurs.PANNEAU_FLAMME_Y)
            screen.fillRect(bx, Valeurs.PANNEAU_BRIQUES_Y, bw, Valeurs.PANNEAU_BRIQUES_H, Dessins.CADRE)
            if (v.nbBriques > 0) {
                screen.fillRect(bx, Valeurs.PANNEAU_BRIQUES_Y, Math.idiv(bw * v.briquesRestantes, v.nbBriques),
                    Valeurs.PANNEAU_BRIQUES_H, Dessins.DANGER)
            }
        } else if (!infini) {
            // six pastilles des vagues : finie ACCENT, en cours ACCENT qui clignote toutes les 500 ms, à venir CADRE
            const allume = (v.tempsMs % (2 * Valeurs.PASTILLE_CLIGNOTE_MS)) < Valeurs.PASTILLE_CLIGNOTE_MS
            for (let i = 0; i < Valeurs.VAGUES_PAR_SECTEUR; i++) {
                const actuelle = i == v.vague - 1
                const finie = i < v.vague - 1 || (actuelle && (v.phase == Phase.VagueFinie
                    || v.phase == Phase.SecteurSauve || v.phase == Phase.SystemeSauve))
                screen.fillRect(Valeurs.PASTILLES_X + Valeurs.PASTILLES_DX * i,
                    Valeurs.PASTILLES_Y, Valeurs.PASTILLE,
                    Valeurs.PASTILLE, finie || (actuelle && allume) ? Dessins.ACCENT : Dessins.CADRE)
            }
        }
        if (Jeu.estCouvert()) return                                       // une carte montre les valeurs
        screen.print(textePalier, Valeurs.PANNEAU_COMBO_X, Valeurs.PANNEAU_TEXTE_Y, tc, image.font8)
        // à partir de x5, le nombre du combo s'écrit en petit au-dessus de la barre de la fenêtre (le but « Combo n »
        // de la fin de partie le compte) ; la barre descend tout en bas de la bande
        const grand = v.combo >= Valeurs.PALIERS_COMBO[Valeurs.PALIERS_COMBO.length - 1]
        if (grand) {
            if (v.combo != dernierCombo) { dernierCombo = v.combo; texteCombo = "" + v.combo }
            screen.print(texteCombo, Valeurs.FENETRE_X, Valeurs.PANNEAU_TEXTE_Y, Dessins.JAUNE, image.font5)
        }
        if (v.combo >= 1) {
            screen.fillRect(Valeurs.FENETRE_X, grand ? Valeurs.FENETRE_Y_X5 : Valeurs.FENETRE_Y,
                Math.idiv(Valeurs.FENETRE_L * v.fenetrePct, 100), Valeurs.FENETRE_H, Dessins.ACCENT)
        }
        screen.print(texteSomme, Valeurs.PANNEAU_SOMME_X, Valeurs.PANNEAU_TEXTE_Y, Dessins.BLANC, image.font8)
        if (v.points != derniersPoints) { derniersPoints = v.points; textePoints = "" + v.points }
        screen.print(textePoints, Valeurs.PANNEAU_POINTS_DROITE + 1 - Noyau.LARGEUR_LETTRE * textePoints.length,
            Valeurs.PANNEAU_TEXTE_Y, Dessins.BLANC, image.font8)
    }

    // Sorte 0 = secteur sauvé (cadre, « SECTEUR 2 SAUVÉ ! », points du secteur, trois anneaux, « Suivant : ARCHIVES »).
    // Sorte 1 = système sauvé (cadre, END_TITLE, END_LINE, total des points, anneaux qui pulsent). Les deux avec le
    // Calliope Hacker au bureau, à gauche des anneaux (32 x 20, Dessins.dessinerHackerCarte ; sur la carte de fin, les
    // bras en l'air).
    export function dessinerCarte(v: Jeu.Vue, sorte: number, ageMs: number): void {
        const valeur = sorte == 0 ? v.pointsSecteur : v.points
        if (sorte != derniereSorte || valeur != derniereValeurCarte || v.secteur != dernierSecteurCarte) {
            derniereSorte = sorte; derniereValeurCarte = valeur; dernierSecteurCarte = v.secteur
            texteScore = Textes.texte("GO_SCORE"); textePointsCarte = "" + valeur
            if (sorte == 0) {
                texteTitre = Textes.remplir("SC_DONE", v.secteur)
                texteLigne = Textes.texte("SC_NEXT") + " "
                    + Textes.texte("SEC_" + Math.min(Valeurs.SECTEURS, v.secteur + 1))
            } else { texteTitre = Textes.texte("END_TITLE"); texteLigne = Textes.texte("END_LINE") }
        }
        Ecran.dessinerCadre(Valeurs.CARTE_X0, Valeurs.CARTE_Y0, Valeurs.CARTE_X1, Valeurs.CARTE_Y1)
        Ecran.ecrireAuMilieu(texteTitre, Valeurs.CARTE_TITRE_Y, sorte == 0 ? Dessins.ACCENT : Dessins.JAUNE)
        let ry = Valeurs.CARTE_ANNEAUX_Y + Valeurs.CARTE_ANNEAU_R, r = Valeurs.CARTE_ANNEAU_R
        if (sorte == 0) {
            Ecran.ecrireLigne(texteScore, textePointsCarte, Valeurs.CARTE_POINTS_Y, 20, 140)
            Ecran.ecrireAuMilieu(texteLigne, Valeurs.CARTE_SUIVANT_Y, Dessins.PALE)
            // le Calliope Hacker
            Dessins.dessinerHackerCarte(Valeurs.CARTE_FIGURE_X, Valeurs.CARTE_FIGURE_Y, false, false, ageMs)
            if (v.modeJeu == ModeJeu.Campagne && v.secteur == Valeurs.INFINI_SECTEUR - 1) {
                // le pare-feu 3 ouvre le mode infini : coche + « Infini » sous le secteur suivant
                if (!infiniPret) {
                    infiniPret = true; texteInfini = Textes.texte("MENU_ENDLESS")
                }
                const w = Valeurs.CARTE_ICONE_L + Valeurs.CARTE_ICONE_ECART + texteInfini.length * Noyau.LARGEUR_LETTRE
                const x = (160 - w) >> 1
                screen.drawTransparentImage(Dessins.icone(Dessins.ICONE_COCHE), x, Valeurs.CARTE_INFINI_Y)
                screen.print(texteInfini, x + Valeurs.CARTE_ICONE_L + Valeurs.CARTE_ICONE_ECART, Valeurs.CARTE_INFINI_Y,
                    Dessins.ACCENT, image.font8)
            }
        } else {
            Ecran.ecrireAuMilieu(texteLigne, Valeurs.CARTE_LIGNE_Y, Dessins.BLANC)
            Ecran.ecrireLigne(texteScore, textePointsCarte, Valeurs.CARTE_FIN_POINTS_Y, 20, 140)
            // les bras en l'air
            Dessins.dessinerHackerCarte(Valeurs.CARTE_FIGURE_X, Valeurs.CARTE_FIN_FIGURE_Y, true, false, ageMs)
            ry = Valeurs.CARTE_SUIVANT_Y + Valeurs.CARTE_ANNEAU_R + 4
            r += Anim.triangle(ageMs, Valeurs.PULSATION_MS) >= 500 ? 1 : 0    // les anneaux pulsent
        }
        for (let k = 0; k < Valeurs.ANNEAUX_MAX; k++) screen.drawCircle(68 + 12 * k, ry, r, Dessins.LUEUR_NOYAU)
    }

    // Paires étiquette et valeur au-dessus de la ligne des points dans le cadre de fin de partie ; appelé une fois par
    // résultat. Prochain but dans la campagne : Pare-feu k (partie finie dans les vagues d'un secteur pas encore
    // sauvé), Secteur k+1 (finie au pare-feu ou dans un secteur déjà sauvé), et après la fin de la campagne (ou s'il ne
    // reste rien) Combo record + 5. Prochain but en mode infini : Vague max(record, atteinte) + 3. Au plus 22
    // caractères pour l'étiquette et la valeur ensemble (Ecran.ecrireLigne de x 12 à 148).
    export function lignesFinPartie(o: Sauvegarde.Issue): string[] {
        const v = Jeu.vue()
        const texteObjectif = Textes.texte("GO_NEXT")
        if (v.modeJeu == ModeJeu.Infini) {
            const w = o.detail - Valeurs.DETAIL_INFINI_BASE, lw = Textes.texte("GO_WAVE")
            return [lw, "" + w, texteObjectif, lw + " " + (Math.max(Progression.recordVague(), w) + 3)]
        }
        const k = Math.max(1, Math.min(Valeurs.SECTEURS, o.detail)), ls = Textes.texte("GO_SECTOR")
        let but = ""
        if (o.detail < Valeurs.DETAIL_CAMPAGNE_FINIE) {
            if (!v.auPareFeu && !Progression.estSauve(k)) but = Textes.texte("GO_FIREWALL") + " " + k
            else if (k < Valeurs.SECTEURS) but = ls + " " + (k + 1)
            else if (v.auPareFeu) but = Textes.texte("GO_FIREWALL") + " " + k
        }
        if (but.length == 0) but = Textes.texte("GO_COMBO") + " " + (Progression.recordCombo() + 5)
        return [ls, "" + k, texteObjectif, but]
    }

    // classement : « S3 » campagne, « S* » campagne finie, « V17 » mode infini
    export function texteDetail(v: number): string {
        if (v >= Valeurs.DETAIL_INFINI_BASE) return "V" + (v - Valeurs.DETAIL_INFINI_BASE)
        if (v >= Valeurs.DETAIL_CAMPAGNE_FINIE) return "S*"
        return v > 0 ? "S" + v : ""
    }

    // record du mode de la partie AVANT cette partie ; note le nouveau (écrit par l'enregistrement qui suit)
    export function recordFinPartie(points: number): number {
        if (Jeu.vue().modeJeu == ModeJeu.Infini) {
            const avant = Progression.recordInfini()
            if (points > avant) Progression.noterRecordInfini(points)
            return avant
        }
        const avant = Progression.recordCampagne()
        if (points > avant) Progression.noterRecordCampagne(points)
        return avant
    }

    // « S3 . V17 », écrit par Cinema.dessinerTitre à y 108 ; la partie « V… » seulement après une partie en mode infini
    // (« S1 » dans une sauvegarde neuve, jamais « V0 »)
    export function ligneTitre(): string {
        const w = Progression.recordVague()
        return "S" + Progression.dernierSecteurOuvert() + (w > 0 ? " . V" + w : "")
    }
}
