// Modèle commun : bruitages, lecteur de la musique de l'intro, jingles et volume.
// Règles du petit haut-parleur (piézo) : une seule voix à la fois, des sons courts et aigus (le mieux entre 0,9 et 2,6
// kHz ; plus bas c'est faible, plus haut ça siffle), chaque son finit au volume 0. On joue seulement sans attendre,
// avec music.playInstructions(0, tampon) : l'image n'est jamais bloquée (n'utilise jamais music.playTone, playMelody ou
// « UntilDone » dans un jeu). Une instruction du mixeur fait 12 octets :
// onde u8, 0, Hz de départ u16, ms u16, volume de départ u16, volume de fin u16, Hz de fin u16 ; volume de 0 à 1023.
// playInstructions ne tient pas compte de music.setVolume. Chaque tampon est donc construit avec le cran de volume
// actuel : bruitage au plus 1023 * volume / 255, mélodie à 80 % de cela. Les tampons des bruitages sont reconstruits
// dans reglerCran ; les notes de musique et les jingles sont mis à l'échelle au moment où on les envoie.
// Les bruitages de base ont des numéros fixes (MENU_DEPLACER … FIN_PARTIE) ; un jeu ajoute les siens avec definir().
// Pas de musique pendant le jeu (on entend seulement les bruitages) ; musique seulement dans l'intro, les jingles et la
// fin. Arrêter : Son.arreterTout(). Un jeu n'appelle jamais music.stopAllSounds() (cela ajoute 14 736 octets de
// programme) ni music.playMelody, playSong ou play.

namespace Son {
    // Formes d'onde du mixeur : 1 triangle, 2 dent de scie, 3 sinus, 15 carré, 18 bruit.
    export const TRIANGLE = 1, DENT_DE_SCIE = 2, SINUS = 3, CARRE = 15, BRUIT = 18
    // Numéros des bruitages de base (définis dans cet ordre par definirSonsDeBase).
    export const MENU_DEPLACER = 0, MENU_OK = 1, MENU_RETOUR = 2, REUSSITE = 3, FIN_PARTIE = 4
    // Hauteurs de notes pour le piézo
    export const A5 = 880, C6 = 1046, D6 = 1175, E6 = 1319, F6 = 1397, G6 = 1568, A6 = 1760, B6 = 1976,
        C7 = 2093, D7 = 2349, E7 = 2637, F7 = 2794
    const EXTINCTION_MS = 15                    // fin de chaque bruitage : du dernier volume jusqu'à 0

    let numeroCran = Noyau.VOLUME_CRAN_DEPART
    const effetTampon: Buffer[] = []            // [numéro], construit pour le cran actuel
    const effetDuree: number[] = []             // durée totale de chaque bruitage
    // priorité : un nouveau bruitage doit avoir au moins celle du son en cours
    const effetPriorite: number[] = []
    const effetOnde: number[] = []
    const effetEtapes: number[][] = []          // définition : hz0, hz1, ms pour chaque étape
    let occupeJusque = 0                        // control.millis() au moment où le son en cours finit
    let occupePriorite = 0

    // Arrête tous les sons du mixeur en cours (tous les tampons de playInstructions).
    // C'est l'appel interne de music.stopAllSounds(). Le modèle ne lance jamais de mélodies ni de chansons :
    // le reste de stopAllSounds n'aurait rien à arrêter, et l'appeler ajouterait 14 736 octets au programme.
    // Sur la Calliope mini, seul le frein d'urgence de versMixeur peut l'appeler : juste après un arrêt, le mixeur n'a
    // rien à jouer et donne un bloc vide à la sortie du son. Elle peut alors rester bloquée jusqu'au prochain
    // redémarrage. Chaque nouveau son reste en mémoire, jusqu'à ce qu'elle soit pleine et que le jeu plante.
    //% shim=music::stopPlaying
    function arreterMixeur(): void { }

    // Bilan de la mémoire : nombre de nettoyages (octet 0), taille (octet 8), octets libres (octet 12).
    // Dans le simulateur, il n'y a pas de bilan (null).
    //% shim=pxt::getGCStats
    function bilanMemoire(): Buffer { return null }

    const sonsEnCours: Buffer[] = []            // sons donnés au mixeur, peut-être encore en cours
    const finDesSons: number[] = []             // moment où chacun est fini
    let dernierFrein = 0                        // nombre de nettoyages au dernier frein d'urgence (0 : aucun)

