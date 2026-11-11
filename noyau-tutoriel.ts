// Modèle commun : le cadre du tutoriel, séparé du jeu.
// Le jeu donne un Plan : ses étapes (clé du titre, clé de l'astuce, nombre de réussites à atteindre, symbole de touche
// et condition de fin, s'il y en a) et des fonctions qui font marcher et dessinent son propre monde de tutoriel.
// Le cadre fait le reste : étapes numérotées « n/N » avec des points de progrès, le symbole de touche qui clignote
// jusqu'à la première réussite, le message et le son de réussite, une pause avant l'étape suivante, le message
// « Encore ! », 40 s au plus par étape (on ne reste jamais bloqué), l'écran final (A : jouer, B : titre) et l'abandon
// en tenant une touche (BAS, sauf si Plan.toucheQuitter en donne une autre) pendant 1,5 s, avec une barre qui se
// remplit. La touche Menu (pause, « Quitter tutoriel ») est gérée par le déroulement. Toutes les minuteries
// additionnent dt : elles s'arrêtent pendant la pause. Le tutoriel n'enregistre jamais rien.
// Le jeu annonce les réussites depuis sa propre simulation : Tutoriel.progresser() (+1 vers le but),
// Tutoriel.reessayer() (progrès à 0, « Encore ! »), Tutoriel.afficherMessage(cle), Tutoriel.faireClignoterAstuce(),
// ou une condition estFaite() dans l'étape, vérifiée à chaque image.

namespace Tutoriel {
    export enum Evenement { Aucun, Termine, Abandonne }

    export interface Etape {
        titre: string                  // clé du catalogue, couleur d'accent (20 caractères au plus)
        astuce: string                 // clé du catalogue, couleur du texte (26 caractères au plus)
        but: number                    // réussites nécessaires (points) ; 0 = seule estFaite() termine l'étape
        touche?: string                // symbole de touche (« A », « B » …) qui clignote jusqu'à la 1re réussite
        estFaite?: () => boolean       // vérifié à chaque image de l'étape : true = étape finie
    }

    export interface Plan {
        etapes: Etape[]
        debut: () => void                                              // préparer le monde du tutoriel (l'étape 0 suit)
        // simulation du jeu ; etape de 0 à N-1, N = écran final
        actualisation: (dt: number, i: Touches.EtatTouches, etape: number) => void
        // monde du jeu et panneau ; le cadre dessine par-dessus
        dessin: (etape: number) => void
        // une étape commence (aussi N pour l'écran final)
        debutEtape?: (etape: number) => void
        // tutoriel quitté (fini, abandonné ou depuis la pause)
        fin?: () => void
        // haut de la bande de texte (sinon 13 : sous un panneau de 12 pixels)
        bandeY?: number
        toucheX?: number                                               // cadre de la touche qui clignote (sinon 48, 70)
        toucheY?: number
        toucheQuitter?: number                                         // touche à tenir 1,5 s pour quitter
                                                                       // (sinon Touches.BAS) ; choisis une touche que
                                                                       // le tutoriel ne fait jamais tenir si longtemps
        texteQuitter?: string                                          // clé du texte d'arrêt (sinon « TUT_ABORT » ;
                                                                       // ou « TUT_ABORT_B » pour Touches.B ;
                                                                       // 24 caractères au plus)
    }

    const PHASE_JEU = 0, PHASE_BRAVO = 1
    const AUCUNE_TOUCHE: Touches.EtatTouches = { tenu: 0, appuye: 0, relache: 0 }

    let plan: Plan = null
    let actif = false
    let numeroEtape = 0                // de 0 à N-1, N = écran final
    let phase = PHASE_JEU
    let phaseMs = 0
    let etapeMs = 0
    let horloge = 0
    let progresN = 0
    let premiereReussite = false
    let tenuMs = 0
    let cleMessage = ""
    let couleurMessage = 1
    let messageMs = 0
    let astuceClignote = 0
    const numeros: string[] = []       // « 1/N » … gardés de côté (pas de nouveau texte à chaque image)
    // textes traduits, demandés de nouveau seulement quand la clé du titre, de l'astuce ou du message change
    // (Textes.texte fabrique un nouveau texte à chaque appel). Rangés par clé et pas par numéro d'étape :
    // un jeu peut changer etapes[i].titre ou astuce pendant une étape, pour des petites étapes à l'intérieur.
    let titreGarde = "", astuceGardee = ""
    let texteTitre = "", texteAstuce = "", texteAbandon = "", texteMessage = ""

    function nombre(): number { return plan ? plan.etapes.length : 0 }

    export function lancer(s: Plan): void {
        plan = s
        actif = true
        horloge = 0
        tenuMs = 0
        cleMessage = ""
        titreGarde = ""
        astuceGardee = ""
        while (numeros.length > 0) numeros.pop()
        for (let k = 0; k < s.etapes.length; k++) numeros.push((k + 1) + "/" + s.etapes.length)
        s.debut()
        commencerEtape(0)
    }