    // Donne un tampon au mixeur. Le mixeur le lit pendant que le son joue, et couperSons() écrit dedans : ne donne
    // jamais un tampon dont on a encore besoin. Frein d'urgence : s'il reste moins d'un huitième de la mémoire, il
    // arrête le mixeur (au plus une fois par nettoyage).
    function versMixeur(b: Buffer): void {
        const instant = control.millis()
        for (let i = sonsEnCours.length - 1; i >= 0; i--)
            if (finDesSons[i] <= instant) { sonsEnCours.removeAt(i); finDesSons.removeAt(i) }
        const m = bilanMemoire()
        if (m && m.getNumber(NumberFormat.UInt32LE, 12) * 8 < m.getNumber(NumberFormat.UInt32LE, 8)) {
            const passage = m.getNumber(NumberFormat.UInt32LE, 0)
            if (passage != dernierFrein) { dernierFrein = passage; arreterMixeur() }
        }
        let ms = 50
        for (let o = 0; o < b.length; o += 12) ms += b.getNumber(NumberFormat.UInt16LE, o + 4)
        sonsEnCours.push(b)
        finDesSons.push(instant + ms)
        music.playInstructions(0, b)
    }

    // Rend muet chaque son en cours sans arrêter le mixeur : l'onde 0 est le silence, et avec 1 ms les étapes suivantes
    // sont tout de suite finies. Le simulateur joue une copie du tampon ; là (pas de bilan de la mémoire), on arrête
    // donc le mixeur.
    function couperSons(): void {
        if (!bilanMemoire()) arreterMixeur()
        while (sonsEnCours.length) {
            const b = sonsEnCours.pop()
            finDesSons.pop()
            for (let o = 0; o < b.length; o += 12) {
                b.setNumber(NumberFormat.UInt8LE, o, 0)
                b.setNumber(NumberFormat.UInt16LE, o + 4, 1)
            }
        }
    }

    // ---- volume ----
    // Lit « #volume » (absent : cran 3 = 192, rien n'est écrit ; une valeur étrangère va au cran le plus proche),
    // règle le volume du mixeur et construit les tampons des bruitages. Le déroulement l'appelle une fois au démarrage.
    export function preparer(): void {
        if (effetTampon.length == 0) definirSonsDeBase()
        const v = Sauvegarde.lireVolume()
        numeroCran = v < 0 ? Noyau.VOLUME_CRAN_DEPART : cranProche(v)
        music.setVolume(Noyau.VOLUME_CRANS[numeroCran])
        reconstruire()
    }

    function cranProche(v: number): number {
        let meilleur = 0
        for (let i = 1; i < Noyau.VOLUME_CRANS.length; i++)
            if (Math.abs(Noyau.VOLUME_CRANS[i] - v) < Math.abs(Noyau.VOLUME_CRANS[meilleur] - v)) meilleur = i
        return meilleur
    }

    export function cran(): number { return numeroCran }                  // de 0 à 4
    export function nombreCrans(): number { return Noyau.VOLUME_CRANS.length }

    // Choisit le cran de volume, appelle music.setVolume et reconstruit tous les bruitages. Le déroulement écrit
    // « #volume » quand le menu de pause se ferme (seulement s'il a changé).
    export function reglerCran(l: number): void {
        numeroCran = Math.max(0, Math.min(Noyau.VOLUME_CRANS.length - 1, l))
        music.setVolume(Noyau.VOLUME_CRANS[numeroCran])
        reconstruire()
    }

    export function valeurVolume(): number { return Noyau.VOLUME_CRANS[numeroCran] } // de 0 à 255 pour « #volume »

    function effetMax(): number { return Math.idiv(1023 * Noyau.VOLUME_CRANS[numeroCran], 255) }
    function melodieMax(): number { return Math.idiv(effetMax() * 4, 5) }

    function remplirInstruction(b: Buffer, i: number, onde: number, hz0: number, ms: number,
        v0: number, v1: number, hz1: number): void {
        const o = i * 12
        b.setNumber(NumberFormat.UInt8LE, o, onde)
        b.setNumber(NumberFormat.UInt8LE, o + 1, 0)
        b.setNumber(NumberFormat.UInt16LE, o + 2, hz0)
        b.setNumber(NumberFormat.UInt16LE, o + 4, Math.max(1, ms))
        b.setNumber(NumberFormat.UInt16LE, o + 6, v0)
        b.setNumber(NumberFormat.UInt16LE, o + 8, v1)
        b.setNumber(NumberFormat.UInt16LE, o + 10, hz1)
    }

    // ---- bruitages ----
    // Un bruitage = jusqu'à 4 étapes (hz0, hz1, ms par étape). Chaque étape va du plus fort à 70 % ;
    // la dernière finit en plus par une descente de EXTINCTION_MS jusqu'à 0 (comprise dans la durée).
    function construire(id: number): void {
        const etapes = effetEtapes[id]
        const onde = effetOnde[id]
        const n = Math.idiv(etapes.length, 3)
        const sommet = effetMax()
        const tenue = Math.idiv(sommet * 7, 10)
        const b = control.createBuffer((n + 1) * 12)
        let total = 0
        for (let s = 0; s < n; s++) {
            const hz0 = etapes[s * 3], hz1 = etapes[s * 3 + 1], ms = etapes[s * 3 + 2]
            total += ms
            if (s < n - 1) {
                remplirInstruction(b, s, onde, hz0, ms, sommet, tenue, hz1)
            } else {
                const extinction = Math.min(EXTINCTION_MS, ms >> 1)
                const corps = ms - extinction
                const hzMilieu = hz0 + Math.idiv((hz1 - hz0) * corps, ms)
                remplirInstruction(b, s, onde, hz0, corps, sommet, tenue, hzMilieu)
                remplirInstruction(b, s + 1, onde, hzMilieu, extinction, tenue, 0, hz1)
            }
        }
        effetTampon[id] = b
        effetDuree[id] = total
    }

    function reconstruire(): void {
        for (let id = 0; id < effetEtapes.length; id++) construire(id)
    }

    // Définit un bruitage et rend son numéro. priorite : de 1 (bouger dans le menu) à 6 (fin de partie) ;
    // onde : TRIANGLE, DENT_DE_SCIE, SINUS, CARRE ou BRUIT ; etapes : [hz0, hz1, ms, …], 4 étapes au plus.
    // Un jeu l'appelle en haut de son propre fichier de sons, par exemple :
    //     export const SAUT = Son.definir(2, Son.CARRE, [880, 1320, 60])
    export function definir(priorite: number, onde: number, etapes: number[]): number {
        if (effetEtapes.length == 0) definirSonsDeBase()
        return ajouter(priorite, onde, etapes)
    }

    function ajouter(priorite: number, onde: number, etapes: number[]): number {
        const id = effetEtapes.length
        effetEtapes.push(etapes); effetOnde.push(onde); effetPriorite.push(priorite)
        effetTampon.push(null); effetDuree.push(0)
        construire(id)
        return id
    }

    // Bruitages de base : bouger, valider et revenir dans le menu ; réussite (étape du tutoriel, mission) ;
    // fin de partie.
    function definirSonsDeBase(): void {
        ajouter(1, CARRE, [1318, 1318, 25])                                           // MENU_DEPLACER
        ajouter(2, CARRE, [1568, 1568, 40, 2093, 2093, 60])                           // MENU_OK
        ajouter(2, CARRE, [1318, 988, 60])                                            // MENU_RETOUR
        ajouter(4, CARRE, [1568, 1568, 50, 1976, 1976, 50, 2637, 2637, 50])           // REUSSITE
        ajouter(6, TRIANGLE, [1568, 1568, 180, 1319, 1319, 180, 1046, 1046, 180, 784, 784, 180]) // FIN_PARTIE
    }

    // Joue un bruitage si sa priorité est au moins celle du son en cours, ou si le son en cours est fini.
    // Une seule voix : un bruitage ou un jingle en cours est rendu muet (couperSons) avant le nouveau.
    // Pendant la musique de l'intro, les bruitages sont seulement mélangés, la musique n'est jamais coupée.
    export function jouer(id: number): void {
        if (numeroCran == 0 || id < 0 || id >= effetTampon.length || !effetTampon[id]) return
        const instant = control.millis()
        const occupe = instant < occupeJusque
        if (occupe && effetPriorite[id] < occupePriorite) return
        if (occupe && !musiqueEnCours) couperSons()
        versMixeur(effetTampon[id].slice(0))
        occupeJusque = instant + effetDuree[id]
        occupePriorite = effetPriorite[id]
    }