    // Quitte le tutoriel et appelle une fois la fonction fin du jeu. Le déroulement l'appelle à la fin, à l'abandon
    // et quand on quitte depuis la pause.
    export function arreter(): void {
        if (!actif) return
        actif = false
        if (plan && plan.fin) plan.fin()
    }

    export function estActif(): boolean { return actif }
    function bitQuitter(): number { return plan && plan.toucheQuitter ? plan.toucheQuitter : Touches.BAS }
    export function etape(): number { return numeroEtape }
    export function estEnJeu(): boolean { return actif && phase == PHASE_JEU && numeroEtape < nombre() }
    export function nombreProgres(): number { return progresN }
    export function horlogeMs(): number { return horloge }

    function commencerEtape(n: number): void {
        numeroEtape = n
        phase = PHASE_JEU
        phaseMs = 0
        etapeMs = 0
        progresN = 0
        premiereReussite = false
        astuceClignote = 0
        if (plan.debutEtape) plan.debutEtape(n)
    }

    // ---- appelé par le jeu ----
    // Montre un court message (clé du catalogue) dans un bandeau au-dessus du tutoriel.
    export function afficherMessage(cle: string, couleur?: number): void {
        cleMessage = cle
        texteMessage = Textes.texte(cle)
        couleurMessage = couleur === undefined ? ReglagesJeu.COULEUR_TEXTE : couleur
        messageMs = 0
    }

    // Le but de l'étape est atteint (sert aussi après 40 s) : « Super ! » et un son, une pause, l'étape suivante.
    export function reussir(): void {
        if (!estEnJeu()) return
        phase = PHASE_BRAVO
        phaseMs = 0
        afficherMessage("TUT_GOOD", ReglagesJeu.COULEUR_ACCENT)
        Son.jouer(Son.REUSSITE)
    }

    // Une réussite de plus vers le but de l'étape (n > 1 pour plusieurs d'un coup, par exemple des objets ramassés).
    export function progresser(n?: number): void {
        if (!estEnJeu()) return
        const k = n === undefined ? 1 : n
        for (let j = 0; j < k && estEnJeu(); j++) {
            progresN++
            premiereReussite = true
            const t = plan.etapes[numeroEtape].but
            if (t > 0 && progresN >= t) reussir()
        }
    }

    // Un essai raté : progrès à 0 et « Encore ! » (ou la clé donnée).
    export function reessayer(cle?: string): void {
        if (!estEnJeu()) return
        progresN = 0
        afficherMessage(cle ? cle : "TUT_RETRY", ReglagesJeu.COULEUR_TEXTE)
    }

    // Fait clignoter la ligne d'astuce en couleur d'accent (par exemple si le joueur a fait autre chose).
    export function faireClignoterAstuce(): void { astuceClignote = Noyau.TUTO_ASTUCE_CLIGNOTE_MS }

    // ---- mise à jour ----
    export function actualiser(dt: number, i: Touches.EtatTouches): Evenement {
        if (!actif) return Evenement.Aucun
        horloge += dt
        if (cleMessage.length > 0) {
            messageMs += dt
            if (messageMs >= Noyau.TUTO_MESSAGE_MS) cleMessage = ""
        }
        if (astuceClignote > 0) astuceClignote = Math.max(0, astuceClignote - dt)
        // abandon : tenir la touche pour quitter (BAS, sauf autre choix du plan) pendant Noyau.TUTO_QUITTER_MAINTIEN_MS
        if (i.tenu & bitQuitter()) {
            tenuMs += dt
            if (tenuMs >= Noyau.TUTO_QUITTER_MAINTIEN_MS) { arreter(); return Evenement.Abandonne }
        } else tenuMs = 0

        const n = nombre()
        if (numeroEtape >= n) {
            // écran final : A pour jouer, B pour le titre ; le monde continue sans les touches
            plan.actualisation(dt, AUCUNE_TOUCHE, numeroEtape)
            if (i.appuye & Touches.A) { arreter(); Son.jouer(Son.MENU_OK); return Evenement.Termine }
            if (i.appuye & Touches.B) { arreter(); Son.jouer(Son.MENU_RETOUR); return Evenement.Abandonne }
            return Evenement.Aucun
        }

        plan.actualisation(dt, i, numeroEtape)
        if (!actif) return Evenement.Aucun
        if (phase == PHASE_BRAVO) {
            phaseMs += dt
            if (phaseMs >= Noyau.TUTO_ETAPE_PAUSE_MS) commencerEtape(numeroEtape + 1)
            return Evenement.Aucun
        }
        const planEtape = plan.etapes[numeroEtape]
        if (planEtape.estFaite && planEtape.estFaite()) { premiereReussite = true; reussir(); return Evenement.Aucun }
        etapeMs += dt
        if (etapeMs >= Noyau.TUTO_ETAPE_MAX_MS) reussir()        // on ne reste jamais bloqué
        return Evenement.Aucun
    }