    // ---- musique de l'intro ----
    // Le jeu écrit sa musique avec ajouterNote(...) dans la recette qu'il donne au déroulement (jeu.musiqueIntro).
    // Le tampon n'existe que pendant l'intro (environ 2,4 Ko pour 200 notes) et il est libéré dans arreterTout.
    // Une note (12 octets) : temps en ms u16 (au plus 65 535), onde u8, enveloppe u8, Hz u16, ms u16,
    // volume de 0 à 1000 u16, Hz de fin u16.
    // Enveloppe 0 = pincé (le volume descend jusqu'à 0 pendant la note) ;
    // enveloppe 1 = lié (attaque de 15 ms, tient de 100 à 60 %, fin de 40 ms) ;
    // une note de moins de 120 ms est toujours pincée.
    const OCTETS_NOTE = 12
    export const MAX_NOTES = 200
    let musique: Buffer = null
    let nombreNotes = 0
    let noteSuivante = 0
    let musiqueEnCours = false

    // Ajoute une note à la musique en construction (seulement dans la recette).
    export function ajouterNote(t: number, onde: number, enveloppe: number, hz: number,
        ms: number, volume: number, hzFin: number): void {
        if (!musique || nombreNotes >= MAX_NOTES) return
        const o = nombreNotes * OCTETS_NOTE
        musique.setNumber(NumberFormat.UInt16LE, o, Math.max(0, Math.min(65535, t)))
        musique.setNumber(NumberFormat.UInt8LE, o + 2, onde)
        musique.setNumber(NumberFormat.UInt8LE, o + 3, enveloppe)
        musique.setNumber(NumberFormat.UInt16LE, o + 4, hz)
        musique.setNumber(NumberFormat.UInt16LE, o + 6, ms)
        musique.setNumber(NumberFormat.UInt16LE, o + 8, volume)
        musique.setNumber(NumberFormat.UInt16LE, o + 10, hzFin)
        nombreNotes++
    }

    // Trie les notes par temps (on peut les écrire dans le désordre, par exemple plusieurs voix mêlées) ; une
    // fois par intro.
    function trierMusique(): void {
        const temp = control.createBuffer(OCTETS_NOTE)
        for (let i = 1; i < nombreNotes; i++) {
            let j = i
            while (j > 0 && musique.getNumber(NumberFormat.UInt16LE, (j - 1) * OCTETS_NOTE)
                > musique.getNumber(NumberFormat.UInt16LE, j * OCTETS_NOTE)) {
                temp.write(0, musique.slice(j * OCTETS_NOTE, OCTETS_NOTE))
                musique.write(j * OCTETS_NOTE, musique.slice((j - 1) * OCTETS_NOTE, OCTETS_NOTE))
                musique.write((j - 1) * OCTETS_NOTE, temp)
                j--
            }
        }
    }

    // Construit les instructions du mixeur pour une note, avec le cran de volume actuel.
    function tamponNote(o: number, sommet: number): Buffer {
        const onde = musique.getNumber(NumberFormat.UInt8LE, o + 2)
        const enveloppe = musique.getNumber(NumberFormat.UInt8LE, o + 3)
        const hz = musique.getNumber(NumberFormat.UInt16LE, o + 4)
        const ms = musique.getNumber(NumberFormat.UInt16LE, o + 6)
        const v = Math.idiv(musique.getNumber(NumberFormat.UInt16LE, o + 8) * sommet, 1000)
        const hzFin = musique.getNumber(NumberFormat.UInt16LE, o + 10)
        if (enveloppe == 1 && ms >= 120) {
            const b = control.createBuffer(36)
            const tenue = Math.idiv(v * 3, 5)
            remplirInstruction(b, 0, onde, hz, 15, 0, v, hz)
            remplirInstruction(b, 1, onde, hz, ms - 55, v, tenue, hzFin)
            remplirInstruction(b, 2, onde, hzFin, 40, tenue, 0, hzFin)
            return b
        }
        const b = control.createBuffer(12)
        remplirInstruction(b, 0, onde, hz, ms, v, 0, hzFin)
        return b
    }

    // Construit la musique avec la recette du jeu (qui appelle ajouterNote(...)) et la lance au temps 0.
    // Le déroulement appelle actualiserMusique(t) à chaque image avec le temps de l'intro.
    export function lancerMusique(recette: () => void): void {
        arreterTout()
        if (!recette) return
        musique = control.createBuffer(MAX_NOTES * OCTETS_NOTE)
        nombreNotes = 0
        recette()
        trierMusique()
        noteSuivante = 0
        musiqueEnCours = true
        occupeJusque = 0
    }