    // ---- dessin ----
    export function dessiner(): void {
        if (!plan) return
        const n = nombre()
        plan.dessin(numeroEtape)
        const actuelle = numeroEtape < n ? plan.etapes[numeroEtape] : null
        const cleTitre = actuelle ? actuelle.titre : "TUT_DONE",
            cleAstuce = actuelle ? actuelle.astuce : "TUT_DONE_H"
        if (cleTitre != titreGarde || cleAstuce != astuceGardee) {
            titreGarde = cleTitre
            astuceGardee = cleAstuce
            texteTitre = Textes.texte(cleTitre)
            texteAstuce = Textes.texte(cleAstuce)
            texteAbandon = Textes.texte(plan.texteQuitter || "TUT_ABORT")
            texteMessage = Textes.texte(cleMessage)
        }
        const bandeHaut = plan.bandeY === undefined ? 13 : plan.bandeY
        // bande de texte : titre de l'étape (accent) à bandeHaut + 3, astuce (texte) à bandeHaut + 13
        screen.fillRect(0, bandeHaut, Noyau.LARGEUR_ECRAN, 23, ReglagesJeu.COULEUR_FOND)
        Ecran.ecrireAuMilieu(texteTitre, bandeHaut + 3, ReglagesJeu.COULEUR_ACCENT)
        const clignotant = astuceClignote > 0 && Math.idiv(astuceClignote, 150) % 2 == 0
        Ecran.ecrireAuMilieu(texteAstuce, bandeHaut + 13,
            clignotant ? ReglagesJeu.COULEUR_ACCENT : ReglagesJeu.COULEUR_TEXTE)
        if (numeroEtape < n) {
            const planEtape = plan.etapes[numeroEtape]
            // numéro de l'étape en haut à gauche (sur sa petite tache sombre au-dessus de la bande), points de progrès
            // à droite dans la bande
            if (bandeHaut >= 12) {
                screen.fillRect(0, bandeHaut - 12, 22, 11, ReglagesJeu.COULEUR_FOND)
                screen.print(numeros[numeroEtape], 2, bandeHaut - 10, ReglagesJeu.COULEUR_PALE, image.font5)
            }
            const but = planEtape.but
            const fait = phase == PHASE_BRAVO ? but : Math.min(progresN, but)
            for (let k = 0; k < but; k++) {
                const x = 158 - (but - k) * 5 + 2
                if (k < fait) screen.fillRect(x, bandeHaut + 3, 3, 3, ReglagesJeu.COULEUR_ACCENT)
                else screen.drawRect(x, bandeHaut + 3, 3, 3, ReglagesJeu.COULEUR_CADRE)
            }
            // la touche demandée clignote jusqu'à la première réussite de l'étape
            if (planEtape.touche && phase == PHASE_JEU && !premiereReussite
                && (horloge % Noyau.TUTO_TOUCHE_CLIGNOTE_MS) < (Noyau.TUTO_TOUCHE_CLIGNOTE_MS >> 1)) {
                const cadreX = plan.toucheX === undefined ? 48 : plan.toucheX
                const cadreY = plan.toucheY === undefined ? 70 : plan.toucheY
                screen.fillRect(cadreX, cadreY, 10, 11, ReglagesJeu.COULEUR_ACCENT)
                screen.drawRect(cadreX, cadreY, 10, 11, ReglagesJeu.COULEUR_FOND)
                screen.print(planEtape.touche, cadreX + 2, cadreY + 2, ReglagesJeu.COULEUR_ACCENT_TEXTE, image.font8)
            }
        }
        if (cleMessage.length > 0) Ecran.dessinerBandeau(texteMessage, couleurMessage, messageMs)
        // astuce pour quitter toujours en bas à droite sur une bande sombre, barre de l'abandon juste au-dessus
        screen.fillRect(0, 111, Noyau.LARGEUR_ECRAN, 9, ReglagesJeu.COULEUR_FOND)
        Ecran.ecrireMalin(texteAbandon,
            Noyau.LARGEUR_ECRAN - 2 - texteAbandon.length * Noyau.LARGEUR_LETTRE, 112, ReglagesJeu.COULEUR_PALE)
        if (tenuMs > 0) {
            screen.fillRect(60, 106, 40, 3, ReglagesJeu.COULEUR_CADRE)
            screen.fillRect(60, 106, Math.idiv(40 * Math.min(tenuMs, Noyau.TUTO_QUITTER_MAINTIEN_MS),
                Noyau.TUTO_QUITTER_MAINTIEN_MS), 3, ReglagesJeu.COULEUR_TEXTE)
        }
    }
}