    // Joue les notes dont c'est le moment ; une note en retard de plus de Noyau.MUSIQUE_TROP_TARD_MS est sautée
    // (on ne rattrape pas après un saut dans le temps ou une image très lente).
    export function actualiserMusique(t: number): void {
        if (!musiqueEnCours || !musique) return
        if (numeroCran == 0) {
            while (noteSuivante < nombreNotes
                && musique.getNumber(NumberFormat.UInt16LE, noteSuivante * OCTETS_NOTE) <= t) noteSuivante++
            return
        }
        const sommet = melodieMax()
        while (noteSuivante < nombreNotes) {
            const o = noteSuivante * OCTETS_NOTE
            const moment = musique.getNumber(NumberFormat.UInt16LE, o)
            if (moment > t) break
            if (t - moment <= Noyau.MUSIQUE_TROP_TARD_MS) versMixeur(tamponNote(o, sommet))
            noteSuivante++
        }
    }

    export function notesMusique(): number { return nombreNotes }

    // Rend muets tous les sons et arrête la musique (libère le tampon de la musique).
    export function arreterTout(): void {
        musiqueEnCours = false
        musique = null
        nombreNotes = 0
        noteSuivante = 0
        occupeJusque = 0
        couperSons()
    }

    // ---- jingles (un tampon chacun ; n'importe quel bruitage les coupe) ----
    // Carte du studio : do6 mi6 sol6 do7 (58 ms chacun, carré), puis do7 tenu 600 ms (sinus, lié), 60 ms de silence,
    // puis sol6 pendant 120 ms pour confirmer, en même temps que la ligne sous le nom du studio.
    export function jouerJingleStudio(): void {
        arreterTout()
        if (numeroCran == 0) return
        const sommet = melodieMax()
        const b = control.createBuffer(14 * 12)
        let n = 0
        const jingle = [C6, E6, G6, C7]
        const fort85 = Math.idiv(sommet * 85, 100)
        for (let i = 0; i < 4; i++) {
            remplirInstruction(b, n++, CARRE, jingle[i], 58, fort85, 0, jingle[i])
            remplirInstruction(b, n++, CARRE, jingle[i], 2, 0, 0, jingle[i])
        }
        const tenue = Math.idiv(sommet * 3, 5)
        remplirInstruction(b, n++, SINUS, C7, 15, 0, sommet, C7)
        remplirInstruction(b, n++, SINUS, C7, 545, sommet, tenue, C7)
        remplirInstruction(b, n++, SINUS, C7, 40, tenue, 0, C7)
        remplirInstruction(b, n++, CARRE, G6, 60, 0, 0, G6)
        remplirInstruction(b, n++, CARRE, G6, 120, Math.idiv(sommet * 4, 5), 0, G6)
        versMixeur(b.slice(0, n * 12))
        occupeJusque = control.millis() + 1020
        occupePriorite = 0
    }

    // Motif du titre : les hauteurs données, une fois, en noires (tempsMs chacune, 0 = silence), en sinus, puis le
    // silence. Sans valeur : une petite montée neutre. Chaque jeu devrait donner son propre motif.
    export function jouerMotifTitre(hauteurs?: number[], tempsMs?: number): void {
        if (musiqueEnCours) { musiqueEnCours = false; musique = null }
        couperSons()
        if (numeroCran == 0) return
        if (!hauteurs || hauteurs.length == 0) hauteurs = [C6, E6, G6, 0, E6, G6, C7]
        const temps = tempsMs && tempsMs >= 120 ? tempsMs : 600
        const sommet = melodieMax()
        const b = control.createBuffer(hauteurs.length * 3 * 12)
        let n = 0
        for (let i = 0; i < hauteurs.length; i++) {
            const hz = hauteurs[i]
            const v = hz ? sommet : 0
            const tenue = Math.idiv(v * 3, 5)
            const dernier = i == hauteurs.length - 1
            remplirInstruction(b, n++, SINUS, hz || E6, 15, 0, v, hz || E6)
            remplirInstruction(b, n++, SINUS, hz || E6, (dernier ? temps + 200 : temps) - 55, v, tenue, hz || E6)
            remplirInstruction(b, n++, SINUS, hz || E6, 40, tenue, 0, hz || E6)
        }
        versMixeur(b)
        occupeJusque = control.millis() + temps * hauteurs.length + 200
        occupePriorite = 0
    }
}
